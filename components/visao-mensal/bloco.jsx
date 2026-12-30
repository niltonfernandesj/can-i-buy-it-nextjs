import { ChevronDown } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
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

export const CLASSE_BLOCO = "rounded-[20px] bg-card px-5 py-2 leading-[1.4]";
export const CLASSE_TITULO = "text-[16px] font-semibold leading-[1.4]";

// Inline: como item flex, deslocaria a linha de base e o total.
export function IconeTitulo({ Icone, cor }) {
  return (
    <Icone
      aria-hidden="true"
      strokeWidth={1.8}
      className={cn("mr-2 inline h-[18px] w-[18px] align-[-3px]", cor)}
    />
  );
}

// O cabeçalho é igual em todos: título, total e divisória. Dentro do bloco, a
// divisória separa tipos de informação, nunca itens iguais. `resumo` é um texto
// no lugar do total, quando o bloco não soma dinheiro.
export function Bloco({ titulo, Icone, corIcone, total, resumo, children }) {
  return (
    <section aria-label={titulo} className={CLASSE_BLOCO}>
      <div className="flex items-baseline justify-between gap-3 border-b py-2.5">
        <h2 className={CLASSE_TITULO}>
          <IconeTitulo Icone={Icone} cor={corIcone} />
          {titulo}
        </h2>
        {/* Negativo é estorno: a favor do usuário, em verde (Design §8.3.17). */}
        <span
          className={cn(
            "whitespace-nowrap text-[13px] leading-[1.4] tabular-nums",
            total < 0 ? "text-entrada" : "text-texto-secundario",
          )}
        >
          {resumo ?? formatarReais(total)}
        </span>
      </div>
      {children}
    </section>
  );
}

export function MensagemBloco({ children }) {
  return (
    <p className="pb-3 pt-3.5 text-[14px] leading-[1.4] text-texto-secundario">{children}</p>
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

// Parte recolhida do bloco: "2 resolvidas · R$ 2.230,00". `primeira`: nada
// acima dela no bloco, e a divisória do cabeçalho já basta.
export function LinhaRecolhivel({ rotulo, primeira, aberta, onAlternar, className, children }) {
  return (
    <div className={cn(!primeira && "border-t")}>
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
