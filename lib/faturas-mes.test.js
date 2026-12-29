import { describe, expect, it } from "vitest";
import { montarFaturas } from "./faturas-mes";

const cartao = (id, nome, diaVencimento) => ({ id, nome, diaVencimento, tipo: "CARTAO_CREDITO" });
const NUBANK = cartao("n", "Nubank", 10);
const ITAU = cartao("i", "Itaú", 15);

const compra = (conta, valor, dataCompra, tipo = "SAIDA") => ({
  conta,
  valor,
  tipo,
  dataCompra: new Date(dataCompra),
});
const montar = (transacoes, { mes = 12, ano = 2026, hoje = new Date(2026, 11, 1) } = {}) =>
  montarFaturas({ transacoes, mes, ano, hoje });

describe("montarFaturas", () => {
  it("sem compras, nenhuma fatura", () => {
    expect(montar([])).toEqual([]);
  });

  it("uma por cartão, em ordem de vencimento e não de nome", () => {
    const faturas = montar([
      compra(ITAU, 50, "2026-11-05T03:00:00Z"),
      compra(NUBANK, 30, "2026-11-06T03:00:00Z"),
      compra(ITAU, 20, "2026-11-07T03:00:00Z"),
    ]);
    expect(faturas.map((f) => [f.nome, f.total])).toEqual([
      ["Nubank", 30],
      ["Itaú", 70],
    ]);
  });

  it("mesmo vencimento: desempata pelo nome", () => {
    const faturas = montar([
      compra(cartao("v", "Visa", 10), 1, "2026-11-05T03:00:00Z"),
      compra(cartao("a", "Água", 10), 1, "2026-11-05T03:00:00Z"),
      compra(NUBANK, 1, "2026-11-05T03:00:00Z"),
    ]);
    expect(faturas.map((f) => f.nome)).toEqual(["Água", "Nubank", "Visa"]);
  });

  it("vencimento limitado ao último dia do mês", () => {
    const lista = [compra(cartao("x", "X", 31), 1, "2027-01-05T03:00:00Z")];
    const vencimento = (mes, ano) => montar(lista, { mes, ano })[0].vencimento;
    expect(vencimento(2, 2027)).toBe("28/02");
    expect(vencimento(2, 2028)).toBe("29/02");
    expect(vencimento(3, 2027)).toBe("31/03");
  });

  it("vence até o próprio dia, inclusive; vencida a partir do seguinte", () => {
    const lista = [compra(NUBANK, 1, "2026-11-05T03:00:00Z")];
    const vencida = (hoje) => montar(lista, { hoje })[0].vencida;
    expect(vencida(new Date(2026, 11, 9, 12))).toBe(false);
    expect(vencida(new Date(2026, 11, 10, 23, 59))).toBe(false);
    expect(vencida(new Date(2026, 11, 11, 0, 0))).toBe(true);
  });

  it("compras da mais antiga para a mais nova", () => {
    const [fatura] = montar([
      compra(NUBANK, 1, "2026-11-20T03:00:00Z"),
      compra(NUBANK, 2, "2026-11-06T03:00:00Z"),
      compra(NUBANK, 3, "2026-11-12T03:00:00Z"),
    ]);
    expect(fatura.compras.map((c) => c.valor)).toEqual([2, 3, 1]);
  });

  it("estorno abate o total, que pode ficar negativo", () => {
    const estorno = (valor) => compra(NUBANK, valor, "2026-11-08T03:00:00Z", "ENTRADA");
    const gasto = compra(NUBANK, 100, "2026-11-06T03:00:00Z");
    expect(montar([gasto, estorno(30)])[0].total).toBe(70);
    expect(montar([gasto, estorno(130)])[0].total).toBe(-30);
  });

  it("estorno integral zera sem resíduo de ponto flutuante", () => {
    const [fatura] = montar([
      compra(NUBANK, 0.1, "2026-11-06T03:00:00Z"),
      compra(NUBANK, 0.2, "2026-11-06T03:00:00Z"),
      compra(NUBANK, 0.3, "2026-11-08T03:00:00Z", "ENTRADA"),
    ]);
    expect(Object.is(fatura.total, 0)).toBe(true);
  });
});
