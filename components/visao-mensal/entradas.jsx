"use client";

import { useState } from "react";
import { ArrowDownCircle, Pencil } from "lucide-react";
import {
  Bloco,
  CLASSE_LINHA,
  LinhaRecolhivel,
  MensagemBloco,
} from "@/components/visao-mensal/bloco";
import { FormularioReceita } from "@/components/visao-mensal/formulario-receita";
import { LinhaLancamento } from "@/components/visao-mensal/linha-lancamento";
import { formatarDiaMes } from "@/lib/datas";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Tudo o que entra no mês (spec-01 §3.25.5, Design §32.11): receitas padrão à
// mostra, com o ajuste do mês; as demais entradas recolhidas.
export function Entradas({ mes, ano, total, receitas, outrasEntradas }) {
  const [formularioId, setFormularioId] = useState(null);
  const [verOutras, setVerOutras] = useState(false);

  return (
    <Bloco titulo="Entradas" Icone={ArrowDownCircle} corIcone="text-entrada" total={total}>
      {receitas.map((item) => {
        const aberta = formularioId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={aberta}
              aria-label={`Ajustar ${item.descricao}, ${formatarReais(item.valor)}`}
              onClick={() => setFormularioId(aberta ? null : item.id)}
              className={cn(CLASSE_LINHA, "text-[16px] leading-[1.4]")}
            >
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {item.descricao}
                {item.consolidado && (
                  <span className="text-[13px] text-muted-foreground"> ajustada</span>
                )}
              </span>
              <span className="whitespace-nowrap tabular-nums">{formatarReais(item.valor)}</span>
              <Pencil
                aria-hidden="true"
                strokeWidth={2}
                className="h-4 w-4 flex-none text-muted-foreground"
              />
            </button>
            {aberta && (
              <FormularioReceita
                item={item}
                mes={mes}
                ano={ano}
                onFechar={() => setFormularioId(null)}
              />
            )}
          </div>
        );
      })}

      {receitas.length === 0 && outrasEntradas.length === 0 && (
        <MensagemBloco>Nenhuma entrada neste mês.</MensagemBloco>
      )}

      {outrasEntradas.length > 0 && (
        <LinhaRecolhivel
          rotulo={`${outrasEntradas.length} ${
            outrasEntradas.length === 1 ? "outra entrada" : "outras entradas"
          } · ${formatarReais(outrasEntradas.reduce((soma, t) => soma + t.valor, 0))}`}
          primeira={receitas.length === 0}
          aberta={verOutras}
          onAlternar={() => setVerOutras(!verOutras)}
          className="pb-3"
        >
          {outrasEntradas.map((t) => (
            <LinhaLancamento
              key={t.id}
              cor={t.categoria?.cor}
              descricao={t.descricao}
              detalhe={`${formatarDiaMes(t.dataCompra)}${
                t.ehInvestimento ? " · resgate de investimento" : ""
              }`}
              valor={t.valor}
            />
          ))}
        </LinhaRecolhivel>
      )}
    </Bloco>
  );
}
