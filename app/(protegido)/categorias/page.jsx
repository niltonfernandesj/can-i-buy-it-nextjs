import { acessoDaPagina } from "@/lib/sessao";
import { CategoriasClient } from "./categorias-client";
import { TituloTela } from "@/components/titulo-tela";

// Gerada no build, seria a mesma para todas as famílias (Design §39.4).
export const dynamic = "force-dynamic";

export default async function CategoriasPage() {
  const { db } = await acessoDaPagina();
  // Ordem por criadoEm (Design §18.1): preserva a posição herdada do enum,
  // que é a ordem dos chips em /lancamento. Novas entram no fim.
  const categorias = await db.categoria.findMany({
    orderBy: { criadoEm: "asc" },
    include: {
      _count: { select: { transacoes: true, valoresPadrao: true } },
    },
  });

  return (
    <main className="mx-auto max-w-3xl p-8 max-md:pb-0 max-md:pt-2">
      <TituloTela>Categorias</TituloTela>
      <CategoriasClient categorias={categorias} />
    </main>
  );
}
