import { ArrowDownCircle, ArrowUpCircle, PiggyBank } from "lucide-react";
import { LinkNavegacao } from "@/components/navegacao/navegacao-imediata";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { MESES } from "@/lib/datas";
import { faixaDoPercentual, percentualDoDisponivel } from "@/lib/disponivel";
import { formatarReais, formatarReaisCurto } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Mapa literal, não `text-disponivel-${faixa}`: o JIT do Tailwind só gera a
// classe se encontrar a string inteira no código-fonte (Design §18.4).
const CLASSE_FAIXA_DISPONIVEL = {
  otimo: "text-disponivel-otimo",
  bom: "text-disponivel-bom",
  atencao: "text-disponivel-atencao",
  baixo: "text-disponivel-baixo",
  critico: "text-disponivel-critico",
};

// "Com destaque" nas duas pontas da régua (Requisitos §3.12) é peso da fonte,
// não um sexto tom — o degradê tem cinco cores.
const FAIXAS_COM_DESTAQUE = ["otimo", "critico"];

function Percentual({ percentual }) {
  // A faixa sai do valor já arredondado, o mesmo que aparece na tela: pelo
  // exato, 39,65% sairia "40%" na cor da faixa de baixo (Design §14.4).
  const faixa = faixaDoPercentual(percentual);

  return (
    <span
      className={cn(
        "text-[13px] tabular-nums",
        // Negativo acompanha o vermelho do valor ao lado (Design §34.3).
        percentual < 0 ? "text-texto-alerta" : CLASSE_FAIXA_DISPONIVEL[faixa],
        FAIXAS_COM_DESTAQUE.includes(faixa) && "font-semibold",
      )}
    >
      {percentual}%
    </span>
  );
}

// As duas formas ficam no HTML e o CSS escolhe: o servidor não sabe a largura
// da tela (Design §34.2).
function Indicador({ Icone, cor, titulo, valor }) {
  return (
    <span
      title={titulo}
      className="flex items-center gap-1 whitespace-nowrap text-[14px] tabular-nums text-texto-secundario min-[1001px]:gap-1.5 min-[1001px]:text-[15px]"
    >
      <Icone aria-hidden="true" strokeWidth={1.8} className={cn("h-4 w-4 flex-none", cor)} />
      <span className="md:hidden">{formatarReaisCurto(valor)}</span>
      <span className="hidden md:inline">{formatarReais(valor)}</span>
    </span>
  );
}

// O `aria-label` do link substitui o conteúdo para leitores de tela, então
// precisa trazer tudo, com os nomes que os ícones não dizem.
function descrever(mes, saidas, percentual) {
  return [
    `${MESES[mes.mesReferencia - 1]} de ${mes.anoReferencia}`,
    `disponível ${formatarReais(mes.disponivelExibido)}`,
    mes.simulado && `antes ${formatarReais(mes.disponivel)}`,
    percentual !== null && `${percentual}% das entradas`,
    `entradas ${formatarReais(mes.entradas.total)}`,
    `saídas ${formatarReais(saidas)}`,
    mes.investimentos !== 0 && `investimentos ${formatarReais(mes.investimentos)}`,
  ]
    .filter(Boolean)
    .join(", ");
}

// Um mês da Projeção (Design §34.3): o resumo, com o detalhe na Visão mensal.
export function CardMes({ mes }) {
  const saidas = mes.debito.total + mes.credito.total;
  const exato = percentualDoDisponivel(mes.disponivelExibido, mes.entradas.total);
  const percentual = exato === null ? null : Math.round(exato);

  return (
    <LinkNavegacao
      href={`/visao-mensal?mes=${mes.mesReferencia}&ano=${mes.anoReferencia}`}
      aria-label={descrever(mes, saidas, percentual)}
      className={cn(
        "grid grid-cols-[1fr_auto] gap-3 rounded-[20px] bg-card px-5 py-4 leading-[1.4] transition-colors hover:bg-muted",
        "min-[1001px]:grid-cols-[130px_minmax(0,1fr)_minmax(200px,auto)] min-[1001px]:items-center min-[1001px]:gap-6",
        CLASSE_FOCO,
      )}
    >
      <span>
        <span className="block text-[16px] font-semibold">{MESES[mes.mesReferencia - 1]}</span>
        <span className="block text-[13px] text-texto-secundario">{mes.anoReferencia}</span>
      </span>

      <span className="col-span-full row-start-2 flex flex-wrap gap-x-4 gap-y-1 min-[1001px]:col-span-1 min-[1001px]:col-start-2 min-[1001px]:row-start-1 min-[1001px]:grid min-[1001px]:max-w-[480px] min-[1001px]:grid-cols-3 min-[1001px]:gap-2">
        <Indicador
          Icone={ArrowDownCircle}
          cor="text-entrada"
          titulo="Entradas"
          valor={mes.entradas.total}
        />
        <Indicador
          Icone={ArrowUpCircle}
          cor="text-texto-secundario"
          titulo="Saídas"
          valor={saidas}
        />
        {mes.investimentos !== 0 && (
          <Indicador
            Icone={PiggyBank}
            cor="text-investimento"
            titulo="Investimentos"
            valor={mes.investimentos}
          />
        )}
      </span>

      <span className="text-right">
        <span className="block text-[13px] text-texto-secundario">Disponível</span>
        <span className="flex items-baseline justify-end gap-2 whitespace-nowrap">
          {percentual !== null && <Percentual percentual={percentual} />}
          <span
            className={cn(
              "text-[20px] font-semibold leading-[1.4] tabular-nums",
              mes.disponivelExibido < 0 && "text-texto-alerta",
            )}
          >
            {formatarReais(mes.disponivelExibido)}
          </span>
        </span>
        {mes.simulado && (
          <span className="block whitespace-nowrap text-[13px] tabular-nums text-texto-secundario">
            antes {formatarReais(mes.disponivel)}
          </span>
        )}
      </span>
    </LinkNavegacao>
  );
}
