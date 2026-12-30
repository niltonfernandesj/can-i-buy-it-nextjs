import { cookies } from "next/headers";
import { COOKIE_RECOLHIDO } from "@/lib/primeiro-acesso";

/**
 * O que os Primeiros passos mostram a esta pessoa, ou `null` se ela não os vê
 * (Design §43.6). Recebe o retorno de `acessoDaPagina`.
 */
export async function carregarPassos({ db, usuario }) {
  if (usuario.passosDispensadosEm) return null;

  const [receita, gastos, lancamento] = await Promise.all([
    db.valorPadrao.findFirst({ where: { tipo: "ENTRADA" }, select: { id: true } }),
    db.valorPadrao.findFirst({ where: { tipo: "SAIDA" }, select: { id: true } }),
    db.transacao.findFirst({
      where: { tipo: "SAIDA", ehInvestimento: false },
      select: { id: true },
    }),
  ]);

  return {
    feitos: {
      receita: Boolean(receita),
      gastos: Boolean(gastos),
      lancamento: Boolean(lancamento),
    },
    instalado: Boolean(usuario.appInstaladoEm),
    recolhido: cookies().has(COOKIE_RECOLHIDO),
  };
}
