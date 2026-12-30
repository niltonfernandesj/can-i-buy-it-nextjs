import { acessoDaPagina } from "@/lib/sessao";
import { saldoEmConta, saldoInvestido, apenasVivas, baseAtual, dataBase } from "@/lib/investimentos";
import {
  SERIE_DO_INDEXADOR,
  SERIE_MENSAL_DO_INDEXADOR,
  mesesSemIndice,
  taxasAplicaveis,
  valorCorrigido,
} from "@/lib/rendimento";
import { tributos } from "@/lib/tributos";
import { sincronizarIndice, sincronizarProjecao, sincronizarSerie } from "@/lib/series";
import { hojeISO, paraDiaISO } from "@/lib/datas";
import { carregarPassos } from "@/components/primeiros-passos/carregar";
import { PrimeirosPassos } from "@/components/primeiros-passos/primeiros-passos";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { Patrimonio } from "./patrimonio";
import { ContasDeInvestimento } from "./contas";
import { Carteira } from "./carteira";

// Sem isto a página é gerada no build e congela: rendimento, posição vencida e
// aportes alterados em Transações só apareceriam na próxima gravação daqui.
export const dynamic = "force-dynamic";

// Aportes e resgates crescem com o histórico de transações, então são somados
// no Postgres — uma linha por conta, não o histórico trazido pro JS (Design
// §20.2). Os ativos vêm inteiros porque a listagem precisa deles de qualquer
// forma, e o saldo em conta depende de cada evento de liquidação.
/**
 * Índices publicados mais a projeção, com **o publicado ganhando sempre**.
 *
 * A projeção só preenche mês ausente. Assim, no dia em que o Banco Central
 * publica agosto, a projeção deixa de ser usada sem que nada precise apagá-la
 * — e uma linha velha na tabela nunca sobrepõe um fato (Design §31.5).
 */
function comProjecao(indices, projecao) {
  if (!projecao) return indices;
  const meses = new Set(indices.map((i) => i.mes.slice(0, 7)));
  return meses.has(projecao.mes.slice(0, 7)) ? indices : [...indices, projecao];
}

/**
 * Valor corrigido de cada posição viva, por id (Requisitos §3.16).
 *
 * Sincroniza só as séries que as posições de fato usam, e uma vez cada — a
 * busca é por série, não por ativo: dez CDBs em %CDI leem a mesma série 12.
 *
 * A janela vai da aquisição mais antiga até hoje. Posições sem série
 * (pré-fixado, IPCA+) ficam de fora do mapa e seguem valendo a base.
 */
