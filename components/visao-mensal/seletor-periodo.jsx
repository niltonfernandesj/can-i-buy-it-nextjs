"use client";

import { forwardRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { MESES } from "@/lib/datas";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

// Sem `onIrPara`, o mês fica na URL da Visão mensal. Transações passa a sua
// função porque lá o mês é estado do cliente (Design §33.1).
export function useNavegacaoPeriodo(mes, ano, onIrPara) {
  const router = useRouter();

  function irPara(novoMes, novoAno) {
    if (onIrPara) return onIrPara(novoMes, novoAno);
    router.push(`/visao-mensal?mes=${novoMes}&ano=${novoAno}`);
  }

  function mesAnterior() {
    if (mes === 1) irPara(12, ano - 1);
    else irPara(mes - 1, ano);
  }

  function mesSeguinte() {
    if (mes === 12) irPara(1, ano + 1);
    else irPara(mes + 1, ano);
  }

  return { irPara, mesAnterior, mesSeguinte };
}

// Mês deslocado de n, atravessando a virada de ano nos dois sentidos.
function deslocarMes(mes, ano, n) {
  const indice = ano * 12 + (mes - 1) + n;
  return { mes: (indice % 12) + 1, ano: Math.floor(indice / 12) };
}

const BotaoIcone = forwardRef(function BotaoIcone({ Icone, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "grid h-11 w-11 flex-none place-items-center rounded-full hover:bg-muted active:bg-muted",
        CLASSE_FOCO,
        className,
      )}
      {...props}
    >
      <Icone aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
    </button>
  );
});

