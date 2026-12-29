"use client";

import { useState } from "react";
import { Bloco, CLASSE_LINHA, MensagemBloco, Seta } from "@/components/visao-mensal/bloco";
import { LinhaLancamento } from "@/components/visao-mensal/linha-lancamento";
import { TIPO_CONTA_ICONES } from "@/lib/contas";
import { formatarDiaMes } from "@/lib/datas";
import { valorComSinal } from "@/lib/estorno";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Resíduo de ponto flutuante apareceria como "-R$ 0,00" ou como uma linha de
// previsto zerada. O `+ 0` transforma -0 em 0.
function emCentavos(valor) {
  return Math.round(valor * 100) / 100 + 0;
}

function Fatura({ fatura }) {
  const [aberta, setAberta] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
        className={cn(CLASSE_LINHA, "py-2.5 text-[16px] leading-[1.4]")}
      >
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span className="block">{fatura.nome}</span>
          <span className="block">
            <span className="text-[13px] text-muted-foreground">
              {fatura.vencida ? "venceu" : "vence"} em {fatura.vencimento}
            </span>
          </span>
        </span>
        <span
          className={cn(
            "whitespace-nowrap font-medium tabular-nums",
            fatura.total < 0 && "text-entrada",
          )}
        >
          {formatarReais(fatura.total)}
        </span>
        <Seta aberta={aberta} />
      </button>
      {aberta && (
        <div className="pb-3">
          {fatura.compras.map((t) => (
            <LinhaLancamento
              key={t.id}
              cor={t.categoria?.cor}
              descricao={t.descricao}
              parcela={t.numeroParcela && `${t.numeroParcela} de ${t.totalParcelas}`}
              detalhe={formatarDiaMes(t.dataCompra)}
              valor={valorComSinal(t)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// O crédito do mês, por cartão (spec-01 §3.25.4, Design §32.10). Serve para
// conferir com a fatura do banco: nenhuma ação sobre ela. O total do cabeçalho
// é só o já lançado; o previsto fica na linha tracejada.
export function Faturas({ faturas, composicaoCredito }) {
  const total = emCentavos(composicaoCredito.real);
  const previsto = emCentavos(composicaoCredito.estimado);

  return (
    <Bloco titulo="Faturas" Icone={TIPO_CONTA_ICONES.CARTAO_CREDITO} corIcone="text-barra-gasto" total={total}>
      {faturas.map((fatura) => (
        <Fatura key={fatura.contaId} fatura={fatura} />
      ))}

      {faturas.length === 0 && previsto === 0 && (
        <MensagemBloco>Nenhuma compra no crédito neste mês.</MensagemBloco>
      )}

      {previsto > 0 && (
        <div
          className={cn(
            "flex items-baseline justify-between gap-2 py-3 text-[13px] leading-[1.4] text-texto-secundario md:text-[14px]",
            faturas.length > 0 && "border-t border-dashed border-borda-campo",
          )}
        >
          <span>Ainda previsto em gastos recorrentes</span>
          <span className="whitespace-nowrap font-medium tabular-nums text-foreground">
            {formatarReais(previsto)}
          </span>
        </div>
      )}
    </Bloco>
  );
}
