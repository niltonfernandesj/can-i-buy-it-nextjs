import {
  buscarEntradas,
  buscarSaidasDebito,
  buscarSaidasCredito,
  buscarInvestimentos,
} from "@/lib/consolidacao";
import { comporMes, debitoAindaEstimavel } from "@/lib/projecao";
import { acessoDaPagina } from "@/lib/sessao";
import { lancarReceitasPendentes } from "@/lib/lancar-receitas";
import { montarReceitasDoMes } from "@/lib/receita-padrao";
import { montarFaturas } from "@/lib/faturas-mes";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { VisaoMensalClient } from "./visao-mensal-client";

function mesAnoAtual() {
  const agora = new Date();
  return { mes: agora.getMonth() + 1, ano: agora.getFullYear() };
}

// Decimal do Prisma não é serializável para um Client Component.
function comValorNumerico(transacoes) {
  return transacoes.map((t) => ({ ...t, valor: Number(t.valor) }));
}

export default async function VisaoMensalPage({ searchParams }) {
  const { db, usuario } = await acessoDaPagina();
  const atual = mesAnoAtual();
  const mesParam = Number(searchParams?.mes);
  const anoParam = Number(searchParams?.ano);

  const mes = Number.isInteger(mesParam) && mesParam >= 1 && mesParam <= 12 ? mesParam : atual.mes;
  const ano = Number.isInteger(anoParam) && anoParam >= 2000 && anoParam <= 2100 ? anoParam : atual.ano;

  const mostrarPassos =
    !usuario.passosDispensadosEm && mes === atual.mes && ano === atual.ano;

  const hoje = new Date();
  await lancarReceitasPendentes(db, hoje); // antes das consultas (Design §38.3)

  const [
    entradas,
    saidasDebito,
    saidasCredito,
    investimentos,
    transacoesDoMes,
    valoresPadrao,
    consolidacoes,
    ultimosPagamentos,
    cartoes,
    contasCorrentes,
    categorias,
    primeiroGasto,
  ] = await Promise.all([
    buscarEntradas(db, mes, ano),
    buscarSaidasDebito(db, mes, ano),
    buscarSaidasCredito(db, mes, ano),
    buscarInvestimentos(db, mes, ano),
    db.transacao.findMany({
      where: { mesReferencia: mes, anoReferencia: ano },
      include: { conta: true, categoria: true },
    }),
    db.valorPadrao.findMany({ orderBy: { criadoEm: "asc" } }),
    db.consolidacaoValorPadrao.findMany({ where: { mesReferencia: mes, anoReferencia: ano } }),
    // Última conta usada em cada despesa padrão (Design §32.6): o mês de
    // referência mais recente em que ela foi paga. R$ 0,00 não teve conta.
    db.consolidacaoValorPadrao.findMany({
      where: { transacaoId: { not: null } },
      orderBy: [{ anoReferencia: "desc" }, { mesReferencia: "desc" }],
      distinct: ["valorPadraoId"],
      select: { valorPadraoId: true, transacao: { select: { contaId: true } } },
    }),
    db.conta.findMany({ where: { tipo: "CARTAO_CREDITO" } }),
    db.conta.findMany({ where: { tipo: "CONTA_CORRENTE" } }),
    // Ativas: alimentam o formulário de consolidação de despesa (Design §18.3).
    db.categoria.findMany({ where: { ativa: true }, orderBy: { criadoEm: "asc" } }),
    // Primeiros passos (Design §43.6). O resto sai das consultas acima.
    mostrarPassos &&
      db.transacao.findFirst({
        where: { tipo: "SAIDA", ehInvestimento: false },
        select: { id: true },
      }),
  ]);

  // comporMes (lib/projecao.js) é a fonte de verdade para real + estimado —
  // as buscas acima continuam servindo só o detalhamento dentro de cada
  // bloco (Design §13.3).
  const composicao = comporMes({
    mesReferencia: mes,
    anoReferencia: ano,
    transacoes: transacoesDoMes,
    valoresPadrao,
    consolidacoes,
    cartoes,
    hoje,
  });

  const totalInvestimentos = investimentos.reduce((soma, i) => soma + Number(i.valor), 0);

  // Só a Visão mensal precisa do detalhe por item (Design §38.5) — a Projeção
  // consome só composicao.entradas.total, que comporMes já resolve.
  const itensReceitaPadrao = montarReceitasDoMes({
    valoresPadrao,
    consolidacoes,
    transacoes: transacoesDoMes,
    mes,
    ano,
    hoje,
  });

  // Checklist de despesas padrão no débito (Requisitos 3.9, Design §13.6) —
  // mesmo espírito de itensReceitaPadrao, com o estado adicional de "resolvido
  // sem pagar" (registro sem transacaoId) e o valor/data vindos da transação
  // quando pago.
  const itensDespesaPadraoDebito = valoresPadrao
    .filter((v) => v.tipo === "SAIDA" && v.meio === "DEBITO")
    .map((item) => {
      const registro = consolidacoes.find((c) => c.valorPadraoId === item.id);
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

  const primeirosPassos = mostrarPassos
    ? {
        receita: valoresPadrao.some((v) => v.tipo === "ENTRADA"),
        cartao: cartoes.length > 0,
        gastos: valoresPadrao.some((v) => v.tipo === "SAIDA"),
        lancamento: Boolean(primeiroGasto),
      }
    : null;

  const mesEncerrado = !debitoAindaEstimavel(mes, ano, hoje);

  const faturas = montarFaturas({
    transacoes: comValorNumerico(saidasCredito),
    mes,
    ano,
    hoje,
  });

  return (
    <Conteiner>
      <VisaoMensalClient
        mes={mes}
        ano={ano}
        entradas={comValorNumerico(entradas)}
        saidasDebito={comValorNumerico(saidasDebito)}
        faturas={faturas}
        investimentos={comValorNumerico(investimentos)}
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
        primeirosPassos={primeirosPassos}
      />
    </Conteiner>
  );
}
