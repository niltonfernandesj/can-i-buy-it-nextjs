import { describe, it, expect } from "vitest";
import { CATEGORIAS_INICIAIS, CORES_CATEGORIA_VALIDAS } from "./categorias";

describe("CATEGORIAS_INICIAIS", () => {
  it("são as sete combinadas, nesta ordem", () => {
    expect(CATEGORIAS_INICIAIS.map((c) => c.nome)).toEqual([
      "Mercado",
      "Lazer",
      "Saúde",
      "Transporte",
      "Moradia",
      "Salário",
      "Outros",
    ]);
  });

  it("usam só cores da paleta", () => {
    for (const { cor } of CATEGORIAS_INICIAIS) expect(CORES_CATEGORIA_VALIDAS).toContain(cor);
  });
});
