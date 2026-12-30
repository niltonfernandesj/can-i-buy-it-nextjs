import { describe, expect, it } from "vitest";
import { aoRolar, menuAberto } from "./recolher-menu";

const MAXIMO = 1000;
const rolar = (estado, ...posicoes) =>
  posicoes.reduce((atual, y) => aoRolar(atual, y, MAXIMO), estado);

describe("aoRolar", () => {
  it("encolhe só depois de descer 14 px seguidos", () => {
    expect(rolar(menuAberto(100), 107, 113).recolhido).toBe(false);
    expect(rolar(menuAberto(100), 107, 113, 114).recolhido).toBe(true);
  });

  it("volta depois de subir 10 px", () => {
    const recolhido = rolar(menuAberto(100), 300);
    expect(rolar(recolhido, 291).recolhido).toBe(true);
    expect(rolar(recolhido, 291, 290).recolhido).toBe(false);
  });

  it("recomeça a contar quando o sentido inverte", () => {
    expect(rolar(menuAberto(100), 110, 105, 115).recolhido).toBe(false);
    expect(rolar(menuAberto(100), 300, 295, 305, 296).recolhido).toBe(true);
  });

  it("fica aberta no topo, mesmo descendo", () => {
    expect(rolar(menuAberto(100), 300, 8).recolhido).toBe(false);
    expect(rolar(menuAberto(0), 8).recolhido).toBe(false);
  });

  it("ignora o elástico no fim e no começo da página", () => {
    expect(rolar(menuAberto(900), 1000, 1060, 1030, 1000).recolhido).toBe(true);
    expect(rolar(menuAberto(0), -80, -40, 0).recolhido).toBe(false);
  });

  it("não encolhe em página que não rola", () => {
    expect(aoRolar(menuAberto(0), 40, 0).recolhido).toBe(false);
    expect(aoRolar(menuAberto(0), 40, -5).recolhido).toBe(false);
  });

  it("volta quando a página encurta até caber na tela", () => {
    const recolhido = rolar(menuAberto(0), 200);
    expect(aoRolar(recolhido, 0, 0).recolhido).toBe(false);
  });

  it("depois de reaberta, conta a partir de onde está", () => {
    expect(rolar(menuAberto(500), 505).recolhido).toBe(false);
    expect(rolar(menuAberto(500), 514).recolhido).toBe(true);
  });
});
