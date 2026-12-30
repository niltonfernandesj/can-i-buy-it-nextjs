import { dadosDoLancamento, indiceDaData, indiceDoMes, mesesALancar } from "@/lib/receita-padrao";

/**
 * Cria os lançamentos das receitas padrão até o mês atual (Design §38.3). O `db`
 * é o da família de quem abriu a página: só as receitas dela são lançadas.
 *
 * Chamada pelas páginas, antes das consultas: no layout, que o Next renderiza
 * em paralelo, a página leria antes da gravação. Não é Server Action, para não
 * virar um endpoint. Uma falha vai para o log e não derruba a tela: o mês que
 * ficou sem lançamento entra como previsão e é tentado de novo na próxima vez.
 */
export async function lancarReceitasPendentes(db, hoje = new Date()) {
  try {
    const receitas = await db.valorPadrao.findMany({
      where: { tipo: "ENTRADA", contaId: { not: null } },
      include: { consolidacoes: { select: { mesReferencia: true, anoReferencia: true } } },
    });

    for (const receita of receitas) {
      for (const { mes, ano } of mesesALancar(receita, receita.consolidacoes, hoje)) {
        await lancar(db, receita, mes, ano);
      }
    }
  } catch (erro) {
    console.error("Falha ao lançar receitas padrão:", erro);
  }
}

async function lancar(db, receita, mes, ano) {
  const chave = { valorPadraoId: receita.id, mesReferencia: mes, anoReferencia: ano };

  await db.$transaction(async (tx) => {
    // O registro vem primeiro porque é ele que tem a chave única: com dois
    // acessos ao mesmo tempo, o segundo espera aqui e não cria nada.
    const { count } = await tx.consolidacaoValorPadrao.createMany({
      data: [chave],
      skipDuplicates: true,
    });
    if (count === 0) return;

    const transacao = await tx.transacao.create({
      data: { ...dadosDoLancamento(receita, mes, ano), usuarioId: receita.usuarioId },
    });
    await tx.consolidacaoValorPadrao.update({
      where: { valorPadraoId_mesReferencia_anoReferencia: chave },
      data: { transacaoId: transacao.id },
    });
  });
}

/**
 * Desfaz o lançamento de uma receita padrão (Design §38.5). Até o mês atual, o
 * registro fica, sem transação: é o "não recebi", e a rotina não lança de novo.
 * Em mês futuro o registro sai junto, e o mês volta a ser previsão.
 */
export async function desfazerLancamento(db, registro, hoje = new Date()) {
  const futuro = indiceDoMes(registro.mesReferencia, registro.anoReferencia) > indiceDaData(hoje);
  if (!registro.transacaoId) {
    // Não recebida: só volta a ser previsão se o mês ainda não chegou.
    if (futuro) await db.consolidacaoValorPadrao.delete({ where: { id: registro.id } });
    return;
  }

  const apagar = db.transacao.delete({ where: { id: registro.transacaoId } });

  if (futuro) {
    await apagar; // onDelete: Cascade apaga o registro junto
    return;
  }

  // Zera o vínculo ANTES de apagar: o Cascade levaria o registro.
  await db.$transaction([
    db.consolidacaoValorPadrao.update({ where: { id: registro.id }, data: { transacaoId: null } }),
    apagar,
  ]);
}
