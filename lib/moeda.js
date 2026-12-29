export function formatarCentavosParaReais(centavos) {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatarReais(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// "R$ 10,5k" a partir de mil, para os indicadores da Projeção no celular
// (Design §34.2). Decide pelo valor já em centavos: 999,995 é exibido como
// 1.000,00, e não pode sair por extenso.
export function formatarReaisCurto(valor) {
  const reais = Math.round(Number(valor) * 100) / 100;
  if (Math.abs(reais) < 1000) return formatarReais(reais);

  const milhares = (reais / 1000).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
  return `${milhares}k`;
}
