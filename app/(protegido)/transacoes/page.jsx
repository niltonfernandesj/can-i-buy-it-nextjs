import { acessoDaPagina } from "@/lib/sessao";
import { lancarReceitasPendentes } from "@/lib/lancar-receitas";
import { indiceDaData, indiceDoMes } from "@/lib/receita-padrao";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { TransacoesClient } from "./transacoes-client";

// O que apagar faz num lançamento vindo de receita padrão (Design §38.5):
// "naoRecebida", "previsao" ou null nos demais.
function aoApagarReceita(consolidacao, hoje) {
  if (consolidacao?.valorPadrao.tipo !== "ENTRADA") return null;
  const { mesReferencia, anoReferencia } = consolidacao;
  return indiceDoMes(mesReferencia, anoReferencia) > indiceDaData(hoje) ? "previsao" : "naoRecebida";
}

// Sem isto a página é gerada no build e o mês atual congela (Design §33.1).
export const dynamic = "force-dynamic";

export default async function TransacoesPage() {
  const { db } = await acessoDaPagina();
  const hoje = new Date();
  await lancarReceitasPendentes(db, hoje); // antes das consultas (Design §38.3)

  const [transacoesRaw, contas, categorias] = await Promise.all([
    db.transacao.findMany({
      include: {
        conta: true,
        contaInvestimento: true,
        categoria: true,
        consolidacao: {
          select: {
            mesReferencia: true,
            anoReferencia: true,
            valorPadrao: { select: { tipo: true } },
          },
        },
      },
    }),
    db.conta.findMany({ orderBy: { criadoEm: "asc" } }),
    // TODAS as categorias, inclusive inativas: esta tela exibe e filtra
    // histórico, e esconder uma inativa tornaria o passado inconsultável
    // (Design §18.3).
    db.categoria.findMany({ orderBy: { criadoEm: "asc" } }),
  ]);

  // Decimal do Prisma não é serializável para um Client Component.
  const transacoes = transacoesRaw.map(({ consolidacao, ...t }) => ({
    ...t,
    valor: Number(t.valor),
    aoApagar: aoApagarReceita(consolidacao, hoje),
  }));

  return (
    <Conteiner>
      <TituloTela soCelular>Transações</TituloTela>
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
