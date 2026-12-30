import { redirect } from "next/navigation";
import { acessoDaPagina } from "@/lib/sessao";
import { db } from "@/lib/db";
import { FamiliasClient } from "./familias-client";

export default async function FamiliasPage() {
  // Camada 2 de 3 (spec-02 §17.2) — a real proteção está em exigirAdmin(),
  // dentro das Server Actions. Middleware (camada 1) e esta verificação
  // existem para dar a resposta certa ao usuário e reduzir superfície.
  const { usuario } = await acessoDaPagina();
  if (!usuario.ehAdmin) {
    redirect("/visao-mensal");
  }

  // Só nomes e acessos: o administrador não vê os dados das outras famílias, nem
  // totais (Requisitos §3.32.2).
  const familias = await db.familia.findMany({
    orderBy: { criadoEm: "asc" },
    select: {
      id: true,
      nome: true,
      usuarios: {
        orderBy: { criadoEm: "asc" },
        select: { id: true, nome: true, email: true, ehAdmin: true },
      },
    },
  });
  const minha = familias.filter((f) => f.id === usuario.familiaId);
  const outras = familias.filter((f) => f.id !== usuario.familiaId);

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="mb-6 text-2xl font-semibold">Famílias</h1>
      <FamiliasClient familias={[...minha, ...outras]} usuarioAtualId={usuario.id} />
    </main>
  );
}
