// Barra de composição do mês (spec-01 §3.25.2, Design §32.5): para onde vão as
// entradas. Função pura, sobre números que a página já calculou.

// Somas de centavos em ponto flutuante deixam resíduos como -0.001, que não
// são déficit nem merecem um segmento na barra.
const TOLERANCIA = 0.004;

function semResiduo(valor) {
  return Math.abs(valor) <= TOLERANCIA ? 0 : valor;
}

export function montarBarra({ debito, credito, investido, entradas, disponivel }) {
  const saldo = semResiduo(disponivel);

  const partes = [
    { chave: "gasto", nome: "Já gasto", valor: semResiduo(debito.real + credito.real) },
    { chave: "previsto", nome: "Previsto", valor: semResiduo(debito.estimado + credito.estimado) },
    { chave: "investido", nome: "Investido", valor: semResiduo(investido) },
    { chave: "livre", nome: "Livre", valor: Math.max(0, saldo) },
  ];

  // Só as positivas: estornos podem deixar "Já gasto" negativo, e largura
  // negativa não existe.
  const base = partes.reduce((soma, p) => soma + Math.max(0, p.valor), 0);
  const deficit = saldo < 0;

  return {
    partes: partes.map((p) => ({
      ...p,
      largura: base > 0 ? (Math.max(0, p.valor) / base) * 100 : 0,
    })),
    disponivel: saldo,
    deficit,
    // Onde as entradas acabam: o que está à direita é o que falta.
    marcador: deficit ? (entradas / base) * 100 : null,
  };
}
