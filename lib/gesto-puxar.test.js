import { describe, expect, it } from "vitest";
import { DISPARO_PX, direcaoDoGesto, distanciaPuxada } from "./gesto-puxar";

describe("direcaoDoGesto", () => {
  it("não decide enquanto o dedo andou menos de 8px", () => {
    expect(direcaoDoGesto(0, 7, true)).toBeNull();
    expect(direcaoDoGesto(5, 5, true)).toBeNull();
  });

  it("para baixo é puxar só no topo da tela", () => {
    expect(direcaoDoGesto(3, 12, true)).toBe("puxar");
    expect(direcaoDoGesto(3, 12, false)).toBe("rolar");
  });

  it("para cima é rolar, mesmo no topo", () => {
    expect(direcaoDoGesto(0, -12, true)).toBe("rolar");
  });

  it("para os lados fica com a troca de mês", () => {
    expect(direcaoDoGesto(-12, 6, true)).toBe("lado");
    expect(direcaoDoGesto(12, -6, false)).toBe("lado");
  });
});

describe("distanciaPuxada", () => {
  it("começa em zero e nunca é negativa", () => {
    expect(distanciaPuxada(8)).toBe(0);
    expect(distanciaPuxada(0)).toBe(0);
    expect(distanciaPuxada(-50)).toBe(0);
  });

  it("cresce sempre, cada vez mais devagar", () => {
    const [a, b, c] = [100, 200, 300].map(distanciaPuxada);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(c - b).toBeLessThan(b - a);
  });

  it("alcança o ponto de disparo num arraste confortável", () => {
    expect(distanciaPuxada(90)).toBeLessThan(DISPARO_PX);
    expect(distanciaPuxada(120)).toBeGreaterThan(DISPARO_PX);
  });
});
