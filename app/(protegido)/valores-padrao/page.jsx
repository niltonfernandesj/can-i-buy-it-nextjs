import { acessoDaPagina } from "@/lib/sessao";
import { resumirRegistros } from "@/lib/receita-padrao";
import { ValoresPadraoClient } from "./valores-padrao-client";
import { TituloTela } from "@/components/titulo-tela";

// O lançamento do mês nasce em outra tela, sem revalidatePath: gerada no build,
// esta página não saberia dele (Design §38.6).
export const dynamic = "force-dynamic";

export default async function ValoresPadraoPage() {
  const { db } = await acessoDaPagina();
  const hoje = new Date();
  const [valoresPadrao, categorias, contasCorrentes, registros] = await Promise.all([
    db.valorPadrao.findMany({ orderBy: { criadoEm: "asc" }, include: { categoria: true, conta: true } }),
    // Ativas pro formulário; a categoria já gravada num item, ainda que
    // inativa, é reinserida no client (Design §18.3).
    db.categoria.findMany({ where: { ativa: true }, orderBy: { criadoEm: "asc" } }),
    db.conta.findMany({ where: { tipo: "CONTA_CORRENTE" }, orderBy: { criadoEm: "asc" } }),
    db.consolidacaoValorPadrao.findMany({
      where: { valorPadrao: { tipo: "ENTRADA" } },
      include: { transacao: { select: { valor: true } } },
    }),
  ]);

  return (
    <main className="mx-auto max-w-3xl p-8 max-md:pb-0 max-md:pt-2">
      <TituloTela>Valores padrão</TituloTela>
      <ValoresPadraoClient
        // Decimal do Prisma não é serializável para um Client Component.
        valoresPadrao={valoresPadrao.map((v) => ({
          ...v,
          valor: Number(v.valor),
          lancamentos: resumirRegistros(
            registros.filter((r) => r.valorPadraoId === v.id),
            hoje
          ),
        }))}
        categorias={categorias}
        contasCorrentes={contasCorrentes}
        mesAtual={hoje.getMonth() + 1}
        anoAtual={hoje.getFullYear()}
      />
    </main>
  );
}
