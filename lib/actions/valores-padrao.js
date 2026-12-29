"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { desfazerLancamento } from "@/lib/lancar-receitas";
import { dadosDoLancamento, estaCompleta, valeNoMes } from "@/lib/receita-padrao";

const TIPOS_VALIDOS = ["ENTRADA", "SAIDA"];
const MEIOS_VALIDOS = ["CREDITO", "DEBITO"];

// `idAtual` permite que uma categoria já inativa continue valendo numa
// edição (Design §18.3).
async function resolverCategoria(categoriaId, idAtual) {
  if (!categoriaId) {
    return { erro: "Informe a categoria da despesa padrão." };
  }

  const categoria = await db.categoria.findUnique({ where: { id: categoriaId } });
  if (!categoria) {
    return { erro: "Categoria não encontrada." };
  }

  if (!categoria.ativa && categoriaId !== idAtual) {
    return { erro: `A categoria "${categoria.nome}" está inativa e não pode ser usada.` };
  }

  return { campos: { categoriaId: categoria.id } };
}

function paraNumeroPositivo(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

function paraNumeroNaoNegativo(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

// "YYYY-MM-DD" (formato de <input type="date">) precisa ser interpretado como
// data local — new Date(string) trata esse formato como UTC meia-noite, o que
// "volta" um dia em fusos atrás de UTC (mesma armadilha de lib/actions/transacoes.js).
function paraData(valor) {
  const partesData = typeof valor === "string" ? valor.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (partesData) {
    const [, ano, mes, dia] = partesData;
    const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
    return Number.isNaN(data.getTime()) ? null : data;
  }
  return null;
}

async function validarValorPadrao({ descricao, valor, tipo, meio, categoriaId }, categoriaIdAtual) {
  if (!descricao?.trim()) {
    return { erro: "Informe a descrição." };
  }

  if (!TIPOS_VALIDOS.includes(tipo)) {
    return { erro: "Tipo inválido." };
  }

  const valorNum = paraNumeroPositivo(valor);
  if (valorNum === null) {
    return { erro: "Valor deve ser um número maior que zero." };
  }

  if (tipo === "SAIDA") {
    if (!MEIOS_VALIDOS.includes(meio)) {
      return { erro: "Informe se a despesa padrão é no crédito ou no débito." };
    }
    const { erro: erroCategoria, campos } = await resolverCategoria(categoriaId, categoriaIdAtual);
    if (erroCategoria) {
      return { erro: erroCategoria };
    }
    return { valores: { descricao: descricao.trim(), valor: valorNum, tipo, meio, ...campos } };
  }

  // Receita padrão não tem categoria.
  return {
    valores: { descricao: descricao.trim(), valor: valorNum, tipo, meio: null, categoriaId: null },
  };
}

function revalidarTelasAfetadas() {
  // Valores padrão entram na composição da Visão mensal (Design §13) e da
  // Projeção (Design §14) — omitir alguma reproduz o bug de cache já ocorrido
  // com contas, onde uma tela ficava com dado desatualizado.
  revalidatePath("/valores-padrao");
  revalidatePath("/visao-mensal");
  revalidatePath("/projecao");
}

function revalidarTelasDoMes() {
  // Pagar uma despesa e ajustar uma receita criam e apagam Transacao.
  revalidatePath("/visao-mensal");
  revalidatePath("/projecao");
  revalidatePath("/transacoes");
}

export async function criarValorPadrao(dados) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const { erro, valores } = await validarValorPadrao(dados);
  if (erro) {
    return { error: erro };
  }

  await db.valorPadrao.create({
    data: {
      ...valores,
      usuarioId: session.user.id,
    },
  });

  revalidarTelasAfetadas();
  return { success: true };
}

export async function editarValorPadrao(id, dados) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const existente = await db.valorPadrao.findUnique({ where: { id } });
  if (!existente) {
    return { error: "Valor padrão não encontrado." };
  }

  const { erro, valores } = await validarValorPadrao(dados, existente.categoriaId);
  if (erro) {
    return { error: erro };
  }

  await db.valorPadrao.update({
    where: { id },
    data: valores,
  });

  revalidarTelasAfetadas();
  return { success: true };
}

