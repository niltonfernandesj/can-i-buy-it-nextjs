"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, PiggyBank } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  SeletorPeriodo,
  useNavegacaoPeriodo,
} from "@/components/visao-mensal/seletor-periodo";
import { BlocoPrincipal } from "@/components/visao-mensal/bloco-principal";
import { SaidasDebito } from "@/components/visao-mensal/saidas-debito";
import { Faturas } from "@/components/visao-mensal/faturas";
import { Entradas } from "@/components/visao-mensal/entradas";

const LIMIAR_SWIPE_PX = 50;
const BREAKPOINT_MD_PX = 768;

function useSwipeMes(mesAnterior, mesSeguinte) {
  const toqueInicial = useRef(null);

  function onTouchStart(e) {
    const t = e.touches[0];
    toqueInicial.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e) {
    if (!toqueInicial.current || window.innerWidth >= BREAKPOINT_MD_PX) {
      toqueInicial.current = null;
      return;
    }
    const t = e.changedTouches[0];
    const deltaX = t.clientX - toqueInicial.current.x;
    const deltaY = t.clientY - toqueInicial.current.y;
    toqueInicial.current = null;

    if (
      Math.abs(deltaX) <= Math.abs(deltaY) ||
      Math.abs(deltaX) < LIMIAR_SWIPE_PX
    )
      return;

    if (deltaX < 0) mesSeguinte();
    else mesAnterior();
  }

  return { onTouchStart, onTouchEnd };
}

function classeAnimacaoSwipe(direcao) {
  if (direcao === "proxima")
    return "animate-in fade-in slide-in-from-right-8 duration-200";
  if (direcao === "anterior")
    return "animate-in fade-in slide-in-from-left-8 duration-200";
  return "";
}

function CabecalhoBloco({ Icone, cor, titulo, total, expandido, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expandido}
      className="flex w-full items-center justify-between text-left"
    >
      <div className="flex items-center gap-2">
        <Icone className={cn("h-4 w-4", cor)} />
        <h2 className="text-sm font-semibold uppercase tracking-wide">
          {titulo}
        </h2>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">
          {formatarReais(total)}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            expandido && "rotate-180",
          )}
        />
      </div>
    </button>
  );
}

function BlocoInvestimentos({ Icone, cor, total, investimentos }) {
  const [expandido, setExpandido] = useState(false);

  return (
    <Card className="flex flex-col gap-2 p-6">
      <CabecalhoBloco
        Icone={Icone}
        cor={cor}
        titulo="Investimentos"
        total={total}
        expandido={expandido}
        onToggle={() => setExpandido((valor) => !valor)}
      />
      {expandido &&
        (investimentos.length === 0 ? (
          <p className="text-sm text-muted-foreground mt-3">
            Nenhum investimento neste mês.
          </p>
        ) : (
          investimentos.map((investimento, index) => {
            let divClasses = "flex items-center justify-between text-sm";

            if (index === 0) {
              divClasses = divClasses + " mt-3";
            }

            return (
              <div
                key={investimento.contaInvestimentoId}
                className={divClasses}
              >
                <span>{investimento.contaInvestimentoNome}</span>
                <span>{formatarReais(investimento.total)}</span>
              </div>
            );
          })
        ))}
    </Card>
  );
}

export function VisaoMensalClient({
  mes,
  ano,
  entradas,
  saidasDebito,
  faturas,
  investimentos,
  itensReceitaPadrao,
  itensDespesaPadraoDebito,
  mesEncerrado,
  contasCorrentes,
  categorias,
  composicaoEntradas,
  composicaoDebito,
  composicaoCredito,
  totalInvestimentos,
  disponivel,
}) {
  const { mesAnterior, mesSeguinte } = useNavegacaoPeriodo(mes, ano);

  // VisaoMensalClient não desmonta entre navegações de mês (confirmado: a rota tem
  // loading.jsx, mas a troca de searchParams não remonta a árvore de componentes —
  // só atualiza as props). Por isso um ref comum sobrevive até o próximo render.
  const direcaoSwipeRef = useRef(null);

  useEffect(() => {
    direcaoSwipeRef.current = null;
  }, [mes, ano]);

  // A chave do bloco principal muda só quando o mês chega por arrasto; pelas
  // setas fica igual, e a barra anima em vez de ser recriada (Design §32.5).
  const [transicao, setTransicao] = useState({ mes, ano, chave: 0, direcao: null });
  if (transicao.mes !== mes || transicao.ano !== ano) {
    const direcao = direcaoSwipeRef.current;
    setTransicao({ mes, ano, chave: transicao.chave + (direcao ? 1 : 0), direcao });
  }
  const classeDeslize = classeAnimacaoSwipe(transicao.direcao);

  function mesAnteriorViaSwipe() {
    direcaoSwipeRef.current = "anterior";
    mesAnterior();
  }

  function mesSeguinteViaSwipe() {
    direcaoSwipeRef.current = "proxima";
    mesSeguinte();
  }

  const { onTouchStart, onTouchEnd } = useSwipeMes(
    mesAnteriorViaSwipe,
    mesSeguinteViaSwipe,
  );

  return (
    <div
      className="flex flex-col gap-5"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <BlocoPrincipal
        seletor={<SeletorPeriodo mes={mes} ano={ano} />}
        entradas={composicaoEntradas.total}
        composicaoDebito={composicaoDebito}
        composicaoCredito={composicaoCredito}
        totalInvestimentos={totalInvestimentos}
        disponivel={disponivel}
        chaveDeslize={transicao.chave}
        classeDeslize={classeDeslize}
      />

      {/* Daqui para baixo a chave por mês permanece: é ela que fecha um
          formulário aberto ao trocar de mês. */}
      <div key={`${mes}-${ano}`} className={cn("flex flex-col gap-5", classeDeslize)}>
        <SaidasDebito
          mes={mes}
          ano={ano}
          itens={itensDespesaPadraoDebito}
          outrasSaidas={saidasDebito}
          mesEncerrado={mesEncerrado}
          contasCorrentes={contasCorrentes}
          categorias={categorias}
        />
        <Faturas faturas={faturas} composicaoCredito={composicaoCredito} />
        <Entradas
          mes={mes}
          ano={ano}
          total={composicaoEntradas.total}
          receitas={itensReceitaPadrao}
          outrasEntradas={entradas}
        />
        <BlocoInvestimentos
          Icone={PiggyBank}
          cor="text-investimento"
          total={totalInvestimentos}
          investimentos={investimentos}
        />
      </div>
    </div>
  );
}
