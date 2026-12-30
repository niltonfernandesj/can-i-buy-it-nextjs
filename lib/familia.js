import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

// Tabelas que têm `familiaId`. Lido do schema, e não digitado: uma tabela nova
// entra sozinha, e uma sem a coluna é recusada (Design §39.4).
const COM_FAMILIA = new Set(
  Prisma.dmmf.datamodel.models
    .filter((model) => model.fields.some((campo) => campo.name === "familiaId"))
    .map((model) => model.name)
);

const LEITURAS_E_EXCLUSOES = new Set([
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
]);

/**
 * Prende uma operação do Prisma a uma família: filtra o que lê, altera e apaga,
 * e grava `familiaId` no que cria. O `familiaId` vem sempre por último, então
 * sobrescreve qualquer um que a chamada traga.
 *
 * Falha fechado: tabela sem a coluna ou operação fora da lista dão erro, em vez
 * de passar sem filtro.
 */
export function prenderAFamilia(familiaId) {
  // Sem isto, um `where: { familiaId: undefined }` não filtraria nada: o Prisma
  // ignora chave indefinida.
  if (!familiaId) throw new Error("Acesso ao banco sem família.");

  return ({ model, operation, args = {}, query }) => {
    if (!COM_FAMILIA.has(model)) {
      throw new Error(`${model} não tem família: use lib/series.js, e não o acesso por família.`);
    }

    const daFamilia = (dados) => ({ ...dados, familiaId });
    const where = daFamilia(args.where);

    if (LEITURAS_E_EXCLUSOES.has(operation)) return query({ ...args, where });

    switch (operation) {
      case "create":
        return query({ ...args, data: daFamilia(args.data) });
      case "createMany":
        return query({ ...args, data: [].concat(args.data).map(daFamilia) });
      case "update":
      case "updateMany":
        return query({ ...args, where, data: daFamilia(args.data) });
      case "upsert":
        return query({
          ...args,
          where,
          create: daFamilia(args.create),
          update: daFamilia(args.update),
        });
      default:
        throw new Error(`Operação sem tratamento por família: ${model}.${operation}`);
    }
  };
}

/**
 * O banco visto por uma família (Design §39.4). Um id de outra se comporta como
 * inexistente. Gravação aninhada e SQL cru não passam por aqui: não use.
 */
export function dbDaFamilia(familiaId) {
  return db.$extends({
    query: { $allModels: { $allOperations: prenderAFamilia(familiaId) } },
  });
}
