import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Peças comuns aos blocos da Visão mensal abaixo do principal (Design §32.6).

// Num utilitário só: `outline` + `outline-2` são lidos como conflito pelo
// tailwind-merge, que descarta o primeiro, e o contorno deixa de ser sólido.
export const CLASSE_FOCO =
  "focus-visible:[outline:2px_solid_var(--foco)] focus-visible:outline-offset-2";

// Linha tocável de largura toda: conta, "N resolvidas", "N outras saídas".
export const CLASSE_LINHA = cn(
  "flex min-h-[50px] w-full items-center gap-3 rounded-[10px] py-1.5 text-left",
  CLASSE_FOCO,
);

export function Bloco({ titulo, resumo, children }) {
  return (
    <section aria-label={titulo} className="rounded-[20px] bg-card px-5 py-2 leading-[1.4]">
      <div className="flex items-baseline justify-between gap-3 pb-1.5 pt-2.5">
        <h2 className="text-[16px] font-semibold leading-[1.4]">{titulo}</h2>
        {resumo && (
          <span className="whitespace-nowrap text-[13px] leading-[1.4] tabular-nums text-texto-secundario">
            {resumo}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

export function MensagemBloco({ children }) {
  return (
    <p className="pb-3 pt-1.5 text-[14px] leading-[1.4] text-texto-secundario">{children}</p>
  );
}

export function Seta({ aberta }) {
  return (
    <ChevronDown
      aria-hidden="true"
      strokeWidth={2}
      className={cn(
        "h-4 w-4 flex-none text-muted-foreground transition-transform motion-reduce:transition-none",
        aberta && "rotate-180",
      )}
    />
  );
}

// Parte recolhida do bloco: "2 resolvidas · R$ 2.230,00", com divisória acima.
export function LinhaRecolhivel({ rotulo, aberta, onAlternar, className, children }) {
  return (
    <div className="border-t">
      <button
        type="button"
        aria-expanded={aberta}
        onClick={onAlternar}
        className={cn(CLASSE_LINHA, "text-[14px] leading-[1.4] text-texto-secundario")}
      >
        <span className="min-w-0 flex-1 tabular-nums">{rotulo}</span>
        <Seta aberta={aberta} />
      </button>
      {aberta && <div className={className}>{children}</div>}
    </div>
  );
}
