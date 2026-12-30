import { describe, expect, it } from "vitest";
import {
  categoriaDoGasto,
  contarPassos,
  escolherCategoria,
  etapaInicial,
  etapasDoAcesso,
  limparRascunho,
  meioSugerido,
  validarEtapa,
} from "./primeiro-acesso";

const TODAS = ["abertura", "senha", "conta", "cartao", "receita", "gastos"];

describe("etapasDoAcesso", () => {
  const etapas = (senhaProvisoria, assistentePendente, familiaTemConta) =>
    etapasDoAcesso({ senhaProvisoria, assistentePendente, familiaTemConta });

  it("família sem conta passa por tudo, com ou sem a senha criada", () => {
    expect(etapas(true, true, false)).toEqual(TODAS);
    expect(etapas(false, true, false)).toEqual(TODAS);
  });

  it("família com conta vê só a abertura e a senha", () => {
    expect(etapas(true, true, true)).toEqual(["abertura", "senha"]);
  });

  it("senha redefinida depois do assistente pede só a senha", () => {
    expect(etapas(true, false, true)).toEqual(["senha"]);
  });

  it("quem já usa o app não tem etapa nenhuma", () => {
    expect(etapas(false, false, true)).toEqual([]);
  });
});

describe("etapaInicial", () => {
  const inicial = (etapas, senhaProvisoria, etapa) =>
    etapaInicial(etapas, { senhaProvisoria, rascunho: { etapa } });

  it("com senha provisória, começa do início, mesmo com rascunho", () => {
    expect(inicial(TODAS, true, null)).toBe("abertura");
    expect(inicial(TODAS, true, "gastos")).toBe("abertura");
    expect(inicial(["senha"], true, null)).toBe("senha");
  });

  it("com a senha criada, retoma do rascunho ou segue para a conta", () => {
    expect(inicial(TODAS, false, "receita")).toBe("receita");
    expect(inicial(TODAS, false, null)).toBe("conta");
  });

  it("ignora a etapa que a família não precisa mais", () => {
    expect(inicial(["abertura", "senha"], false, "gastos")).toBe("senha");
  });
});

describe("limparRascunho", () => {
  it("vazio, sugere só o nome da receita", () => {
    const vazio = limparRascunho(null);
    expect(vazio.receita.descricao).toBe("Salário");
    expect(vazio.conta.nome).toBe("");
    expect(vazio.cartao.usa).toBe(false);
    expect(vazio.gastos.lista).toEqual([]);
  });

  it("não devolve a sugestão a quem apagou o nome da receita", () => {
    expect(limparRascunho({ receita: { descricao: "" } }).receita.descricao).toBe("");
  });

  it("descarta campo desconhecido, inclusive senha", () => {
    const limpo = limparRascunho({
      senha: "segredo",
      conta: { nome: "Banco", senha: "segredo", familiaId: "outra" },
      gastos: { lista: [{ nome: "Luz", valor: 100, usuarioId: "x" }] },
    });
    expect(JSON.stringify(limpo)).not.toMatch(/segredo|outra|usuarioId/);
    expect(limpo.gastos.lista).toEqual([{ nome: "Luz", valor: 100, meio: "DEBITO" }]);
  });

  it("troca por vazio o que vem com tipo ou valor errado", () => {
    const limpo = limparRascunho({
      etapa: "admin",
      conta: { nome: { toString: "x" } },
      cartao: { usa: "sim", fechamento: "3a", vencimento: 10 },
      receita: { valor: -5, dia: "123" },
      gastos: { lista: "nada" },
    });
    expect(limpo.etapa).toBeNull();
    expect(limpo.conta.nome).toBe("");
    expect(limpo.cartao).toEqual({ usa: false, nome: "", fechamento: "3", vencimento: "" });
    expect(limpo.receita).toMatchObject({ valor: 0, dia: "12" });
    expect(limpo.gastos.lista).toEqual([]);
  });

  it("limita o tamanho do texto e a quantidade de gastos", () => {
    const lista = Array.from({ length: 50 }, () => ({ nome: "x".repeat(500), valor: 1 }));
    const limpo = limparRascunho({ gastos: { lista } });
    expect(limpo.gastos.lista).toHaveLength(30);
    expect(limpo.gastos.lista[0].nome).toHaveLength(80);
  });

  it("gasto no crédito só existe com cartão", () => {
    const meios = (usa) =>
      limparRascunho({
        cartao: { usa },
        gastos: { lista: [{ meio: "CREDITO" }, { meio: "DEBITO" }, { meio: "PIX" }, {}] },
      }).gastos.lista.map((gasto) => gasto.meio);
    expect(meios(true)).toEqual(["CREDITO", "DEBITO", "DEBITO", "DEBITO"]);
    expect(meios(false)).toEqual(Array(4).fill("DEBITO"));
  });

  it("repetido, dá o mesmo resultado", () => {
    const limpo = limparRascunho({ etapa: "gastos", conta: { nome: "Banco" } });
    expect(limparRascunho(limpo)).toEqual(limpo);
  });
});

