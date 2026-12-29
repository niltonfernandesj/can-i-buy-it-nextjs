import { describe, expect, it } from "vitest";
import { contaInicialDespesa } from "./contas";

const A = { id: "a" };
const B = { id: "b" };

describe("contaInicialDespesa", () => {
  it("usa a conta do lançamento, mesmo que a última usada seja outra", () => {
    expect(contaInicialDespesa({ contaId: "a", ultimaContaId: "b" }, [A, B])).toBe("a");
  });

  it("sem lançamento, usa a última conta em que a despesa foi paga", () => {
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: "b" }, [A, B])).toBe("b");
  });

  it("nunca paga, usa a única conta corrente", () => {
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: null }, [A])).toBe("a");
  });

  it("nunca paga e com mais de uma conta, vem vazia", () => {
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: null }, [A, B])).toBe("");
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: null }, [])).toBe("");
  });

  it("ignora a última conta que não está mais entre as contas correntes", () => {
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: "x" }, [A, B])).toBe("");
    expect(contaInicialDespesa({ contaId: null, ultimaContaId: "x" }, [A])).toBe("a");
  });
});
