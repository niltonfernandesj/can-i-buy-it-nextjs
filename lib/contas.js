import { Wallet, CreditCard, PiggyBank } from "lucide-react";

export const TIPO_CONTA_LABELS = {
  CONTA_CORRENTE: "Conta corrente",
  CARTAO_CREDITO: "Cartão de crédito",
  CONTA_INVESTIMENTO: "Conta de investimento",
};

export const TIPO_CONTA_ICONES = {
  CONTA_CORRENTE: Wallet,
  CARTAO_CREDITO: CreditCard,
  CONTA_INVESTIMENTO: PiggyBank,
};

// Conta que já vem escolhida ao pagar uma despesa padrão (Design §32.6): a do
// lançamento; a última usada naquela despesa, se ainda for conta corrente; a
// única que existe; ou nenhuma, para o usuário escolher.
export function contaInicialDespesa({ contaId, ultimaContaId }, contasCorrentes) {
  if (contaId) return contaId;
  if (contasCorrentes.some((conta) => conta.id === ultimaContaId)) return ultimaContaId;
  return contasCorrentes.length === 1 ? contasCorrentes[0].id : "";
}