async function corrigirPosicoes(vivas) {
  const seriesNecessarias = [
    ...new Set(vivas.map((a) => SERIE_DO_INDEXADOR[a.indexador]).filter(Boolean)),
  ];
  if (seriesNecessarias.length === 0) return new Map();

  const desdeQuando = vivas
    .map((a) => paraDiaISO(a.dataAquisicao))
    .reduce((menor, dia) => (dia < menor ? dia : menor));

  // Só o IPCA+ precisa de índice mensal, e só quando existe posição dele.
  const mensaisNecessarios = [
    ...new Set(vivas.map((a) => SERIE_MENSAL_DO_INDEXADOR[a.indexador]).filter(Boolean)),
  ];

  // A janela do índice recua a maior defasagem da carteira: com M-2, o cálculo
  // precisa de meses anteriores ao mês da compra, e sem esse recuo eles
  // faltariam em silêncio (Design §30.2).
  const maiorDefasagem = Math.max(0, ...vivas.map((a) => a.defasagemMeses ?? 2));
  const [ano, mes] = desdeQuando.split("-").map(Number);
  const desdeQuandoIndice = new Date(Date.UTC(ano, mes - 1 - maiorDefasagem, 1))
    .toISOString()
    .slice(0, 10);

  const [taxasPorSerie, indicesPorSerie, projecaoPorSerie] = await Promise.all([
    Promise.all(
      seriesNecessarias.map(async (serie) => [
        serie,
        await sincronizarSerie(serie, desdeQuando, hojeISO()),
      ]),
    ).then((pares) => new Map(pares)),
    Promise.all(
      mensaisNecessarios.map(async (serie) => [
        serie,
        await sincronizarIndice(serie, desdeQuandoIndice, hojeISO()),
      ]),
    ).then((pares) => new Map(pares)),
    // Só se houver posição de inflação: carteira sem IPCA+ não fala com a
    // ANBIMA. Nunca lança e nunca bloqueia — no pior caso devolve null e o
    // mês corrente segue ausente (Requisitos §3.24.6).
    Promise.all(
      mensaisNecessarios.map(async (serie) => [serie, await sincronizarProjecao(serie)]),
    ).then((pares) => new Map(pares)),
  ]);

  return new Map(
    vivas
      .map((ativo) => {
        const serie = SERIE_DO_INDEXADOR[ativo.indexador];
        if (!serie) return null;

        const base = baseAtual(ativo);
        const dataAquisicao = paraDiaISO(ativo.dataAquisicao);
        const vencimento = paraDiaISO(ativo.vencimento);
        const taxas = taxasPorSerie.get(serie);

        // O rendimento ancora no ÚLTIMO EVENTO, não na compra: depois de um
        // resgate parcial, a base nova só existe a partir dali (Design §28.1).
        const desdeQuando = paraDiaISO(dataBase(ativo));

        const serieMensal = SERIE_MENSAL_DO_INDEXADOR[ativo.indexador];
        const indices = comProjecao(
          indicesPorSerie.get(serieMensal) ?? [],
          projecaoPorSerie.get(serieMensal),
        );

        const valor = valorCorrigido(
          {
            base,
            indexador: ativo.indexador,
            taxa: Number(ativo.taxa),
            dataAquisicao: desdeQuando,
            vencimento,
            defasagemMeses: ativo.defasagemMeses ?? 2,
          },
          taxas,
          indices,
        );

        // O corte do imposto é o último dia que de fato rendeu — não hoje. Com
        // a série atrasando um dia, contar até hoje tributaria rendimento que
        // ainda não existe (Design §25.2).
        const incidentes = taxasAplicaveis(taxas, { dataAquisicao: desdeQuando, vencimento });
        const corte = incidentes.at(-1)?.dia ?? desdeQuando;

        // O imposto ancora na AQUISIÇÃO, não no evento: o dinheiro que sobrou
        // está aplicado desde a compra, e é esse prazo que a tabela regressiva
        // mede. Usar `desdeQuando` aqui derrubaria a alíquota indevidamente
        // depois de um resgate recente (Design §28.2).
        const { liquido } = tributos({
          produto: ativo.produto,
          base,
          corrigido: valor,
          dataAquisicao,
          corte,
        });

        // Quais janelas ficaram sem índice nenhum — nem publicado, nem
        // projetado? A tela marca com o ícone de atenção e NOMEIA os meses,
        // que é o que faz o aviso ter endereço (Requisitos §3.24.7).
        const semIndice = mesesSemIndice(
          { indexador: ativo.indexador, dataAquisicao: desdeQuando, vencimento,
            defasagemMeses: ativo.defasagemMeses ?? 2 },
          taxas,
          indices,
        );

        return [ativo.id, { valor, liquido, semIndice }];
      })
      .filter(Boolean),
  );
}

