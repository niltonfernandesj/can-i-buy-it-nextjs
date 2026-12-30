import { acessoDaPagina } from "@/lib/sessao";
import { ContasClient } from "./contas-client";

// Gerada no build, seria a mesma para todas as famílias (Design §39.4).
export const dynamic = "force-dynamic";

export default async function ContasPage() {
  const { db } = await acessoDaPagina();
  const contas = await db.conta.findMany({
    orderBy: { criadoEm: "asc" },
    include: { _count: { select: { transacoes: true } } },
  });

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-2xl font-semibold">Contas</h1>
      <ContasClient contas={contas} />
    </main>
  );
}
