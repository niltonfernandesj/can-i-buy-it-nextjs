"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import {
  categoriaDoGasto,
  escolherCategoria,
  limparRascunho,
  validarEtapa,
} from "@/lib/primeiro-acesso";
import { ERRO_SENHA_CURTA, SENHA_MIN_CARACTERES } from "@/lib/senha";
import { obterAcesso } from "@/lib/sessao";
import { validarConta, validarValorPadrao } from "@/lib/validacao";

// As ações do assistente não chamam revalidatePath: ele redesenharia a tela, que
// já não teria etapas, e a pessoa sairia dela antes do "Tudo pronto!".

/**
 * A própria senha, sem pedir a atual. Por isso só vale no primeiro acesso ou com
 * senha provisória; fora daí, é trocarSenha (Design §43.3).
 */
export async function criarSenha({ nova }) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  if (!usuario.senhaProvisoria && usuario.assistenteConcluidoEm) {
    return { error: "Troque a senha no menu do usuário." };
  }
  if (typeof nova !== "string" || nova.length < SENHA_MIN_CARACTERES) {
    return { error: ERRO_SENHA_CURTA };
  }

  const { senhaHash } = await db.usuario.findUniqueOrThrow({
    where: { id: usuario.id },
    select: { senhaHash: true },
  });
  if (await bcrypt.compare(nova, senhaHash)) {
    return {
      error: usuario.senhaProvisoria
        ? "Escolha uma senha diferente da que você recebeu."
        : "Essa já é a sua senha.",
    };
  }

  await db.usuario.update({
    where: { id: usuario.id },
    data: { senhaHash: await bcrypt.hash(nova, 10), senhaProvisoria: false },
  });
  return { success: true };
}

/** Guarda o que foi preenchido, para a pessoa retomar de onde parou. */
export async function salvarRascunho(dados) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  await db.usuario.updateMany({
    where: { id: usuario.id, assistenteConcluidoEm: null },
    data: { assistenteRascunho: limparRascunho(dados) },
  });
  return { success: true };
}

// Desfaz a transação com uma mensagem para a tela.
class Recusa extends Error {}

function conferir({ erro, valores }) {
  if (erro) throw new Recusa(erro);
  return valores;
}

/** Cria de uma vez o que foi preenchido e libera o app (Design §43.3). */
export async function concluirAssistente(dados) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  if (usuario.assistenteConcluidoEm) return { success: true };
  if (usuario.senhaProvisoria) return { error: "Crie a sua senha antes de continuar." };

  // Só a primeira chamada encontra a conclusão nula: um segundo toque não altera
  // linha nenhuma, e não cria nada.
  const agora = new Date();
  const marcarConcluido = (tx, extras) =>
    tx.usuario.updateMany({
      where: { id: usuario.id, assistenteConcluidoEm: null },
      data: { assistenteConcluidoEm: agora, assistenteRascunho: Prisma.DbNull, ...extras },
    });

  // Família que já usa o app: não há o que criar, nem primeiros passos a dar.
  if ((await db.conta.count()) > 0) {
    await marcarConcluido(db, { passosDispensadosEm: agora });
    return { success: true };
  }

  const rascunho = limparRascunho(dados);
  for (const etapa of ["conta", "cartao", "receita", "gastos"]) {
    const erro = validarEtapa(etapa, rascunho);
    if (erro) return { error: erro.mensagem };
  }

  try {
    await db.$transaction(async (tx) => {
      const { count } = await marcarConcluido(tx);
      if (count > 0) await criarRegistros(tx, usuario.id, rascunho, agora);
    });
  } catch (err) {
    if (err instanceof Recusa) return { error: err.message };
    throw err;
  }
  return { success: true };
}

/** Esta pessoa abriu o app pelo ícone da tela inicial. Vale a primeira vez. */
export async function registrarInstalacao() {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  await db.usuario.updateMany({
    where: { id: usuario.id, appInstaladoEm: null },
    data: { appInstaladoEm: new Date() },
  });
  return { success: true };
}

/** Primeiros passos some para esta pessoa, em todos os aparelhos, e não volta. */
export async function dispensarPassos() {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  await db.usuario.updateMany({
    where: { id: usuario.id, passosDispensadosEm: null },
    data: { passosDispensadosEm: new Date() },
  });
  for (const pagina of ["/visao-mensal", "/projecao", "/investimentos"]) revalidatePath(pagina);
  return { success: true };
}

async function criarRegistros(tx, usuarioId, { conta, cartao, receita, gastos }, hoje) {
  const criarConta = (dados) =>
    tx.conta.create({ data: { ...conferir(validarConta(dados)), usuarioId } });

  const { id: contaId } = await criarConta({ nome: conta.nome, tipo: "CONTA_CORRENTE" });
  if (cartao.usa) {
    await criarConta({
      nome: cartao.nome,
      tipo: "CARTAO_CREDITO",
      diaFechamento: cartao.fechamento,
      diaVencimento: cartao.vencimento,
    });
  }

  const categorias = await categoriasAtivas(tx);
  const criarValorPadrao = async ({ nome, categoria, centavos, ...dados }) => {
    const resultado = await validarValorPadrao(tx, {
      descricao: nome,
      valor: centavos / 100,
      categoriaId: escolherCategoria(categorias, categoria).id,
      ...dados,
    });
    await tx.valorPadrao.create({ data: { ...conferir(resultado), usuarioId } });
  };

  if (!receita.pulada) {
    await criarValorPadrao({
      nome: receita.descricao,
      categoria: "Salário",
      centavos: receita.valor,
      tipo: "ENTRADA",
      contaId,
      diaDoMes: receita.dia,
      mesInicio: hoje.getMonth() + 1,
      anoInicio: hoje.getFullYear(),
    });
  }
  if (!gastos.pulados) {
    // Um por vez: as telas os listam na ordem em que foram criados.
    for (const { nome, valor, meio } of gastos.lista) {
      await criarValorPadrao({
        nome,
        categoria: categoriaDoGasto(nome),
        centavos: valor,
        tipo: "SAIDA",
        meio,
      });
    }
  }
}

async function categoriasAtivas(tx) {
  const categorias = await tx.categoria.findMany({
    where: { ativa: true },
    orderBy: { criadoEm: "asc" },
  });
  if (categorias.length > 0) return categorias;

  // Nenhuma ativa: Outros volta a valer ou é criada.
  const outros = await tx.categoria.findFirst({ where: { nome: "Outros" } });
  return [
    outros
      ? await tx.categoria.update({ where: { id: outros.id }, data: { ativa: true } })
      : await tx.categoria.create({ data: { nome: "Outros", cor: "cinza" } }),
  ];
}