// Montada só enquanto o Popover ou o Sheet está aberto, então o ano sempre
// começa no do mês exibido, sem precisar ser reposto a cada abertura.
function GradeMeses({ mes, ano, onEscolher, classeSeta }) {
  const [anoGrade, setAnoGrade] = useState(ano);

  function irParaMesAtual() {
    const hoje = new Date();
    onEscolher(hoje.getMonth() + 1, hoje.getFullYear());
  }

  return (
    <div className="leading-[1.4]">
      <div className="flex items-center justify-between font-semibold">
        <BotaoIcone
          Icone={ChevronLeft}
          aria-label="Ano anterior"
          className={classeSeta}
          onClick={() => setAnoGrade(anoGrade - 1)}
        />
        <span aria-live="polite">{anoGrade}</span>
        <BotaoIcone
          Icone={ChevronRight}
          aria-label="Próximo ano"
          className={classeSeta}
          onClick={() => setAnoGrade(anoGrade + 1)}
        />
      </div>
      <div className="mt-1.5 grid grid-cols-3 gap-1">
        {MESES.map((nome, i) => {
          const exibido = i + 1 === mes && anoGrade === ano;
          return (
            <button
              key={nome}
              type="button"
              aria-label={`${nome} ${anoGrade}`}
              aria-pressed={exibido}
              onClick={() => onEscolher(i + 1, anoGrade)}
              className={cn(
                "h-11 rounded-xl text-center text-[14px]",
                CLASSE_FOCO,
                exibido ? "bg-primary text-primary-foreground" : cn("text-foreground", classeSeta),
              )}
            >
              {nome.slice(0, 3)}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={irParaMesAtual}
        className={cn(
          "mt-1.5 h-11 w-full rounded-xl text-center text-[14px] text-foco",
          CLASSE_FOCO,
          classeSeta,
        )}
      >
        Ir para o mês atual
      </button>
    </div>
  );
}

// Computador (Design §32.3): o mês exibido no centro e os vizinhos dos lados,
// ±1 entre 768 e 1000px, ±2 a partir de 1001px.
function FaixaMeses({ mes, ano, onIrPara }) {
  const { irPara, mesAnterior, mesSeguinte } = useNavegacaoPeriodo(mes, ano, onIrPara);
  const [aberto, setAberto] = useState(false);

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverAnchor asChild>
        <nav
          aria-label="Mês"
          className="hidden items-center gap-1 rounded-2xl bg-background p-1 md:flex"
        >
          <BotaoIcone Icone={ChevronLeft} aria-label="Mês anterior" onClick={mesAnterior} />
          <div className="flex min-w-0 flex-1 gap-1 text-[15px] leading-[1.4]">
            {/* A chave é a posição, não o mês: o botão clicado continua no
                lugar e com o foco, pronto para avançar de novo. */}
            {[-2, -1, 0, 1, 2].map((n) => {
              const alvo = deslocarMes(mes, ano, n);
              const nome = MESES[alvo.mes - 1];
              if (n === 0) {
                return (
                  <span
                    key={n}
                    aria-current="date"
                    className="flex min-h-11 min-w-0 flex-[1.3] items-center justify-center whitespace-nowrap rounded-xl bg-realce px-1.5 font-semibold text-foreground"
                  >
                    {nome} {alvo.ano}
                  </span>
                );
              }
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => irPara(alvo.mes, alvo.ano)}
                  className={cn(
                    "min-h-11 min-w-0 flex-1 whitespace-nowrap rounded-xl px-1.5 text-center font-medium text-texto-secundario hover:bg-muted hover:text-foreground",
                    CLASSE_FOCO,
                    Math.abs(n) === 2 && "hidden min-[1001px]:block",
                  )}
                >
                  {nome}
                </button>
              );
            })}
          </div>
          <BotaoIcone Icone={ChevronRight} aria-label="Próximo mês" onClick={mesSeguinte} />
          <span aria-hidden="true" className="h-6 w-px flex-none bg-border" />
          <PopoverTrigger asChild>
            <BotaoIcone Icone={Calendar} aria-label="Escolher outro mês" />
          </PopoverTrigger>
        </nav>
      </PopoverAnchor>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Escolher outro mês"
        className="w-72 max-w-[78vw] rounded-[18px] border-borda-campo bg-muted p-3 shadow-[0_18px_40px_rgba(0,0,0,.45)]"
      >
        <GradeMeses
          mes={mes}
          ano={ano}
          classeSeta="hover:bg-controle-hover"
          onEscolher={(novoMes, novoAno) => {
            setAberto(false);
            irPara(novoMes, novoAno);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

// Celular (Design §32.4): uma linha, e o nome do mês abre a grade. Com
// `ehTitulo`, é o <h1> da tela nesta largura e fica entre os botões fixos do
// topo (Design §40.2); no computador, o <h1> é "Disponível".
function LinhaMes({ mes, ano, onIrPara, ehTitulo }) {
  const { irPara, mesAnterior, mesSeguinte } = useNavegacaoPeriodo(mes, ano, onIrPara);
  const [aberto, setAberto] = useState(false);
  const Titulo = ehTitulo ? "h1" : "h2";

  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <div
        className={cn(
          "flex items-center justify-between md:hidden",
          // Largura fixa: as setas ficam longe dos botões do topo e não mudam
          // de lugar com o tamanho do nome do mês.
          ehTitulo ? "mx-auto mb-3.5 w-[min(228px,100%-72px)]" : "-mx-2.5",
        )}
      >
        <BotaoIcone Icone={ChevronLeft} aria-label="Mês anterior" onClick={mesAnterior} />
        <Titulo
          aria-live="polite"
          className="whitespace-nowrap text-[17px] font-semibold leading-[1.4] max-[359px]:text-[15px]"
        >
          <SheetTrigger className={cn("h-11 rounded-xl px-1 max-[359px]:px-0", CLASSE_FOCO)}>
            {MESES[mes - 1]} {ano}
          </SheetTrigger>
        </Titulo>
        <BotaoIcone Icone={ChevronRight} aria-label="Próximo mês" onClick={mesSeguinte} />
      </div>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle>Escolher outro mês</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <GradeMeses
            mes={mes}
            ano={ano}
            classeSeta="hover:bg-muted"
            onEscolher={(novoMes, novoAno) => {
              setAberto(false);
              irPara(novoMes, novoAno);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}

// As duas variantes convivem no DOM, uma oculta por `display`, que também a
// tira da árvore de acessibilidade.
export function SeletorPeriodo({ mes, ano, onIrPara, ehTitulo }) {
  return (
    <>
      <FaixaMeses mes={mes} ano={ano} onIrPara={onIrPara} />
      <LinhaMes mes={mes} ano={ano} onIrPara={onIrPara} ehTitulo={ehTitulo} />
    </>
  );
}