export async function apagarValorPadrao(id) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const existente = await db.valorPadrao.findUnique({ where: { id } });
  if (!existente) {
    return { error: "Valor padrão não encontrado." };
  }

  // Consolidações (spec-01 §3.8, §3.9) referenciam o item via FK RESTRICT —
  // sem apagá-las primeiro, apagar um item consolidado falha com violação de
  // integridade referencial. As transações geradas por consolidação de
  // despesa sobrevivem (spec-01 §3.9) — só o registro de vínculo é apagado,
  // e o lançamento volta a aparecer no agrupamento por dia.
  await db.$transaction([
    db.consolidacaoReceitaPadrao.deleteMany({ where: { valorPadraoId: id } }),
    db.consolidacaoValorPadrao.deleteMany({ where: { valorPadraoId: id } }),
    db.valorPadrao.delete({ where: { id } }),
  ]);

  revalidarTelasAfetadas();
  return { success: true };
}

// Ajuste de uma receita padrão num mês (spec-01 §3.31.4, Design §38.5), feito na
// Visão mensal. Altera o lançamento do mês ou o cria, em mês futuro ou marcado
// como não recebido.

export async function ajustarReceitaPadrao({ valorPadraoId, mes, ano, valor }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const item = await db.valorPadrao.findUnique({ where: { id: valorPadraoId } });
  if (!item) {
    return { error: "Valor padrão não encontrado." };
  }
  if (item.tipo !== "ENTRADA") {
    return { error: "Só receitas padrão podem ser ajustadas por mês." };
  }
  if (!estaCompleta(item)) {
    return { error: "Informe a conta e o dia desta receita em Valores padrão." };
  }

  const valorNum = paraNumeroPositivo(valor);
  if (valorNum === null) {
    return { error: "Valor deve ser um número maior que zero." };
  }

  const chave = { valorPadraoId, mesReferencia: mes, anoReferencia: ano };
  const onde = { valorPadraoId_mesReferencia_anoReferencia: chave };

  const erro = await db.$transaction(async (tx) => {
    const existente = await tx.consolidacaoValorPadrao.findUnique({ where: onde });
    if (!existente && !valeNoMes(item, mes, ano)) {
      return "Esta receita padrão não vale neste mês.";
    }

    if (existente?.transacaoId) {
      await tx.transacao.update({ where: { id: existente.transacaoId }, data: { valor: valorNum } });
      return null;
    }

    const transacao = await tx.transacao.create({
      data: { ...dadosDoLancamento(item, mes, ano, valorNum), usuarioId: session.user.id },
    });
    await tx.consolidacaoValorPadrao.upsert({
      where: onde,
      create: { ...chave, transacaoId: transacao.id },
      update: { transacaoId: transacao.id },
    });
    return null;
  });
  if (erro) {
    return { error: erro };
  }

  revalidarTelasDoMes();
  return { success: true };
}

export async function desfazerReceitaPadrao({ valorPadraoId, mes, ano }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const registro = await db.consolidacaoValorPadrao.findFirst({
    where: {
      valorPadraoId,
      mesReferencia: mes,
      anoReferencia: ano,
      valorPadrao: { tipo: "ENTRADA" },
    },
  });
  if (registro) {
    await desfazerLancamento(registro);
  }

  revalidarTelasDoMes();
  return { success: true };
}

// Consolidação de despesa padrão no débito (spec-01 §3.9, spec-02 §13.6): cria
// ou atualiza a Transacao e faz upsert do vínculo, numa $transaction.

