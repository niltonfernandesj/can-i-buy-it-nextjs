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

const CLASSE_LINHA_RECEITA = cn(CLASSE_LINHA, "text-[16px] leading-[1.4]");

// Receita antiga, ainda sem conta e dia, não tem como virar lançamento: aparece
// como previsão, sem lápis (spec-01 §3.31.5).
function LinhaReceita({ item, aberta, onAlternar, children }) {
  const detalhe =
    item.situacao === "naoRecebida" ? "não recebida" : item.data && formatarDiaMes(item.data);

  const conteudo = (
    <>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {item.descricao}
        {detalhe && <span className="text-[13px] text-muted-foreground"> {detalhe}</span>}
      </span>
      <span className="whitespace-nowrap tabular-nums">{formatarReais(item.valor)}</span>
    </>
  );

  if (!item.editavel) {
    return (
      <div className={CLASSE_LINHA_RECEITA}>
        {conteudo}
        {/* No lugar do lápis, para os valores ficarem alinhados. */}
        <span className="h-4 w-4 flex-none" />
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={aberta}
        aria-label={`Ajustar ${item.descricao}, ${
          item.situacao === "naoRecebida" ? "não recebida" : formatarReais(item.valor)
        }`}
        onClick={onAlternar}
        className={CLASSE_LINHA_RECEITA}
      >
        {conteudo}
        <Pencil
          aria-hidden="true"
          strokeWidth={2}
          className="h-4 w-4 flex-none text-muted-foreground"
        />
      </button>
      {aberta && children}
    </div>
  );
}

// Tudo o que entra no mês (spec-01 §3.25.5, Design §32.11): receitas padrão à
// mostra, com o ajuste do mês; as demais entradas recolhidas.
export function Entradas({ mes, ano, total, receitas, outrasEntradas }) {
  const [formularioId, setFormularioId] = useState(null);
  const [verOutras, setVerOutras] = useState(false);

  return (
    <Bloco titulo="Entradas" Icone={ArrowDownCircle} corIcone="text-entrada" total={total}>
      {receitas.map((item) => (
        <LinhaReceita
          key={item.id}
          item={item}
          aberta={formularioId === item.id}
          onAlternar={() => setFormularioId((atual) => (atual === item.id ? null : item.id))}
        >
          <FormularioReceita
            item={item}
            mes={mes}
            ano={ano}
            onFechar={() => setFormularioId(null)}
          />
        </LinhaReceita>
      ))}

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
