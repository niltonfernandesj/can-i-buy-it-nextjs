// O `db` recebido é o da família de quem abriu a página (Design §39.4).

/**
 * Bloco "Entradas": entradas regulares + resgates de investimento
 * (ehInvestimento indica quais são resgate, para o texto na UI).
 *
 * Só entradas no débito (spec-01 §3.1 revisado): uma entrada num cartão é um
 * estorno (§3.11) e pertence ao bloco de crédito. Sem o filtro por tipo de
 * conta ela apareceria nos dois lugares.
 */
export async function buscarEntradas(db, mesReferencia, anoReferencia) {
  return db.transacao.findMany({
    where: {
      tipo: "ENTRADA",
      mesReferencia,
      anoReferencia,
      conta: { tipo: "CONTA_CORRENTE" },
      // A receita padrão lançada neste mês tem linha própria. A de outro mês,
      // com a data mudada para este, é uma entrada como as demais (§38.5).
      NOT: { consolidacao: { is: { mesReferencia, anoReferencia } } },
    },
    include: { conta: true, contaInvestimento: true, categoria: true },
    orderBy: { dataCompra: "asc" },
  });
}

/**
 * Bloco "Saídas no débito": saídas em conta corrente, exceto aportes (aporte
 * não é gasto) e exceto lançamentos gerados por consolidação de despesa
 * padrão (Design §13.6) — esses aparecem na checklist de despesas padrão,
 * não entre as outras saídas. `/transacoes` não aplica esse filtro.
 */
export async function buscarSaidasDebito(db, mesReferencia, anoReferencia) {
  return db.transacao.findMany({
    where: {
      tipo: "SAIDA",
      ehInvestimento: false,
      mesReferencia,
      anoReferencia,
      conta: { tipo: "CONTA_CORRENTE" },
      consolidacao: null,
    },
    include: { conta: true, categoria: true },
    orderBy: { dataCompra: "asc" },
  });
}

/**
 * Bloco "Faturas": movimentações em cartão de crédito cujo vencimento cai no
 * mês. O agrupamento por cartão é de `montarFaturas` (lib/faturas-mes.js).
 *
 * Sem filtro por `tipo` (spec-01 §3.11): o bloco traz saídas e estornos, e o
 * sinal de cada linha é resolvido na exibição por `valorComSinal`
 * (lib/estorno.js) — uma ENTRADA aqui é um estorno e entra negativa.
 */
export async function buscarSaidasCredito(db, mesReferencia, anoReferencia) {
  return db.transacao.findMany({
    where: {
      mesReferencia,
      anoReferencia,
      conta: { tipo: "CARTAO_CREDITO" },
    },
    include: { conta: true, categoria: true },
    orderBy: { dataCompra: "asc" },
  });
}

/**
 * Bloco "Investimentos": os aportes do mês, um a um, com a conta de
 * investimento (resgates não entram aqui — aparecem no bloco Entradas).
 */
export async function buscarInvestimentos(db, mesReferencia, anoReferencia) {
  return db.transacao.findMany({
    where: {
      tipo: "SAIDA",
      ehInvestimento: true,
      mesReferencia,
      anoReferencia,
    },
    include: { contaInvestimento: true },
    orderBy: { dataCompra: "asc" },
  });
}