async function carregar(db) {
  const [contas, contasCorrentes, ativos, aportes, resgates, movimentos] = await Promise.all([
    db.conta.findMany({ where: { tipo: "CONTA_INVESTIMENTO" }, orderBy: { nome: "asc" } }),
    // Aportar e resgatar precisam da origem/destino — a única informação de
    // fora do mundo de investimento que esta tela carrega (Design §21.3).
    db.conta.findMany({ where: { tipo: "CONTA_CORRENTE" }, orderBy: { nome: "asc" } }),
    db.ativo.findMany({ include: { conta: true, liquidacoes: true } }),
    db.transacao.groupBy({
      by: ["contaInvestimentoId"],
      where: { ehInvestimento: true, tipo: "SAIDA" },
      _sum: { valor: true },
    }),
    db.transacao.groupBy({
      by: ["contaInvestimentoId"],
      where: { ehInvestimento: true, tipo: "ENTRADA" },
      _sum: { valor: true },
    }),
    db.movimentoInvestimento.groupBy({ by: ["contaId", "natureza"], _sum: { valor: true } }),
  ]);

  const somaPorConta = (grupos, campo) =>
    Object.fromEntries(grupos.map((g) => [g[campo], Number(g._sum.valor ?? 0)]));

  const aportePorConta = somaPorConta(aportes, "contaInvestimentoId");
  const resgatePorConta = somaPorConta(resgates, "contaInvestimentoId");
  const creditoPorConta = somaPorConta(
    movimentos.filter((m) => m.natureza === "CREDITO"),
    "contaId",
  );
  const debitoPorConta = somaPorConta(
    movimentos.filter((m) => m.natureza === "DEBITO"),
    "contaId",
  );

  const correcao = await corrigirPosicoes(apenasVivas(ativos));

  // Decimal do Prisma não é serializável cruzando Server → Client Component,
  // e `base` já vem calculada pra o cliente não repetir a regra.
  const ativosParaCliente = apenasVivas(ativos).map((ativo) => ({
    id: ativo.id,
    contaId: ativo.contaId,
    conta: { id: ativo.conta.id, nome: ativo.conta.nome },
    mercado: ativo.mercado,
    estrategia: ativo.estrategia,
    produto: ativo.produto,
    emissor: ativo.emissor,
    indexador: ativo.indexador,
    taxa: Number(ativo.taxa),
    dataAquisicao: ativo.dataAquisicao,
    vencimento: ativo.vencimento,
    valorAquisicao: Number(ativo.valorAquisicao),
    base: baseAtual(ativo),
    // Ausentes no IPCA+, que ainda não rende (M36) — a tela cai na base.
    valor: correcao.get(ativo.id)?.valor,
    liquido: correcao.get(ativo.id)?.liquido,
    semIndice: correcao.get(ativo.id)?.semIndice ?? [],
  }));

  const porConta = contas.map((conta) => {
    const ativosDaConta = ativos
      .filter((a) => a.contaId === conta.id)
      // Só o bruto entra nos totais: patrimônio e percentuais seguem no bruto
      // (Requisitos §3.18.4).
      .map((a) => ({ ...a, valor: correcao.get(a.id)?.valor }));
    return {
      id: conta.id,
      nome: conta.nome,
      emConta: saldoEmConta({
        aportes: aportePorConta[conta.id] ?? 0,
        resgates: resgatePorConta[conta.id] ?? 0,
        creditos: creditoPorConta[conta.id] ?? 0,
        debitos: debitoPorConta[conta.id] ?? 0,
        ativos: ativosDaConta,
      }),
      investido: saldoInvestido(ativosDaConta),
    };
  });

  return { contas: porConta, contasCorrentes, ativos: ativosParaCliente };
}

export default async function InvestimentosPage() {
  const acesso = await acessoDaPagina();
  const [{ contas, contasCorrentes, ativos }, passos] = await Promise.all([
    carregar(acesso.db),
    carregarPassos(acesso),
  ]);

  const investido = contas.reduce((soma, c) => soma + c.investido, 0);
  const emConta = contas.reduce((soma, c) => soma + c.emConta, 0);

  return (
    <Conteiner>
      <TituloTela soCelular>Investimentos</TituloTela>
      <div className="flex flex-col gap-5 max-md:pt-3.5">
        {passos && <PrimeirosPassos {...passos} />}
        {contas.length > 0 && <Patrimonio investido={investido} parado={emConta} />}
        <ContasDeInvestimento contas={contas} contasCorrentes={contasCorrentes} />
        {contas.length > 0 && (
          <Carteira ativos={ativos} investido={investido} patrimonio={investido + emConta} />
        )}
      </div>
    </Conteiner>
  );
}
