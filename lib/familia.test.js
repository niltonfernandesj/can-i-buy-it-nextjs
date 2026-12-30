import { describe, it, expect, vi } from "vitest";
import { Prisma } from "@prisma/client";

vi.mock("@/lib/db", () => ({ db: {} }));

import { prenderAFamilia } from "./familia";

// Dados públicos, iguais para todas as famílias (Design §39.2). Uma tabela nova
// ou tem `familiaId` ou entra aqui, por decisão.
const PUBLICAS = ["TaxaDiaria", "IndiceMensal", "ProjecaoIndice"];

const operar = (operation, args, model = "Transacao") => {
  const query = vi.fn((a) => a);
  return prenderAFamilia("minha")({ model, operation, args, query });
};

describe("schema", () => {
  const models = Prisma.dmmf.datamodel.models.filter((m) => m.name !== "Familia");
  const familiaDe = (model) => model.fields.find((f) => f.name === "familiaId");

  it("toda tabela tem família ou é pública", () => {
    const semFamilia = models.filter((m) => !familiaDe(m)).map((m) => m.name);
    expect(semFamilia.sort()).toEqual([...PUBLICAS].sort());
  });

  it("a família é obrigatória", () => {
    const opcionais = models.filter((m) => familiaDe(m)?.isRequired === false).map((m) => m.name);
    expect(opcionais).toEqual([]);
  });

  // Uma chave simples aceitaria a conta de outra família. As exceções são a
  // própria família e a autoria.
  it("todo vínculo entre tabelas de dados inclui a família", () => {
    const simples = models.flatMap((m) =>
      m.fields
        .filter((f) => f.relationFromFields?.length && !["Familia", "Usuario"].includes(f.type))
        .filter((f) => !f.relationFromFields.includes("familiaId"))
        .map((f) => `${m.name}.${f.name}`)
    );
    expect(simples).toEqual([]);
  });
});

describe("prenderAFamilia", () => {
  it.each([
    "findMany",
    "findFirst",
    "findFirstOrThrow",
    "findUnique",
    "findUniqueOrThrow",
    "count",
    "aggregate",
    "groupBy",
    "delete",
    "deleteMany",
  ])("%s filtra pela família e preserva o resto", (operacao) => {
    expect(operar(operacao, { where: { id: "t1" }, take: 3 })).toEqual({
      where: { id: "t1", familiaId: "minha" },
      take: 3,
    });
  });

  it("filtra também sem nenhum argumento", () => {
    expect(operar("findMany", undefined)).toEqual({ where: { familiaId: "minha" } });
  });

  // O Prisma soma as chaves do `where` com E: um OR não escapa do filtro.
  it("mantém o filtro ao lado de um OR", () => {
    const OR = [{ mesReferencia: 1 }, { mesReferencia: 2 }];
    expect(operar("findMany", { where: { OR } }).where).toEqual({ OR, familiaId: "minha" });
  });

  it("sobrescreve a família forjada no filtro", () => {
    expect(operar("findMany", { where: { familiaId: "outra" } }).where.familiaId).toBe("minha");
  });

  it("create grava a família, mesmo com outra forjada", () => {
    expect(operar("create", { data: { valor: 1, familiaId: "outra" } }).data).toEqual({
      valor: 1,
      familiaId: "minha",
    });
  });

  it("createMany grava a família em cada linha, em lista ou não", () => {
    const linhas = operar("createMany", {
      data: [{ valor: 1 }, { valor: 2, familiaId: "outra" }],
      skipDuplicates: true,
    });
    expect(linhas).toEqual({
      data: [
        { valor: 1, familiaId: "minha" },
        { valor: 2, familiaId: "minha" },
      ],
      skipDuplicates: true,
    });
    expect(operar("createMany", { data: { valor: 1 } }).data).toEqual([
      { valor: 1, familiaId: "minha" },
    ]);
  });

  it.each(["update", "updateMany"])("%s filtra e não deixa mudar de família", (operacao) => {
    expect(operar(operacao, { where: { id: "t1" }, data: { valor: 1, familiaId: "outra" } })).toEqual({
      where: { id: "t1", familiaId: "minha" },
      data: { valor: 1, familiaId: "minha" },
    });
  });

  it("upsert filtra e grava a família nos dois caminhos", () => {
    const resultado = operar("upsert", {
      where: { id: "t1" },
      create: { valor: 1, familiaId: "outra" },
      update: { valor: 2, familiaId: "outra" },
    });
    expect(resultado).toEqual({
      where: { id: "t1", familiaId: "minha" },
      create: { valor: 1, familiaId: "minha" },
      update: { valor: 2, familiaId: "minha" },
    });
  });

  it("não altera os argumentos de quem chamou", () => {
    const args = { where: { id: "t1" }, data: { valor: 1 } };
    operar("update", args);
    expect(args).toEqual({ where: { id: "t1" }, data: { valor: 1 } });
  });

  it.each(PUBLICAS)("recusa %s, que não tem família", (model) => {
    expect(() => operar("findMany", {}, model)).toThrow(/não tem família/);
  });

  it("recusa operação que não conhece", () => {
    expect(() => operar("createManyAndReturn", { data: [] })).toThrow(/sem tratamento/);
  });

  it.each([undefined, null, ""])("recusa família ausente (%s)", (familiaId) => {
    expect(() => prenderAFamilia(familiaId)).toThrow(/sem família/);
  });
});
