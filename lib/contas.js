import { CircleDollarSign, CreditCard, PiggyBank } from "lucide-react";

export const TIPO_CONTA_LABELS = {
  CONTA_CORRENTE: "Conta corrente",
  CARTAO_CREDITO: "Cartão de crédito",
  CONTA_INVESTIMENTO: "Conta de investimento",
};

export const TIPO_CONTA_ICONES = {
  CONTA_CORRENTE: CircleDollarSign,
  CARTAO_CREDITO: CreditCard,
  CONTA_INVESTIMENTO: PiggyBank,
};

// Os mesmos símbolos para quem trabalha com o meio, e não com a conta.
export const MEIO_ICONES = {
  DEBITO: TIPO_CONTA_ICONES.CONTA_CORRENTE,
  CREDITO: TIPO_CONTA_ICONES.CARTAO_CREDITO,
};

// Por extenso onde só o ícone não basta: duas contas podem ter o mesmo nome.
export const MODALIDADE_LABELS = {
  CONTA_CORRENTE: "débito",
  CARTAO_CREDITO: "crédito",
};

// Conta que já vem escolhida ao pagar uma despesa padrão (Design §32.6): a do
// lançamento; a última usada naquela despesa, se ainda for conta corrente; a
// única que existe; ou nenhuma, para o usuário escolher.
export function contaInicialDespesa({ contaId, ultimaContaId }, contasCorrentes) {
  if (contaId) return contaId;
  if (contasCorrentes.some((conta) => conta.id === ultimaContaId)) return ultimaContaId;
  return contasCorrentes.length === 1 ? contasCorrentes[0].id : "";
}
