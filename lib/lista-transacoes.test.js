import { describe, expect, it } from "vitest";
import { filtrarTransacoes, montarBusca, montarMes, somarPorTipo } from "./lista-transacoes";

let sequencia = 0;
const transacao = (campos) => {
  sequencia += 1;
  return {
    id: `t${sequencia}`,
    descricao: "Mercado",
    tipo: "SAIDA",
    valor: 10,
    contaId: "nubank",
    categoriaId: "mercado",
    dataCompra: new Date("2026-12-05T03:00:00Z"),
    criadoEm: new Date(Date.UTC(2026, 0, 1, 0, sequencia)),
    mesReferencia: 12,
    anoReferencia: 2026,
    numeroParcela: null,
    ...campos,
  };
};
const descricoes = (lista) => lista.map((t) => t.descricao);

describe("filtrarTransacoes", () => {
  const lista = [
    transacao({ descricao: "Farmácia São João", categoriaId: "saude" }),
    transacao({ descricao: "Feira", contaId: "corrente" }),
    transacao({ descricao: "Reserva", contaId: "corrente", categoriaId: null }),
  ];

  it("ignora acentos, maiúsculas e espaços nas pontas", () => {
    expect(descricoes(filtrarTransacoes(lista, { busca: " FARMACIA " }))).toEqual([
      "Farmácia São João",
    ]);
    expect(descricoes(filtrarTransacoes(lista, { busca: "são" }))).toEqual(["Farmácia São João"]);
  });

  it("devolve tudo sem busca nem filtro", () => {
    expect(filtrarTransacoes(lista, {})).toHaveLength(3);
    expect(filtrarTransacoes(lista, { busca: "   " })).toHaveLength(3);
  });

  it("combina conta, categoria e busca", () => {
    expect(descricoes(filtrarTransacoes(lista, { contaId: "corrente" }))).toEqual([
      "Feira",
      "Reserva",
    ]);
    expect(
      descricoes(filtrarTransacoes(lista, { contaId: "corrente", categoriaId: "mercado" })),
    ).toEqual(["Feira"]);
    expect(
      filtrarTransacoes(lista, { busca: "reserva", contaId: "corrente", categoriaId: "mercado" }),
    ).toEqual([]);
  });
});

describe("montarMes", () => {
  it("usa o mês de referência, e não o da compra", () => {
    const { lancamentos } = montarMes(
      [
        transacao({ descricao: "De dezembro", dataCompra: new Date("2026-11-21T03:00:00Z") }),
        transacao({ descricao: "De janeiro", mesReferencia: 1, anoReferencia: 2027 }),
        transacao({ descricao: "De outro ano", anoReferencia: 2025 }),
      ],
      12,
      2026,
    );
    expect(descricoes(lancamentos)).toEqual(["De dezembro"]);
  });

  it("separa as parcelas da segunda em diante", () => {
    const { lancamentos, parcelasAnteriores } = montarMes(
      [
        transacao({ descricao: "Geladeira", numeroParcela: 5 }),
        transacao({ descricao: "Sofá", numeroParcela: 1 }),
        transacao({ descricao: "Feira" }),
      ],
      12,
      2026,
    );
    expect(descricoes(lancamentos)).toEqual(["Feira", "Sofá"]);
    expect(descricoes(parcelasAnteriores)).toEqual(["Geladeira"]);
  });

  it("ordena por dia e, no mesmo dia, pelo último lançado", () => {
    const { lancamentos } = montarMes(
      [
        transacao({ descricao: "Antiga", dataCompra: new Date("2026-12-01T03:00:00Z") }),
        transacao({ descricao: "Primeira do dia" }),
        // Meia-noite UTC literal (Task 81): mesmo dia, hora menor.
        transacao({ descricao: "Última do dia", dataCompra: new Date("2026-12-05T00:00:00Z") }),
        transacao({ descricao: "Recente", dataCompra: new Date("2026-12-09T03:00:00Z") }),
      ],
      12,
      2026,
    );
    expect(descricoes(lancamentos)).toEqual([
      "Recente",
      "Última do dia",
      "Primeira do dia",
      "Antiga",
    ]);
  });
});

describe("montarBusca", () => {
  const em = (mes, ano) => transacao({ mesReferencia: mes, anoReferencia: ano });
  const meses = (grupos) => grupos.map((g) => `${g.mes}/${g.ano}`);

  it("vai do mês atual para trás e deixa os futuros à parte, atravessando o ano", () => {
    const { ateHoje, proximos } = montarBusca(
      [em(2, 2027), em(11, 2026), em(1, 2027), em(12, 2026), em(1, 2026), em(12, 2025), em(12, 2026)],
      12,
      2026,
    );
    expect(meses(ateHoje)).toEqual(["12/2026", "11/2026", "1/2026", "12/2025"]);
    expect(ateHoje[0].transacoes).toHaveLength(2);
    expect(meses(proximos)).toEqual(["1/2027", "2/2027"]);
  });

  it("aceita só meses futuros e nenhum resultado", () => {
    expect(montarBusca([em(1, 2027)], 12, 2026)).toMatchObject({ ateHoje: [], proximos: [{ mes: 1 }] });
    expect(montarBusca([], 12, 2026)).toEqual({ ateHoje: [], proximos: [] });
  });
});

describe("somarPorTipo", () => {
  it("separa saídas de entradas sem resíduo de centavos", () => {
    expect(
      somarPorTipo([
        transacao({ valor: 0.1 }),
        transacao({ valor: 0.2 }),
        transacao({ tipo: "ENTRADA", valor: 299.9 }),
      ]),
    ).toEqual({ saidas: 0.3, entradas: 299.9 });
    expect(somarPorTipo([])).toEqual({ saidas: 0, entradas: 0 });
  });
});
