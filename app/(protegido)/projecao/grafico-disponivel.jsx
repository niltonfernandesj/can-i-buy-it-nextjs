import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MESES } from "@/lib/datas";
import { formatarReais } from "@/lib/moeda";

const BREAKPOINT_MD_PX = 768;

// O bloco some por CSS no celular, mas o Recharts só pode montar com ele
// visível: num contêiner oculto mede largura zero e avisa no console.
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${BREAKPOINT_MD_PX}px)`);
    setIsDesktop(mq.matches);
    const handler = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isDesktop;
}

function formatarEixoY(valor) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

// Simulado tem cor própria em qualquer sinal: a posição da barra já diz se o
// mês ficou negativo (Design §14.2).
function corDaBarra(mes) {
  if (mes.simulado) return "var(--periodo-fg)";
  return mes.disponivelExibido >= 0 ? "var(--entrada)" : "var(--texto-alerta)";
}

// Shape customizado em vez de <Cell>: além da cor por barra, dá acesso ao
// <rect> para o aria-label, já que o Tooltip do Recharts não chega a leitores
// de tela. Sem <title>, que sobreporia o balão nativo do navegador.
function BarraDisponivel({ x, y, width, height, payload }) {
  const antes = payload.simulado ? `, antes ${formatarReais(payload.disponivel)}` : "";

  // Barra negativa chega com altura negativa, que o <rect> do SVG não aceita.
  return (
    <rect
      x={x}
      y={height < 0 ? y + height : y}
      width={width}
      height={Math.abs(height)}
      fill={corDaBarra(payload)}
      rx={4}
      role="img"
      aria-label={`${payload.mesNome} de ${payload.anoReferencia}: ${formatarReais(payload.disponivelExibido)}${antes}`}
    />
  );
}

function Balao({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const mes = payload[0].payload;

  return (
    <div className="whitespace-nowrap rounded-[12px] border border-borda-campo bg-muted px-3.5 py-2.5 text-[13px] leading-[1.4] tabular-nums text-texto-secundario shadow-lg">
      <p>
        {mes.mesNome} de {mes.anoReferencia}
      </p>
      <p className="text-[15px] font-semibold text-foreground">
        {formatarReais(mes.disponivelExibido)}
      </p>
      {mes.simulado && <p>antes {formatarReais(mes.disponivel)}</p>}
    </div>
  );
}

// Só no computador (Requisitos §3.27.3, Design §34.4).
export function GraficoDisponivel({ meses }) {
  const isDesktop = useIsDesktop();
  const temSimulacao = meses.some((m) => m.simulado);

  const dados = meses.map((m) => {
    const mesNome = MESES[m.mesReferencia - 1];
    return { ...m, mesNome, mesAbrev: mesNome.slice(0, 3) };
  });

  return (
    <section
      aria-label="Disponível por mês"
      className="hidden rounded-[20px] bg-card px-5 py-2 leading-[1.4] md:block"
    >
      <div className="flex items-baseline justify-between gap-3 border-b py-2.5">
        <h2 className="text-[16px] font-semibold leading-[1.4]">Disponível por mês</h2>
        {temSimulacao && (
          <span className="flex items-center gap-1.5 text-[13px] text-texto-secundario">
            <span aria-hidden="true" className="h-2.5 w-2.5 flex-none rounded-[3px] bg-[var(--periodo-fg)]" />
            Com a simulação
          </span>
        )}
      </div>
      {/* 240 das barras, mais a faixa dos meses. */}
      <div className="mb-2.5 mt-6 h-[264.8px]">
        {isDesktop && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <ReferenceLine y={0} stroke="var(--borda-campo)" />
              <YAxis
                tickFormatter={formatarEixoY}
                tick={{ fill: "var(--texto-secundario)", fontSize: 13 }}
                axisLine={false}
                tickLine={false}
                width={84}
              />
              <XAxis
                dataKey="mesAbrev"
                // Sem isto o Recharts esconde meses em janelas estreitas.
                interval={0}
                height={24.8}
                tick={{ fill: "var(--texto-secundario)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<Balao />}
                cursor={{ fill: "var(--muted)" }}
                isAnimationActive={false}
              />
              <Bar dataKey="disponivelExibido" isAnimationActive={false} shape={<BarraDisponivel />} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
