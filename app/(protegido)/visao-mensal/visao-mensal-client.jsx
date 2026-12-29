"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownCircle,
  PiggyBank,
  ChevronDown,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { valorComSinal } from "@/lib/estorno";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  SeletorPeriodo,
  useNavegacaoPeriodo,
} from "@/components/visao-mensal/seletor-periodo";
import { BlocoPrincipal } from "@/components/visao-mensal/bloco-principal";
import { SaidasDebito } from "@/components/visao-mensal/saidas-debito";
import { Faturas } from "@/components/visao-mensal/faturas";
import { DetalheDiario } from "@/components/visao-mensal/detalhe-diario";
import { CampoValor } from "@/components/campo-valor";
import {
  consolidarReceitaPadrao,
  removerConsolidacaoReceitaPadrao,
} from "@/lib/actions/valores-padrao";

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

function somarGrupo(grupo) {
  return grupo.transacoes.reduce((soma, t) => soma + valorComSinal(t), 0);
}

// Agregado negativo sai em verde, em qualquer nível (spec-01 §3.1, Design
// §8.3.17). O verde aqui não significa "receita", significa "a favor do
// usuário" — por isso a condição é só o sinal, sem o componente precisar
// saber por que ficou negativo.
function classeValor(valor) {
  return valor < 0 ? "text-entrada" : undefined;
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
        <span className={cn("text-sm font-semibold", classeValor(total))}>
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

// Linha de um item de receita padrão (Design §13.5, revisado — antes uma
// linha única agregada, agora por item, cada um consolidável pra este mês
// via o lápis). Sem borda própria — o divider que separa do bloco de
// lançamentos reais é só um, no container da lista (ListaReceitaPadrao).
function LinhaItemReceitaPadrao({
  item,
  mes,
  ano,
  editando,
  onEditar,
  onFechar,
  router,
}) {
  // Começa vazio, não pré-preenchido com o valor atual: CampoValor acumula
  // dígitos por cima do que já está lá (estilo calculadora) — pré-preencher
  // obrigaria apagar o valor inteiro antes de digitar o novo, o oposto de
  // uma edição rápida e discreta.
  const [valorCentavos, setValorCentavos] = useState(0);
  const [carregando, setCarregando] = useState(false);

  async function salvar() {
    setCarregando(true);
    await consolidarReceitaPadrao({
      valorPadraoId: item.id,
      mesReferencia: mes,
      anoReferencia: ano,
      valor: valorCentavos / 100,
    });
    setCarregando(false);
    onFechar();
    router.refresh();
  }

  async function usarPadrao() {
    setCarregando(true);
    await removerConsolidacaoReceitaPadrao({
      valorPadraoId: item.id,
      mesReferencia: mes,
      anoReferencia: ano,
    });
    setCarregando(false);
    onFechar();
    router.refresh();
  }

  if (editando) {
    return (
      <div className="flex flex-col gap-1 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">{item.descricao}</span>
          <span className="flex items-center gap-1">
            <CampoValor
              id={`consolidacao-${item.id}`}
              ariaLabel={`Valor de ${item.descricao} para este mês`}
              valorCentavos={valorCentavos}
              onChange={setValorCentavos}
              className="w-28"
            />
            <button
              type="button"
              onClick={salvar}
              disabled={carregando || valorCentavos === 0}
              aria-label="Salvar"
              className="rounded p-1 text-entrada hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onFechar}
              disabled={carregando}
              aria-label="Cancelar"
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
        {item.consolidado && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={usarPadrao}
              disabled={carregando}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              usar padrão ({formatarReais(item.valorPadrao)})
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{item.descricao}</span>
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onEditar}
          aria-label={`Consolidar ${item.descricao} para este mês`}
          title="Consolidar para este mês"
          className="rounded p-0.5 text-muted-foreground hover:text-foreground"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <span className="font-medium">{formatarReais(item.valor)}</span>
      </span>
    </div>
  );
}

// Lista de itens de receita padrão (Requisitos 3.8, Design §13.5) — sempre
// por item, mesmo com um só cadastrado. Um único divider (borda inferior no
// container) separa o bloco inteiro dos lançamentos reais abaixo; não há
// divider entre os itens em si.
function ListaReceitaPadrao({ itens, mes, ano }) {
  const router = useRouter();
  const [editandoId, setEditandoId] = useState(null);

  if (itens.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 border-b pb-2">
      {itens.map((item) => (
        <LinhaItemReceitaPadrao
          key={item.id}
          item={item}
          mes={mes}
          ano={ano}
          editando={editandoId === item.id}
          onEditar={() => setEditandoId(item.id)}
          onFechar={() => setEditandoId(null)}
          router={router}
        />
      ))}
    </div>
  );
}

function BlocoPorDia({
  titulo,
  Icone,
  cor,
  total,
  grupos,
  renderTag,
  mensagemVazia,
  itensReceitaPadrao,
  mes,
  ano,
}) {
  const [expandido, setExpandido] = useState(false);

  return (
    <Card className="flex flex-col gap-4 p-6">
      <CabecalhoBloco
        Icone={Icone}
        cor={cor}
        titulo={titulo}
        total={total}
        expandido={expandido}
        onToggle={() => setExpandido((valor) => !valor)}
      />
      {expandido && (
        <>
          <ListaReceitaPadrao itens={itensReceitaPadrao} mes={mes} ano={ano} />
          {grupos.length === 0 ? (
            <p className="text-sm text-muted-foreground">{mensagemVazia}</p>
          ) : (
            grupos.map((grupo) => (
              <DetalheDiario
                key={grupo.dia}
                dia={grupo.dia}
                transacoes={grupo.transacoes}
                total={somarGrupo(grupo)}
                renderTag={renderTag}
              />
            ))
          )}
        </>
      )}
    </Card>
  );
}

function TagResgate() {
  return (
    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
      Resgate de investimento
    </span>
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
        <BlocoPorDia
          titulo="Entradas"
          Icone={ArrowDownCircle}
          cor="text-entrada"
          total={composicaoEntradas.total}
          grupos={entradas}
          renderTag={(t) => (t.ehInvestimento ? <TagResgate /> : null)}
          mensagemVazia="Nenhuma entrada adicional neste mês."
          itensReceitaPadrao={itensReceitaPadrao}
          mes={mes}
          ano={ano}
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
