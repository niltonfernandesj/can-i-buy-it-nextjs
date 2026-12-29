import { valorComSinal } from "@/lib/estorno";
import { ultimoDiaDoMes } from "@/lib/parcelamento";

/**
 * As faturas de um mês, uma por cartão com lançamento (spec-01 §3.25.4,
 * Design §32.10). `transacoes` traz as compras e os estornos no crédito do mês
 * de referência, cada uma com a `conta` (o cartão).
 */
export function montarFaturas({ transacoes, mes, ano, hoje }) {
  const porCartao = new Map();
  for (const transacao of transacoes) {
    const { conta } = transacao;
    if (!porCartao.has(conta.id)) porCartao.set(conta.id, { cartao: conta, compras: [] });
    porCartao.get(conta.id).compras.push(transacao);
  }

  return Array.from(porCartao.values())
    .sort(
      (a, b) =>
        a.cartao.diaVencimento - b.cartao.diaVencimento ||
        a.cartao.nome.localeCompare(b.cartao.nome, "pt-BR"),
    )
    .map(({ cartao, compras }) => {
      // O mês de referência é o do vencimento. Vencimento dia 31 num mês
      // curto cai no último dia dele.
      const dia = Math.min(cartao.diaVencimento, ultimoDiaDoMes(ano, mes));
      const doisDigitos = (n) => String(n).padStart(2, "0");

      return {
        contaId: cartao.id,
        nome: cartao.nome,
        vencimento: `${doisDigitos(dia)}/${doisDigitos(mes)}`,
        // O próprio dia do vencimento ainda conta como "vence em".
        vencida: hoje > new Date(ano, mes - 1, dia, 23, 59, 59, 999),
        // Líquido: o banco também abate o estorno dentro da fatura. Em
        // centavos, para um estorno integral dar zero, e não "-R$ 0,00".
        total:
          compras.reduce((soma, t) => soma + Math.round(valorComSinal(t) * 100), 0) / 100,
        compras: [...compras].sort((a, b) => new Date(a.dataCompra) - new Date(b.dataCompra)),
      };
    });
}
