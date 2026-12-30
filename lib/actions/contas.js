"use server";

import { revalidatePath } from "next/cache";
import { obterAcesso } from "@/lib/sessao";
import { validarConta } from "@/lib/validacao";

export async function criarConta({ nome, tipo, diaFechamento, diaVencimento }) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db, usuario } = acesso;

  const { erro, valores } = validarConta({ nome, tipo, diaFechamento, diaVencimento });
  if (erro) {
    return { error: erro };
  }

  const { id } = await db.conta.create({
    data: {
      ...valores,
      usuarioId: usuario.id,
    },
  });

  revalidatePath("/contas");
  revalidatePath("/lancamento");
  revalidatePath("/transacoes");
  return { success: true, id };
}

export async function editarConta(id, { nome, tipo, diaFechamento, diaVencimento }) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db } = acesso;

  const contaExistente = await db.conta.findUnique({ where: { id } });
  if (!contaExistente) {
    return { error: "Conta não encontrada." };
  }

  const { erro, valores } = validarConta({ nome, tipo, diaFechamento, diaVencimento });
  if (erro) {
    return { error: erro };
  }

  // tipo/diaFechamento/diaVencimento já determinaram o mesReferencia das
  // transações existentes (Design §17.4) — alterá-los depois corromperia a
  // consolidação silenciosamente. Ficam imutáveis assim que a conta tem
  // qualquer transação vinculada; só o nome continua editável.
  const totalTransacoes = await db.transacao.count({ where: { contaId: id } });

  if (totalTransacoes > 0) {
    const configuracaoMudou =
      valores.tipo !== contaExistente.tipo ||
      valores.diaFechamento !== contaExistente.diaFechamento ||
      valores.diaVencimento !== contaExistente.diaVencimento;

    if (configuracaoMudou) {
      return {
        error:
          "Esta conta já tem transações lançadas: tipo, dia de fechamento e dia de vencimento não podem mais ser alterados — eles já determinaram o mês de referência dos lançamentos existentes. Apenas o nome pode ser editado.",
      };
    }
  }

  await db.conta.update({
    where: { id },
    data: valores,
  });

  revalidatePath("/contas");
  revalidatePath("/lancamento");
  revalidatePath("/transacoes");
  return { success: true };
}

export async function apagarConta(id) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  const { db } = acesso;

  try {
    await db.conta.delete({ where: { id } });
  } catch (err) {
    if (err.code === "P2025") {
      return { error: "Conta não encontrada." };
    }
    if (err.code === "P2003") {
      return { error: "Não é possível apagar esta conta: existem transações ou receitas padrão vinculadas a ela." };
    }
    throw err;
  }

  revalidatePath("/contas");
  revalidatePath("/lancamento");
  revalidatePath("/transacoes");
  return { success: true };
}
