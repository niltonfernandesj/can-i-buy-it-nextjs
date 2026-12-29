import { PiggyBank } from "lucide-react";
import { Bloco, MensagemBloco } from "@/components/visao-mensal/bloco";
import { formatarDiaMes } from "@/lib/datas";
import { formatarReais } from "@/lib/moeda";

// Quanto saiu do mês para investir (spec-01 §3.25.6, Design §32.12). Só
// consulta: os aportes ficam sempre à mostra, e a linha não é um botão.
export function Investimentos({ total, aportes }) {
  return (
    <Bloco titulo="Investimentos" Icone={PiggyBank} corIcone="text-investimento" total={total}>
      {aportes.map((aporte) => (
        <div
          key={aporte.id}
          className="flex min-h-[50px] items-center gap-3 py-1.5 text-[16px] leading-[1.4]"
        >
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            {aporte.contaInvestimento?.nome ?? "—"}{" "}
            <span className="text-[13px] text-muted-foreground">
              {formatarDiaMes(aporte.dataCompra)}
            </span>
          </span>
          <span className="whitespace-nowrap tabular-nums">{formatarReais(aporte.valor)}</span>
        </div>
      ))}

      {aportes.length === 0 && <MensagemBloco>Nenhum aporte neste mês.</MensagemBloco>}
    </Bloco>
  );
}
