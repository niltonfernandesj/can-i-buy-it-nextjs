import { acessoDaPagina } from "@/lib/sessao";
import { LancamentoClient } from "./lancamento-client";
import { TituloTela } from "@/components/titulo-tela";

// Gerada no build, seria a mesma para todas as famílias (Design §39.4).
export const dynamic = "force-dynamic";

export default async function LancamentoPage() {
  const { db } = await acessoDaPagina();
  // Só categorias ativas: é formulário de novo lançamento (Design §18.3).
  const [contas, categorias] = await Promise.all([
    db.conta.findMany({ orderBy: { criadoEm: "asc" } }),
    db.categoria.findMany({ where: { ativa: true }, orderBy: { criadoEm: "asc" } }),
  ]);

  return (
    <main className="mx-auto max-w-2xl p-8 max-md:pb-0 max-md:pt-2">
      <TituloTela>Lançamento</TituloTela>
      <LancamentoClient contas={contas} categorias={categorias} />
    </main>
  );
}
