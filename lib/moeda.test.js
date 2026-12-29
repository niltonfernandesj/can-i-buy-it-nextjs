import { describe, expect, it } from "vitest";
import { formatarReaisCurto } from "./moeda";

const curto = (valor) => formatarReaisCurto(valor).replace(/\u00a0/g, " ");

describe("formatarReaisCurto", () => {
  it("abaixo de mil, por extenso", () => {
    expect(curto(0)).toBe("R$ 0,00");
    expect(curto(800)).toBe("R$ 800,00");
    expect(curto(999.99)).toBe("R$ 999,99");
    expect(curto(-420.4)).toBe("-R$ 420,40");
  });

  it("a partir de mil, em milhares com até uma casa", () => {
    expect(curto(1000)).toBe("R$ 1k");
    expect(curto(10500)).toBe("R$ 10,5k");
    expect(curto(8214.35)).toBe("R$ 8,2k");
    expect(curto(-2190)).toBe("-R$ 2,2k");
    expect(curto(1250000)).toBe("R$ 1.250k");
  });

  it("decide pelo valor arredondado a centavos", () => {
    expect(curto(999.995)).toBe("R$ 1k");
  });
});
