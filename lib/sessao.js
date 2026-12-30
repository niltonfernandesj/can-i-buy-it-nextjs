import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { dbDaFamilia } from "@/lib/familia";

/**
 * Quem está usando o app e o banco já preso à família dele, ou `null` sem
 * sessão válida (Design §39.4).
 *
 * A família sai do banco, não do token: a sessão dura 7 dias, e a de antes do
 * M49 não a tem. `cache` evita repetir a consulta na mesma página.
 */
export const obterAcesso = cache(async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const usuario = await db.usuario.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      nome: true,
      email: true,
      ehAdmin: true,
      familiaId: true,
      senhaProvisoria: true,
      assistenteConcluidoEm: true,
      passosDispensadosEm: true,
      appInstaladoEm: true,
    },
  });
  if (!usuario) return null;

  return { usuario, db: dbDaFamilia(usuario.familiaId) };
});

/**
 * O mesmo, para páginas: sem acesso, vai para o login; com o primeiro acesso por
 * terminar, para o assistente (Design §43.2).
 */
export async function acessoDaPagina() {
  const acesso = await obterAcesso();
  if (!acesso) redirect("/login");
  const { senhaProvisoria, assistenteConcluidoEm } = acesso.usuario;
  if (senhaProvisoria || !assistenteConcluidoEm) redirect("/primeiro-acesso");
  return acesso;
}
