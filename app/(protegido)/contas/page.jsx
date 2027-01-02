import { acessoDaPagina } from "@/lib/sessao";
import { ContasClient } from "./contas-client";
import { TituloTela } from "@/components/titulo-tela";

// Gerada no build, seria a mesma para todas as famílias (Design §39.4).
export const dynamic = "force-dynamic";

// `?nova=`: vinda de outra tela, com um formulário já aberto (Design §43.7).
const TIPO_DA_NOVA = new Map([
  ["cartao", "CARTAO_CREDITO"],
  ["corrente", "CONTA_CORRENTE"],
  ["investimento", "CONTA_INVESTIMENTO"],
]);

export default async function ContasPage({ searchParams }) {
  const { db } = await acessoDaPagina();
  const contas = await db.conta.findMany({
    orderBy: { criadoEm: "asc" },
    include: { _count: { select: { transacoes: true } } },
  });

  return (
    <main className="mx-auto max-w-3xl p-8 max-md:pb-0 max-md:pt-2">
      <TituloTela>Contas</TituloTela>
      <ContasClient contas={contas} nova={TIPO_DA_NOVA.get(searchParams?.nova)} />
    </main>
  );
}
