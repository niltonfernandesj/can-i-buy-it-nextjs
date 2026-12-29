import { MarcadorCor } from "@/components/marcador-categoria";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Um lançamento nas listas da Visão mensal (Design §32.6). Só consulta: editar
// é em Transações. `detalhe` é a data; `parcela`, quando
// houver, é a tag "5 de 10" antes dela.
export function LinhaLancamento({ cor, descricao, parcela, detalhe, valor }) {
  return (
    <div className="flex items-center gap-2.5 py-[7px] text-[14px] leading-[1.4]">
      <MarcadorCor cor={cor} className="h-2 w-2" />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {descricao}{" "}
        {/* Tag e data descem juntas quando não cabem. Sem tag, o detalhe pode
            quebrar: em Entradas ele chega a "12/12 · resgate de investimento". */}
        <span className={cn("text-[13px] text-muted-foreground", parcela && "whitespace-nowrap")}>
          {parcela && (
            <span className="ml-0.5 mr-0.5 rounded-full bg-muted px-2 py-0.5 text-[12px]">
              {parcela}
            </span>
          )}{" "}
          {detalhe}
        </span>
      </span>
      {/* Negativo é estorno: a favor do usuário, em verde (Design §8.3.17). */}
      <span className={cn("whitespace-nowrap tabular-nums", valor < 0 && "text-entrada")}>
        {formatarReais(valor)}
      </span>
    </div>
  );
}
