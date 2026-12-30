"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { desfazerLancamento } from "@/lib/lancar-receitas";
import {
  dadosDoLancamento,
  estaCompleta,
  indiceDaData,
  indiceDoFim,
  mesDoIndice,
  registrosDepoisDe,
  resumirRegistros,
  valeNoMes,
  validarVigencia,
} from "@/lib/receita-padrao";

const TIPOS_VALIDOS = ["ENTRADA", "SAIDA"];
const MEIOS_VALIDOS = ["CREDITO", "DEBITO"];

// `idAtual` permite que uma categoria já inativa continue valendo numa
// edição (Design §18.3).
async function resolverCategoria(categoriaId, idAtual) {
  if (!categoriaId) {
    return { erro: "Informe a categoria." };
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

async function validarValorPadrao(dados, categoriaIdAtual) {
  const { descricao, valor, tipo, meio, categoriaId, contaId } = dados;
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

  if (tipo === "SAIDA" && !MEIOS_VALIDOS.includes(meio)) {
    return { erro: "Informe se a despesa padrão é no crédito ou no débito." };
  }

  const { erro: erroCategoria, campos } = await resolverCategoria(categoriaId, categoriaIdAtual);
  if (erroCategoria) {
    return { erro: erroCategoria };
  }

  const comuns = { descricao: descricao.trim(), valor: valorNum, tipo, ...campos };
  if (tipo === "SAIDA") {
    return { valores: { ...comuns, meio } };
  }

  // Receita vira lançamento sozinha, então precisa de tudo o que um lançamento
  // exige (spec-01 §3.31.1).
  const conta = contaId ? await db.conta.findUnique({ where: { id: contaId } }) : null;
  if (conta?.tipo !== "CONTA_CORRENTE") {
    return { erro: "Selecione uma conta corrente." };
  }
  const { erro: erroVigencia, campos: vigencia } = validarVigencia(dados);
  if (erroVigencia) {
    return { erro: erroVigencia };
  }

  return { valores: { ...comuns, meio: null, contaId: conta.id, ...vigencia } };
}

function revalidarTelasAfetadas() {
  // Valores padrão entram na composição da Visão mensal (Design §13) e da
  // Projeção (Design §14) — omitir alguma reproduz o bug de cache já ocorrido
  // com contas, onde uma tela ficava com dado desatualizado. Transações entra
  // porque editar ou encerrar uma receita altera e apaga lançamentos.
  revalidatePath("/valores-padrao");
  revalidatePath("/transacoes");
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

// Meses já lançados de uma receita. Despesa não tem o que propagar: volta vazio.
async function registrosDaReceita(item) {
  if (item.tipo !== "ENTRADA") return [];
  return db.consolidacaoValorPadrao.findMany({
    where: { valorPadraoId: item.id },
    include: { transacao: { select: { valor: true } } },
  });
}

// Apaga os registros e seus lançamentos. Os registros à parte, porque um mês
// zerado não tem lançamento que o levasse pelo Cascade.
async function apagarMeses(tx, registros) {
  await tx.consolidacaoValorPadrao.deleteMany({
    where: { id: { in: registros.map((r) => r.id) } },
  });
  await tx.transacao.deleteMany({
    where: { id: { in: registros.map((r) => r.transacaoId).filter(Boolean) } },
  });
}

// `atualizarMesAtual`: leva a mudança também ao lançamento do mês atual
// (spec-01 §3.31.3). Sem isso, nada do que já foi lançado muda.
export async function editarValorPadrao(id, { atualizarMesAtual, ...dados }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Não autenticado." };
  }

  const existente = await db.valorPadrao.findUnique({ where: { id } });
  if (!existente) {
    return { error: "Valor padrão não encontrado." };
  }

  const hoje = new Date();
  const registros = await registrosDaReceita(existente);
  // Com mês lançado, o início não muda mais.
  const { mesInicio, anoInicio } = registros.length > 0 ? existente : dados;

  const { erro, valores } = await validarValorPadrao(
    { ...dados, tipo: existente.tipo, mesInicio, anoInicio },
    existente.categoriaId
  );
  if (erro) {
    return { error: erro };
  }

  const mes = hoje.getMonth() + 1;
  const ano = hoje.getFullYear();
  const doMesAtual = atualizarMesAtual
    ? registros.find((r) => r.mesReferencia === mes && r.anoReferencia === ano && r.transacaoId)
    : null;
  const foraDaVigencia = registrosDepoisDe(
    registros,
    Math.max(indiceDoFim(valores), indiceDaData(hoje))
  );

  await db.$transaction(async (tx) => {
    await tx.valorPadrao.update({ where: { id }, data: valores });
    if (doMesAtual) {
      const { dataCompra, dataEfetiva, mesReferencia, anoReferencia, ...lancamento } =
        dadosDoLancamento(valores, mes, ano);
      // A data só acompanha se o dia do cadastro mudou: o usuário pode ter
      // corrigido a deste mês à mão.
      const mudouODia = valores.diaDoMes !== existente.diaDoMes;
      await tx.transacao.update({
        where: { id: doMesAtual.transacaoId },
        data: mudouODia
          ? { ...lancamento, dataCompra, dataEfetiva, mesReferencia, anoReferencia }
          : lancamento,
      });
    }
    await apagarMeses(tx, foraDaVigencia);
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

  const hoje = new Date();
  const registros = await registrosDaReceita(existente);
  const futuros = registrosDepoisDe(registros, indiceDaData(hoje));

  // Receita com mês lançado não é apagada, e sim encerrada no mês atual, para o
  // passado continuar como foi (spec-01 §3.31.3).
  if (resumirRegistros(registros, hoje).jaComecou) {
    const { mes, ano } = mesDoIndice(Math.min(indiceDoFim(existente), indiceDaData(hoje)));
    await db.$transaction(async (tx) => {
      await tx.valorPadrao.update({ where: { id }, data: { mesFim: mes, anoFim: ano } });
      await apagarMeses(tx, futuros);
    });

    revalidarTelasAfetadas();
    return { success: true };
  }

  // Consolidações (spec-01 §3.8, §3.9) referenciam o item via FK RESTRICT —
  // sem apagá-las primeiro, apagar um item consolidado falha com violação de
  // integridade referencial. As transações geradas por consolidação de
  // despesa sobrevivem (spec-01 §3.9) — só o registro de vínculo é apagado,
  // e o lançamento volta a aparecer no agrupamento por dia. Os de receita que
  // ainda não começou são todos de meses futuros, e saem com ela.
  await db.$transaction(async (tx) => {
    await apagarMeses(tx, futuros);
    await tx.consolidacaoValorPadrao.deleteMany({ where: { valorPadraoId: id } });
    await tx.valorPadrao.delete({ where: { id } });
  });

  revalidarTelasAfetadas();
  return { success: true };
}

// Ajuste de uma receita padrão num mês (spec-01 §3.31.4, Design §38.5), feito na
// Visão mensal. Altera o lançamento do mês ou o cria, em mês futuro ou marcado
// como não recebido. Valor zero é "não recebi": resolve o mês sem lançamento,
// como nas despesas.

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

  const valorNum = paraNumeroNaoNegativo(valor);
  if (valorNum === null) {
    return { error: "Valor deve ser um número maior ou igual a zero." };
  }

  const chave = { valorPadraoId, mesReferencia: mes, anoReferencia: ano };
  const onde = { valorPadraoId_mesReferencia_anoReferencia: chave };

  const erro = await db.$transaction(async (tx) => {
    const existente = await tx.consolidacaoValorPadrao.findUnique({ where: onde });
    if (!existente && !valeNoMes(item, mes, ano)) {
      return "Esta receita padrão não vale neste mês.";
    }

    if (valorNum === 0) {
      // Zera o vínculo ANTES de apagar: o Cascade levaria o registro.
      await tx.consolidacaoValorPadrao.upsert({
        where: onde,
        create: chave,
        update: { transacaoId: null },
      });
      if (existente?.transacaoId) {
        await tx.transacao.delete({ where: { id: existente.transacaoId } });
      }
      return null;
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
    await desfazerLancamento(db, registro);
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
