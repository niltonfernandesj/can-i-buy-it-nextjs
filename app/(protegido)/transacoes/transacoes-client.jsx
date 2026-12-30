"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { filtrarTransacoes, montarBusca, montarMes } from "@/lib/lista-transacoes";
import { MESES } from "@/lib/datas";
import { classeAnimacaoSwipe, useSwipeMes } from "@/components/deslize-mes";
import { SeletorPeriodo, useNavegacaoPeriodo } from "@/components/visao-mensal/seletor-periodo";
import { CLASSE_CARD_TOPO, Filtros } from "./filtros";
import { ListaTransacoes } from "./lista";
import { DetalheTransacaoDialog } from "./detalhe-transacao";

const SEM_FILTRO = { contaId: null, categoriaId: null };

export function TransacoesClient({ transacoes, contas, categorias, mesAtual, anoAtual }) {
  const router = useRouter();
  const [periodo, setPeriodo] = useState({ mes: mesAtual, ano: anoAtual });
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState(SEM_FILTRO);
  const [verProximos, setVerProximos] = useState(false);
  // Separado de `detalheAberto` para o conteúdo não sumir antes de a janela
  // terminar de fechar.
  const [transacaoSelecionada, setTransacaoSelecionada] = useState(null);
  const [detalheAberto, setDetalheAberto] = useState(false);
  const abridorRef = useRef(null);

  // A chave muda só no arrasto, para repetir o deslize; pelas setas a lista
  // troca sem animação, como na Visão mensal.
  const [deslize, setDeslize] = useState({ chave: 0, direcao: null });
  const direcaoRef = useRef(null);

  const { mes, ano } = periodo;
  const buscando = busca.trim() !== "";
  const filtrando = Boolean(filtros.contaId || filtros.categoriaId);

  // "Próximos meses" recolhe a cada busca nova.
  function mudarBusca(novaBusca) {
    setBusca(novaBusca);
    setVerProximos(false);
  }

  function irPara(novoMes, novoAno) {
    const direcao = direcaoRef.current;
    direcaoRef.current = null;
    setDeslize({ chave: deslize.chave + (direcao ? 1 : 0), direcao });
    setPeriodo({ mes: novoMes, ano: novoAno });
    window.scrollTo(0, 0);
  }

  const { mesAnterior, mesSeguinte } = useNavegacaoPeriodo(mes, ano, irPara);

  // Durante a busca não há mês exibido para trocar.
  function arrastar(direcao, trocarMes) {
    if (buscando) return;
    direcaoRef.current = direcao;
    trocarMes();
  }
  const { onTouchStart, onTouchEnd } = useSwipeMes(
    () => arrastar("anterior", mesAnterior),
    () => arrastar("proxima", mesSeguinte),
  );

  const passam = filtrarTransacoes(transacoes, { busca, ...filtros });

  let encontradas = passam;
  let grupos;
  let proximos = [];
  if (buscando) {
    const resultado = montarBusca(passam, mesAtual, anoAtual);
    const paraGrupo = (g) => ({
      chave: `${g.ano}-${g.mes}`,
      titulo: `${MESES[g.mes - 1]} ${g.ano}`,
      transacoes: g.transacoes,
    });
    grupos = resultado.ateHoje.map(paraGrupo);
    proximos = resultado.proximos.map(paraGrupo);
    // Só futuros: recolher deixaria a busca com cara de vazia.
    if (grupos.length === 0) {
      grupos = proximos;
      proximos = [];
    }
  } else {
    const { lancamentos, parcelasAnteriores } = montarMes(passam, mes, ano);
    encontradas = [...lancamentos, ...parcelasAnteriores];
    grupos = [
      { chave: "mes", titulo: null, transacoes: lancamentos },
      {
        chave: "parcelas",
        titulo: "Parcelas de compras anteriores",
        transacoes: parcelasAnteriores,
      },
    ].filter((g) => g.transacoes.length > 0);
  }

  const nomeMes = `${MESES[mes - 1]} ${ano}`;
  let mensagemVazia = `Nenhum lançamento em ${nomeMes}.`;
  if (buscando) mensagemVazia = `Nada encontrado para “${busca.trim()}”.`;
  else if (filtrando) mensagemVazia = `Nenhum lançamento com esses filtros em ${nomeMes}.`;

  function abrirDetalhe(transacao, linha) {
    abridorRef.current = linha;
    setTransacaoSelecionada(transacao);
    setDetalheAberto(true);
  }

  function aposMudanca() {
    setDetalheAberto(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-col gap-3 md:gap-5">
        <section aria-label="Busca, filtros e mês" className={CLASSE_CARD_TOPO}>
          <Filtros
            busca={busca}
            onBusca={mudarBusca}
            filtros={filtros}
            onFiltros={setFiltros}
            onLimpar={() => setFiltros(SEM_FILTRO)}
            contas={contas}
            categorias={categorias}
            quantidade={encontradas.length}
          />
          {buscando ? (
            <>
              <h2 className="flex h-11 items-center justify-center text-[17px] font-semibold leading-[1.4] md:hidden">
                Todos os meses
              </h2>
              <p className="hidden h-[52px] items-center justify-center rounded-2xl bg-background text-[15px] font-semibold leading-[1.4] md:flex">
                Todos os meses
              </p>
            </>
          ) : (
            <SeletorPeriodo mes={mes} ano={ano} onIrPara={irPara} />
          )}
        </section>

        {/* A altura mínima dá onde arrastar quando o mês tem poucos lançamentos. */}
        <div
          className="min-h-[60vh] md:min-h-0"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div key={deslize.chave} className={classeAnimacaoSwipe(deslize.direcao)}>
            <ListaTransacoes
              grupos={grupos}
              proximos={proximos}
              verProximos={verProximos}
              onVerProximos={setVerProximos}
              encontradas={encontradas}
              mostrarSoma={buscando || filtrando}
              mensagemVazia={mensagemVazia}
              onAbrir={abrirDetalhe}
            />
          </div>
        </div>
      </div>

      {/* Fora da área do arrasto: os eventos de toque do React atravessam o
          portal da janela. */}
      <DetalheTransacaoDialog
        transacao={transacaoSelecionada}
        contas={contas}
        categorias={categorias}
        open={detalheAberto}
        onOpenChange={setDetalheAberto}
        onFechar={aposMudanca}
        abridorRef={abridorRef}
      />
    </>
  );
}
