import { db } from "@/lib/db";
import { lancarReceitasPendentes } from "@/lib/lancar-receitas";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { TransacoesClient } from "./transacoes-client";

// Sem isto a página é gerada no build e o mês atual congela (Design §33.1).
export const dynamic = "force-dynamic";

export default async function TransacoesPage() {
  const hoje = new Date();
  await lancarReceitasPendentes(hoje); // antes das consultas (Design §38.3)

  const [transacoesRaw, contas, categorias] = await Promise.all([
    db.transacao.findMany({
      include: { conta: true, contaInvestimento: true, categoria: true },
    }),
    db.conta.findMany({ orderBy: { criadoEm: "asc" } }),
    // TODAS as categorias, inclusive inativas: esta tela exibe e filtra
    // histórico, e esconder uma inativa tornaria o passado inconsultável
    // (Design §18.3).
    db.categoria.findMany({ orderBy: { criadoEm: "asc" } }),
  ]);

  // Decimal do Prisma não é serializável para um Client Component.
  const transacoes = transacoesRaw.map((t) => ({
    ...t,
    valor: Number(t.valor),
  }));

  return (
    <Conteiner>
      <h1 className="sr-only max-md:hidden">Transações</h1>
      <TransacoesClient
        transacoes={transacoes}
        contas={contas}
        categorias={categorias}
        mesAtual={hoje.getMonth() + 1}
        anoAtual={hoje.getFullYear()}
      />
    </Conteiner>
  );
}
