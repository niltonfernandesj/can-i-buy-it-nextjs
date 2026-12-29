"use client";

import { useRef, useState } from "react";
import { ChartPie, PiggyBank } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { agruparPor, percentualNoPatrimonio } from "@/lib/investimentos";
import { ROTULO_ESTRATEGIA } from "@/lib/ativos";
import { Bloco, CLASSE_FOCO, MensagemBloco, Seta } from "@/components/visao-mensal/bloco";
import { cn } from "@/lib/utils";
import { DetalhePosicao } from "./detalhe-posicao";
import { CLASSE_COLUNAS, EtiquetaVencido, Posicao, estaVencido } from "./posicao";

const VISOES = [
  { chave: "estrategia", rotulo: "Por estratégia", grupos: ROTULO_ESTRATEGIA },
  { chave: "mercado", rotulo: "Por mercado", grupos: { RENDA_FIXA: "Renda fixa" } },
];

function EscolhaVisao({ visao, onMudar }) {
  return (
    <div
      role="group"
      aria-label="Agrupar carteira"
      className="mb-1.5 mt-3.5 flex gap-1 rounded-[14px] bg-background p-1 md:max-w-[368px]"
    >
      {VISOES.map((opcao) => {
        const escolhida = opcao === visao;
        return (
          <button
            key={opcao.chave}
            type="button"
            aria-pressed={escolhida}
            onClick={() => onMudar(opcao)}
            className={cn(
              "min-h-11 min-w-0 flex-1 whitespace-nowrap rounded-[10px] px-1.5 text-center text-[14px] font-medium",
              CLASSE_FOCO,
              escolhida
                ? "flex-[1.3] bg-realce font-semibold text-foreground"
                : "text-texto-secundario hover:bg-muted hover:text-foreground",
            )}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}

function ContaNoGrupo({ conta, hoje, onAbrir }) {
  return (
    <div className="grid gap-2 md:grid-cols-2 min-[1001px]:block min-[1001px]:rounded-[14px] min-[1001px]:bg-background min-[1001px]:px-4 min-[1001px]:py-2">
      <h3 className="flex items-center justify-between gap-3 pt-2 text-[14px] font-medium md:col-span-2 min-[1001px]:border-b min-[1001px]:pb-2">
        <span className="flex min-w-0 items-center gap-2">
          <PiggyBank
            aria-hidden="true"
            strokeWidth={1.8}
            className="h-4 w-4 flex-none text-investimento"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{conta.nome}</span>
        </span>
        <span className="whitespace-nowrap tabular-nums">{formatarReais(conta.total)}</span>
      </h3>
      {/* Cada linha é um botão com o próprio rótulo, então o cabeçalho é só
          visual. */}
      <div
        aria-hidden="true"
        className={cn(
          "hidden pb-1 pt-2.5 text-[13px] text-texto-secundario min-[1001px]:grid",
          CLASSE_COLUNAS,
        )}
      >
        <span>Emissor</span>
        <span>Taxa</span>
        <span>Vencimento</span>
        <span className="text-right">Bruto</span>
        <span className="text-right">Líquido</span>
      </div>
      {conta.ativos.map((ativo) => (
        <Posicao
          key={ativo.id}
          ativo={ativo}
          vencida={estaVencido(ativo, hoje)}
          onAbrir={(e) => onAbrir(ativo, e.currentTarget)}
        />
      ))}
    </div>
  );
}

function Grupo({ grupo, rotulo, patrimonio, hoje, onAbrir }) {
  const [aberto, setAberto] = useState(false);
  const percentual = percentualNoPatrimonio(grupo.total, patrimonio);
  const vencidas = grupo.contas
    .flatMap((conta) => conta.ativos)
    .filter((ativo) => estaVencido(ativo, hoje)).length;

  return (
    <div className="border-t first:border-t-0">
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          "flex min-h-14 w-full items-center gap-3 rounded-[10px] py-1.5 text-left",
          CLASSE_FOCO,
        )}
      >
        <span className="min-w-0 flex-1">
          {rotulo}{" "}
          {vencidas > 0 && (
            <EtiquetaVencido>{vencidas === 1 ? "1 vencido" : `${vencidas} vencidos`}</EtiquetaVencido>
          )}
          {percentual !== null && (
            <span className="block text-[13px] text-muted-foreground">
              {percentual.toFixed(1).replace(".", ",")}% do patrimônio
            </span>
          )}
        </span>
        <span className="whitespace-nowrap font-medium tabular-nums">
          {formatarReais(grupo.total)}
        </span>
        <Seta aberta={aberto} />
      </button>
      {aberto && (
        <div className="grid gap-3.5 pb-4 pt-1">
          {grupo.contas.map((conta) => (
            <ContaNoGrupo key={conta.contaId} conta={conta} hoje={hoje} onAbrir={onAbrir} />
          ))}
        </div>
      )}
    </div>
  );
}

// O dinheiro parado não aparece aqui: está no topo e em cada conta. Os
// percentuais seguem sobre o patrimônio (Requisitos §3.29.1).
export function Carteira({ ativos, investido, patrimonio }) {
  const [visao, setVisao] = useState(VISOES[0]);
  // A posição fica guardada ao fechar, para a janela não esvaziar durante a
  // animação de saída.
  const [ativo, setAtivo] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [encerrando, setEncerrando] = useState(false);
  const abridorRef = useRef(null);

  const hoje = new Date();
  const grupos = agruparPor(ativos, visao.chave);

  function abrir(escolhido, botao) {
    abridorRef.current = botao;
    setAtivo(escolhido);
    setEncerrando(false);
    setAberto(true);
  }

  return (
    <Bloco titulo="Carteira" Icone={ChartPie} corIcone="text-texto-secundario" total={investido}>
      {grupos.length === 0 ? (
        <MensagemBloco>
          Nenhuma posição ainda. Registre um ativo para começar a acompanhar.
        </MensagemBloco>
      ) : (
        <>
          <EscolhaVisao visao={visao} onMudar={setVisao} />
          <div>
            {grupos.map((grupo) => (
              <Grupo
                key={grupo.chave}
                grupo={grupo}
                rotulo={visao.grupos[grupo.chave] ?? grupo.chave}
                patrimonio={patrimonio}
                hoje={hoje}
                onAbrir={abrir}
              />
            ))}
          </div>
        </>
      )}
      <DetalhePosicao
        ativo={ativo}
        vencida={ativo !== null && estaVencido(ativo, hoje)}
        aberto={aberto}
        encerrando={encerrando}
        onEncerrando={setEncerrando}
        onAbertoMudou={setAberto}
        aoDevolverFoco={() => abridorRef.current?.focus()}
      />
    </Bloco>
  );
}
