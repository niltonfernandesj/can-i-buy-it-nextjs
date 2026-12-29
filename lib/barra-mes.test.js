import { describe, expect, it } from "vitest";
import { montarBarra } from "./barra-mes";

const montar = (gasto, previsto, investido, entradas, disponivel) =>
  montarBarra({
    debito: { real: gasto, estimado: previsto },
    credito: { real: 0, estimado: 0 },
    investido,
    entradas,
    disponivel: disponivel ?? entradas - gasto - previsto - investido,
  });
const larguras = (barra) => barra.partes.map((p) => p.largura);
const valores = (barra) => barra.partes.map((p) => p.valor);
const soma = (lista) => lista.reduce((a, b) => a + b, 0);

describe("montarBarra", () => {
  it("com sobra: as quatro partes somam as entradas e a barra inteira", () => {
    const barra = montar(5010.1, 1120, 1200, 11140);
    expect(soma(valores(barra))).toBeCloseTo(11140, 2);
    expect(soma(larguras(barra))).toBeCloseTo(100, 6);
    expect(larguras(barra)[0]).toBeCloseTo(44.97, 2);
    expect(larguras(barra)[3]).toBeCloseTo(34.2, 2);
    expect(barra.deficit).toBe(false);
    expect(barra.marcador).toBeNull();
  });

  it("em déficit: sem parte livre e com marcador onde as entradas acabam", () => {
    const barra = montar(1363.1, 9580, 0, 10500);
    expect(barra.deficit).toBe(true);
    expect(barra.disponivel).toBeCloseTo(-443.1, 2);
    expect(valores(barra)[3]).toBe(0);
    expect(larguras(barra)[2]).toBe(0);
    expect(larguras(barra)[3]).toBe(0);
    expect(soma(larguras(barra))).toBeCloseTo(100, 6);
    expect(barra.marcador).toBeCloseTo(95.95, 2);
  });

  it("soma débito e crédito em Já gasto e em Previsto", () => {
    const barra = montarBarra({
      debito: { real: 100, estimado: 30 },
      credito: { real: 50, estimado: 20 },
      investido: 0,
      entradas: 1000,
      disponivel: 800,
    });
    expect(valores(barra)).toEqual([150, 50, 0, 800]);
  });

  it("tudo zero: nenhuma largura e nenhum déficit", () => {
    const barra = montar(0, 0, 0, 0);
    expect(larguras(barra)).toEqual([0, 0, 0, 0]);
    expect(barra.deficit).toBe(false);
  });

  it("sem entradas e com gasto: marcador no início", () => {
    const barra = montar(200, 0, 0, 0);
    expect(barra.deficit).toBe(true);
    expect(barra.marcador).toBe(0);
  });

  it("Já gasto negativo por estorno: valor mantido, sem largura", () => {
    const barra = montar(-300, 100, 0, 1000);
    expect(valores(barra)).toEqual([-300, 100, 0, 1200]);
    expect(larguras(barra)[0]).toBe(0);
    expect(soma(larguras(barra))).toBeCloseTo(100, 6);
    expect(soma(valores(barra))).toBe(1000);
  });

  it("resíduo de ponto flutuante não é déficit nem vira segmento", () => {
    const negativo = montar(1000, 0, 0, 1000, -0.001);
    expect(negativo.deficit).toBe(false);
    expect(Object.is(negativo.disponivel, 0)).toBe(true); // -0 sairia "-R$ 0,00"
    expect(larguras(montar(1000, 0, 0, 1000, 0.001))[3]).toBe(0);
    expect(montar(1000.01, 0, 0, 1000, -0.01).deficit).toBe(true);
  });
});
