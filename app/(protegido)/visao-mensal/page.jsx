import {
  buscarEntradas,
  buscarSaidasDebito,
  buscarSaidasCredito,
  buscarInvestimentos,
} from "@/lib/consolidacao";
import { comporMes, debitoAindaEstimavel } from "@/lib/projecao";
import { db } from "@/lib/db";
import { montarFaturas } from "@/lib/faturas-mes";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { VisaoMensalClient } from "./visao-mensal-client";

function mesAnoAtual() {
  const agora = new Date();
  return { mes: agora.getMonth() + 1, ano: agora.getFullYear() };
}

function somarInvestimentos(investimentos) {
  return investimentos.reduce((soma, i) => soma + Number(i.total), 0);
}

// Decimal do Prisma não é serializável para um Client Component.
function paraNumero(grupos) {
  return grupos.map((grupo) => ({
    ...grupo,
    transacoes: grupo.transacoes.map((t) => ({ ...t, valor: Number(t.valor) })),
  }));
}

export default async function VisaoMensalPage({ searchParams }) {
  const atual = mesAnoAtual();
  const mesParam = Number(searchParams?.mes);
  const anoParam = Number(searchParams?.ano);

  const mes = Number.isInteger(mesParam) && mesParam >= 1 && mesParam <= 12 ? mesParam : atual.mes;
  const ano = Number.isInteger(anoParam) && anoParam >= 2000 && anoParam <= 2100 ? anoParam : atual.ano;

  const [
    entradas,
    saidasDebito,
    saidasCredito,
    investimentos,
    transacoesDoMes,
    valoresPadrao,
    consolidacoesReceita,
    consolidacoesDespesa,
    ultimosPagamentos,
    cartoes,
    contasCorrentes,
    categorias,
  ] = await Promise.all([
    buscarEntradas(mes, ano),
    buscarSaidasDebito(mes, ano),
    buscarSaidasCredito(mes, ano),
    buscarInvestimentos(mes, ano),
    db.transacao.findMany({
      where: { mesReferencia: mes, anoReferencia: ano },
      include: { conta: true, categoria: true },
    }),
    db.valorPadrao.findMany({ orderBy: { criadoEm: "asc" } }),
    db.consolidacaoReceitaPadrao.findMany({ where: { mesReferencia: mes, anoReferencia: ano } }),
    db.consolidacaoDespesaPadrao.findMany({ where: { mesReferencia: mes, anoReferencia: ano } }),
    // Última conta usada em cada despesa padrão (Design §32.6): o mês de
    // referência mais recente em que ela foi paga. R$ 0,00 não teve conta.
    db.consolidacaoDespesaPadrao.findMany({
      where: { transacaoId: { not: null } },
      orderBy: [{ anoReferencia: "desc" }, { mesReferencia: "desc" }],
      distinct: ["valorPadraoId"],
      select: { valorPadraoId: true, transacao: { select: { contaId: true } } },
    }),
    db.conta.findMany({ where: { tipo: "CARTAO_CREDITO" } }),
    db.conta.findMany({ where: { tipo: "CONTA_CORRENTE" } }),
    // Ativas: alimentam o formulário de consolidação de despesa (Design §18.3).
    db.categoria.findMany({ where: { ativa: true }, orderBy: { criadoEm: "asc" } }),
  ]);

  // comporMes (lib/projecao.js) é a fonte de verdade para real + estimado —
  // as buscas acima continuam servindo só o detalhamento por dia dentro de
  // cada bloco (Design §13.3).
  const composicao = comporMes({
    mesReferencia: mes,
    anoReferencia: ano,
    transacoes: transacoesDoMes,
    valoresPadrao,
    consolidacoesReceita,
    consolidacoesDespesa,
    cartoes,
    hoje: new Date(),
  });

  const totalInvestimentos = somarInvestimentos(investimentos);

  // Só a Visão mensal precisa do detalhe por item (Design §13.5) — a
  // Projeção consome só composicao.entradas.total, que comporMes já resolve.
  const itensReceitaPadrao = valoresPadrao
    .filter((v) => v.tipo === "ENTRADA")
    .map((item) => {
      const consolidacao = consolidacoesReceita.find((c) => c.valorPadraoId === item.id);
      return {
        id: item.id,
        descricao: item.descricao,
        valorPadrao: Number(item.valor),
        valor: Number(consolidacao ? consolidacao.valor : item.valor),
        consolidado: Boolean(consolidacao),
      };
    });

  // Checklist de despesas padrão no débito (Requisitos 3.9, Design §13.6) —
  // mesmo espírito de itensReceitaPadrao, com o estado adicional de "resolvido
  // sem pagar" (registro sem transacaoId) e o valor/data vindos da transação
  // quando pago.
  const itensDespesaPadraoDebito = valoresPadrao
    .filter((v) => v.tipo === "SAIDA" && v.meio === "DEBITO")
    .map((item) => {
      const registro = consolidacoesDespesa.find((c) => c.valorPadraoId === item.id);
      const transacao = registro?.transacaoId
        ? transacoesDoMes.find((t) => t.id === registro.transacaoId)
        : null;

      return {
        id: item.id,
        descricao: item.descricao,
        categoriaId: item.categoriaId,
        valorPadrao: Number(item.valor),
        consolidado: Boolean(registro),
        resolvidoSemPagar: Boolean(registro) && !registro.transacaoId,
        valor: transacao ? Number(transacao.valor) : null,
        data: transacao ? transacao.dataCompra : null,
        contaId: transacao ? transacao.contaId : null,
        ultimaContaId:
          ultimosPagamentos.find((p) => p.valorPadraoId === item.id)?.transacao?.contaId ?? null,
      };
    });

  const mesEncerrado = !debitoAindaEstimavel(mes, ano, new Date());

  const faturas = montarFaturas({
    transacoes: saidasCredito.map((t) => ({ ...t, valor: Number(t.valor) })),
    mes,
    ano,
    hoje: new Date(),
  });

  return (
    <Conteiner>
      <VisaoMensalClient
        mes={mes}
        ano={ano}
        entradas={paraNumero(entradas)}
        saidasDebito={saidasDebito.map((t) => ({ ...t, valor: Number(t.valor) }))}
        faturas={faturas}
        investimentos={investimentos.map((i) => ({ ...i, total: Number(i.total) }))}
        itensReceitaPadrao={itensReceitaPadrao}
        itensDespesaPadraoDebito={itensDespesaPadraoDebito}
        mesEncerrado={mesEncerrado}
        contasCorrentes={contasCorrentes}
        categorias={categorias}
        composicaoEntradas={composicao.entradas}
        composicaoDebito={composicao.debito}
        composicaoCredito={composicao.credito}
        totalInvestimentos={totalInvestimentos}
        disponivel={composicao.disponivel}
      />
    </Conteiner>
  );
}
