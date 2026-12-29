"use client";

import { useMemo, useState } from "react";
import { gerarParcelas } from "@/lib/parcelamento";
import { CardMes } from "./card-mes";
import { GraficoDisponivel } from "./grafico-disponivel";
import { SimularCompra } from "./simular-compra";

function mesmoMes(a, b) {
  return a.mesReferencia === b.mesReferencia && a.anoReferencia === b.anoReferencia;
}

export function ProjecaoClient({ meses, cartoes }) {
  const [simulacao, setSimulacao] = useState(null);

  const parcelas = useMemo(() => {
    if (!simulacao) return [];
    const cartao = cartoes.find((c) => c.id === simulacao.cartaoId);
    if (!cartao || !simulacao.data) return [];

    const valorParcela = Math.round((simulacao.valorTotal / simulacao.numeroParcelas) * 100) / 100;
    return gerarParcelas(simulacao.data, valorParcela, simulacao.numeroParcelas, cartao);
  }, [simulacao, cartoes]);

  const mesesComSimulacao = useMemo(
    () =>
      meses.map((mes) => {
        const impacto = parcelas
          .filter((p) => mesmoMes(p, mes))
          .reduce((soma, p) => soma + p.valor, 0);

        const disponivelSimulado = mes.disponivel - impacto;

        return {
          ...mes,
          simulado: impacto > 0,
          disponivelSimulado,
          disponivelExibido: impacto > 0 ? disponivelSimulado : mes.disponivel,
        };
      }),
    [meses, parcelas]
  );

  const parcelasNaJanela = parcelas.filter((p) => meses.some((mes) => mesmoMes(p, mes))).length;

  return (
    <div className="flex flex-col gap-5">
      <GraficoDisponivel meses={mesesComSimulacao} />

      <SimularCompra
        cartoes={cartoes}
        simulacao={simulacao}
        parcelasNaJanela={parcelasNaJanela}
        onSimular={setSimulacao}
        onLimpar={() => setSimulacao(null)}
      />

      <section aria-label="Próximos 12 meses" className="flex flex-col gap-3">
        {mesesComSimulacao.map((mes) => (
          <CardMes key={`${mes.mesReferencia}-${mes.anoReferencia}`} mes={mes} />
        ))}
      </section>
    </div>
  );
}