export async function consolidarDespesaPadrao({
  valorPadraoId,
  mesReferencia,
  anoReferencia,
  valor,
  data,
  contaId,
  categoriaId,
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const item = await db.valorPadrao.findUnique({ where: { id: valorPadraoId } });
  if (!item) {
    return { error: "Valor padrão não encontrado." };
  }
  if (item.tipo !== "SAIDA" || item.meio !== "DEBITO") {
    return { error: "Só despesas padrão no débito podem ser consolidadas." };
  }

  const valorNum = paraNumeroNaoNegativo(valor);
  if (valorNum === null) {
    return { error: "Valor deve ser um número maior ou igual a zero." };
  }

  const registroExistente = await db.consolidacaoValorPadrao.findUnique({
    where: {
      valorPadraoId_mesReferencia_anoReferencia: { valorPadraoId, mesReferencia, anoReferencia },
    },
  });

  // Valor zero: "não precisei pagar neste mês" — resolve o item sem criar
  // lançamento. A ordem importa (Design §13.6): zera transacaoId no registro
  // ANTES de apagar a transação antiga, senão o onDelete: Cascade apagaria o
  // registro inteiro junto, perdendo a marca de "resolvido por R$ 0".
  if (valorNum === 0) {
    await db.$transaction(async (tx) => {
      await tx.consolidacaoValorPadrao.upsert({
        where: {
          valorPadraoId_mesReferencia_anoReferencia: { valorPadraoId, mesReferencia, anoReferencia },
        },
        create: { valorPadraoId, mesReferencia, anoReferencia, transacaoId: null },
        update: { transacaoId: null },
      });
      if (registroExistente?.transacaoId) {
        await tx.transacao.delete({ where: { id: registroExistente.transacaoId } });
      }
    });

    revalidarTelasDoMes();
    return { success: true };
  }

  const dataObj = paraData(data);
  if (!dataObj) {
    return { error: "Data inválida." };
  }
  if (dataObj.getMonth() + 1 !== mesReferencia || dataObj.getFullYear() !== anoReferencia) {
    return { error: "A data precisa cair dentro do mês exibido." };
  }

  // A categoria vem pré-preenchida do item de despesa padrão, que pode ter
  // sido desativada depois — por isso o id do próprio item é o "atual".
  const { erro: erroCategoria, campos: camposCategoria } = await resolverCategoria(
    categoriaId,
    item.categoriaId
  );
  if (erroCategoria) {
    return { error: erroCategoria };
  }

  const conta = await db.conta.findUnique({ where: { id: contaId } });
  if (!conta || conta.tipo !== "CONTA_CORRENTE") {
    return { error: "Selecione uma conta corrente." };
  }

  const dadosTransacao = {
    tipo: "SAIDA",
    valor: valorNum,
    descricao: item.descricao,
    ...camposCategoria,
    contaId,
    dataCompra: dataObj,
    dataEfetiva: dataObj,
    mesReferencia,
    anoReferencia,
    ehInvestimento: false,
    usuarioId: session.user.id,
  };

  await db.$transaction(async (tx) => {
    if (registroExistente?.transacaoId) {
      await tx.transacao.update({ where: { id: registroExistente.transacaoId }, data: dadosTransacao });
    } else {
      const transacao = await tx.transacao.create({ data: dadosTransacao });
      await tx.consolidacaoValorPadrao.upsert({
        where: {
          valorPadraoId_mesReferencia_anoReferencia: { valorPadraoId, mesReferencia, anoReferencia },
        },
        create: { valorPadraoId, mesReferencia, anoReferencia, transacaoId: transacao.id },
        update: { transacaoId: transacao.id },
      });
    }
  });

  revalidarTelasDoMes();
  return { success: true };
}

export async function removerConsolidacaoDespesaPadrao({ valorPadraoId, mesReferencia, anoReferencia }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const registro = await db.consolidacaoValorPadrao.findUnique({
    where: {
      valorPadraoId_mesReferencia_anoReferencia: { valorPadraoId, mesReferencia, anoReferencia },
    },
  });

  if (registro?.transacaoId) {
    await db.transacao.delete({ where: { id: registro.transacaoId } }); // onDelete: Cascade apaga o registro junto
  } else if (registro) {
    await db.consolidacaoValorPadrao.delete({ where: { id: registro.id } });
  }

  revalidarTelasDoMes();
  return { success: true };
}