describe("validarEtapa", () => {
  const campos = (etapa, dados) => validarEtapa(etapa, limparRascunho(dados))?.campos ?? null;
  const cartao = { usa: true, nome: "Nubank", fechamento: "3", vencimento: "31" };

  it("conta: exige o nome", () => {
    expect(campos("conta", { conta: { nome: "  " } })).toEqual(["conta-nome"]);
    expect(campos("conta", { conta: { nome: "Banco" } })).toBeNull();
  });

  it("cartão: exige nome e dias de quem usa", () => {
    expect(campos("cartao", { cartao })).toBeNull();
    expect(campos("cartao", { cartao: { ...cartao, nome: "" } })).toEqual(["cartao-nome"]);
    expect(
      campos("cartao", { cartao: { ...cartao, fechamento: "0", vencimento: "32" } })
    ).toEqual(["cartao-fechamento", "cartao-vencimento"]);
    expect(campos("cartao", { cartao: { usa: false, fechamento: "99" } })).toBeNull();
  });

  it("receita: exige nome, valor e dia, a menos que tenha sido pulada", () => {
    expect(campos("receita", { receita: { descricao: "" } })).toEqual(["receita-descricao"]);
    expect(campos("receita", {})).toEqual(["receita-valor"]);
    const receita = { descricao: "Salário", valor: 500000 };
    expect(campos("receita", { receita })).toEqual(["receita-dia"]);
    expect(campos("receita", { receita: { ...receita, dia: "5" } })).toBeNull();
    expect(campos("receita", { receita: { pulada: true } })).toBeNull();
  });

  it("gastos: exige ao menos um, com nome e valor, a menos que pulados", () => {
    expect(campos("gastos", {})).toEqual([]);
    const lista = [{ nome: "Luz", valor: 1 }, { nome: "", valor: 2 }, { nome: "Água" }];
    expect(campos("gastos", { gastos: { lista } })).toEqual(["gasto-nome-1", "gasto-valor-2"]);
    expect(campos("gastos", { gastos: { lista: lista.slice(0, 1) } })).toBeNull();
    expect(campos("gastos", { gastos: { pulados: true, lista } })).toBeNull();
  });

  it("abertura e senha não têm o que conferir aqui", () => {
    expect(campos("abertura", {})).toBeNull();
    expect(campos("senha", {})).toBeNull();
  });
});

describe("contarPassos", () => {
  const nada = { receita: false, gastos: false, lancamento: false };
  const tudo = { receita: true, gastos: true, lancamento: true };

  it("a conta já conta como feita, e a tela inicial só no celular", () => {
    expect(contarPassos(nada, false)).toEqual({
      celular: { prontos: 1, total: 5, completo: false },
      computador: { prontos: 1, total: 4, completo: false },
    });
  });

  it("instalado, a tela inicial está feita", () => {
    const { celular, computador } = contarPassos({ ...nada, receita: true }, true);
    expect(celular).toMatchObject({ prontos: 3, completo: false });
    expect(computador).toMatchObject({ prontos: 2, completo: false });
  });

  it("o computador completa sem a tela inicial; o celular, não", () => {
    expect(contarPassos(tudo, false)).toEqual({
      celular: { prontos: 4, total: 5, completo: false },
      computador: { prontos: 4, total: 4, completo: true },
    });
    expect(contarPassos(tudo, true).celular.completo).toBe(true);
  });
});

describe("categorias", () => {
  const familia = ["Mercado", "Moradia", "Salário", "Outros"].map((nome) => ({ nome }));

  it("contas da casa vão para Moradia, e o resto para Outros", () => {
    expect(["Aluguel", "Condomínio", "Energia", "Água", "Internet"].map(categoriaDoGasto)).toEqual(
      Array(5).fill("Moradia")
    );
    expect(categoriaDoGasto(" aluguel ")).toBe("Moradia");
    expect(categoriaDoGasto("Streaming")).toBe("Lazer");
    expect(categoriaDoGasto("Academia")).toBe("Saúde");
    expect(categoriaDoGasto("Escola")).toBe("Outros");
  });

  it("Streaming e Academia entram no crédito, se houver cartão", () => {
    expect(["Streaming", "Academia", "Aluguel", ""].map((nome) => meioSugerido(nome, true))).toEqual(
      ["CREDITO", "CREDITO", "DEBITO", "DEBITO"]
    );
    expect(meioSugerido("Streaming", false)).toBe("DEBITO");
  });

  it("sem a indicada, usa Outros; sem Outros, a primeira", () => {
    expect(escolherCategoria(familia, "Salário").nome).toBe("Salário");
    expect(escolherCategoria(familia, "Renda").nome).toBe("Outros");
    expect(escolherCategoria(familia.slice(0, 2), "Renda").nome).toBe("Mercado");
  });
});
