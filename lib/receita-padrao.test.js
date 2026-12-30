import { describe, expect, it } from "vitest";
import {
  dadosDoLancamento,
  dataDoLancamento,
  estaCompleta,
  mesesALancar,
  montarReceitasDoMes,
  resumirRegistros,
  valeNoMes,
  validarVigencia,
} from "./receita-padrao";

const HOJE = new Date(2027, 1, 10); // fevereiro de 2027
const receita = (extra) => ({
  id: "vp", tipo: "ENTRADA", descricao: "Salário", valor: 7000, contaId: "c", categoriaId: "k",
  diaDoMes: 5, mesInicio: 12, anoInicio: 2026, mesFim: null, anoFim: null, ...extra,
});
const reg = (mesReferencia, anoReferencia, transacaoId = null) => ({
  valorPadraoId: "vp", mesReferencia, anoReferencia, transacaoId,
});
const lista = (item, registros = []) =>
  mesesALancar(item, registros, HOJE).map(({ mes, ano }) => `${mes}/${ano}`);

describe("mesesALancar", () => {
  it("do início ao mês atual, atravessando a virada do ano", () => {
    expect(lista(receita())).toEqual(["12/2026", "1/2027", "2/2027"]);
  });
  it("início no mês atual e no futuro", () => {
    expect(lista(receita({ mesInicio: 2, anoInicio: 2027 }))).toEqual(["2/2027"]);
    expect(lista(receita({ mesInicio: 3, anoInicio: 2027 }))).toEqual([]);
  });
  it("para no fim, e um fim futuro não adianta lançamentos", () => {
    expect(lista(receita({ mesFim: 1, anoFim: 2027 }))).toEqual(["12/2026", "1/2027"]);
    expect(lista(receita({ mesFim: 6, anoFim: 2027 }))).toHaveLength(3);
  });
  it("pula mês com registro, com ou sem lançamento", () => {
    expect(lista(receita(), [reg(12, 2026, "t"), reg(1, 2027), reg(3, 2027, "t3")])).toEqual(["2/2027"]);
  });
  it("incompleta não lança", () => {
    for (const campo of ["contaId", "categoriaId", "diaDoMes", "mesInicio", "anoInicio"]) {
      expect(estaCompleta(receita({ [campo]: null }))).toBe(false);
      expect(lista(receita({ [campo]: null }))).toEqual([]);
    }
  });
});

describe("valeNoMes", () => {
  it("inclui as duas pontas", () => {
    const item = receita({ mesFim: 2, anoFim: 2027 });
    expect([[11, 2026], [12, 2026], [2, 2027], [3, 2027]].map(([m, a]) => valeNoMes(item, m, a)))
      .toEqual([false, true, true, false]);
  });
});

describe("dataDoLancamento", () => {
  it("limita ao último dia do mês", () => {
    expect(dataDoLancamento(31, 2, 2027)).toEqual(new Date(2027, 1, 28));
    expect(dataDoLancamento(31, 2, 2028)).toEqual(new Date(2028, 1, 29));
    expect(dataDoLancamento(5, 2, 2027)).toEqual(new Date(2027, 1, 5));
  });
  it("o lançamento fica no mês da receita, com o valor pedido", () => {
    expect(dadosDoLancamento(receita({ diaDoMes: 31 }), 4, 2027, 7500)).toMatchObject({
      tipo: "ENTRADA", valor: 7500, mesReferencia: 4, anoReferencia: 2027, contaId: "c", categoriaId: "k",
      dataCompra: new Date(2027, 3, 30),
    });
  });
});

describe("montarReceitasDoMes", () => {
  const montar = (mes, ano, consolidacoes = [], transacoes = [], item = receita()) =>
    montarReceitasDoMes({ valoresPadrao: [item], consolidacoes, transacoes, mes, ano, hoje: HOJE });

  it("prevista, lançada e não recebida", () => {
    expect(montar(3, 2027)).toMatchObject([{ situacao: "prevista", valor: 7000, futuro: true, editavel: true }]);
    const t = { id: "t", descricao: "Salário jan", valor: 6900, dataCompra: "d" };
    expect(montar(1, 2027, [reg(1, 2027, "t")], [t])).toMatchObject([
      { situacao: "lancada", descricao: "Salário jan", valor: 6900, valorPadrao: 7000, data: "d", futuro: false },
    ]);
    expect(montar(1, 2027, [reg(1, 2027)])).toMatchObject([{ situacao: "naoRecebida", valor: 0 }]);
  });
  it("some fora da vigência e quando o lançamento mudou de mês", () => {
    expect(montar(11, 2026)).toEqual([]);
    expect(montar(1, 2027, [reg(1, 2027, "t")], [])).toEqual([]);
  });
  it("incompleta aparece sem edição, do mês atual em diante", () => {
    const item = receita({ contaId: null });
    expect(montar(1, 2027, [], [], item)).toEqual([]);
    expect(montar(2, 2027, [], [], item)).toMatchObject([{ situacao: "prevista", editavel: false }]);
  });
});

describe("validarVigencia", () => {
  const validar = (extra) =>
    validarVigencia({ diaDoMes: "5", mesInicio: 12, anoInicio: 2026, mesFim: null, anoFim: null, ...extra });

  it("aceita sem fim, e com fim no próprio mês do início", () => {
    expect(validar().campos).toEqual({ diaDoMes: 5, mesInicio: 12, anoInicio: 2026, mesFim: null, anoFim: null });
    expect(validar({ mesFim: 12, anoFim: 2026 }).campos).toMatchObject({ mesFim: 12, anoFim: 2026 });
  });
  it("recusa dia fora de 1 a 31, mês inválido e fim antes do início", () => {
    for (const diaDoMes of [0, 32, 1.5, "", null, "x"]) expect(validar({ diaDoMes }).erro).toMatch(/dia/);
    for (const extra of [{ mesInicio: null }, { mesInicio: 13 }, { anoInicio: 1 }]) {
      expect(validar(extra).erro).toMatch(/a partir/);
    }
    expect(validar({ mesFim: 1 }).erro).toMatch(/até que mês/);
    expect(validar({ mesFim: 11, anoFim: 2026 }).erro).toMatch(/antes do início/);
  });
});

describe("resumirRegistros", () => {
  it("separa o mês atual dos futuros, em ordem", () => {
    const registros = [reg(4, 2027, "t4"), { ...reg(2, 2027, "t2"), transacao: { valor: "6900.50" } }, reg(3, 2027, "t3")];
    expect(resumirRegistros(registros, HOJE)).toEqual({
      temRegistro: true, jaComecou: true, valorMesAtual: 6900.5,
      futuros: [{ mes: 3, ano: 2027 }, { mes: 4, ano: 2027 }],
    });
  });
  it("não recebida não tem valor, e só futuros é não ter começado", () => {
    expect(resumirRegistros([reg(2, 2027)], HOJE)).toMatchObject({ jaComecou: true, valorMesAtual: null });
    expect(resumirRegistros([reg(3, 2027, "t")], HOJE)).toMatchObject({ temRegistro: true, jaComecou: false });
    expect(resumirRegistros([reg(3, 2027)], HOJE)).toMatchObject({ jaComecou: false, futuros: [] });
    expect(resumirRegistros([], HOJE)).toMatchObject({ temRegistro: false, jaComecou: false });
  });
});
