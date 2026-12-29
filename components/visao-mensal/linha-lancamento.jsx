import { MarcadorCor } from "@/components/marcador-categoria";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Um lançamento nas listas da Visão mensal (Design §32.6). Só consulta: editar
// é em Transações. `detalhe` é a data ou, numa parcela, "5 de 10".
export function LinhaLancamento({ cor, descricao, detalhe, valor }) {
  return (
    <div className="flex items-center gap-2.5 py-[7px] text-[14px] leading-[1.4]">
      <MarcadorCor cor={cor} className="h-2 w-2" />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {descricao} <span className="text-[13px] text-muted-foreground">{detalhe}</span>
      </span>
      {/* Negativo é estorno: a favor do usuário, em verde (Design §8.3.17). */}
      <span className={cn("whitespace-nowrap tabular-nums", valor < 0 && "text-entrada")}>
        {formatarReais(valor)}
      </span>
    </div>
  );
}
