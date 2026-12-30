import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { cn } from "@/lib/utils";

// Aparência comum aos formulários que abrem sob uma linha da Visão mensal:
// pagar uma despesa e ajustar uma receita (Design §32.6 e §32.11).

export const CLASSE_FORMULARIO = "flex flex-col gap-3.5 pb-4 pt-1.5";

export const CLASSE_GRADE = "grid grid-cols-2 gap-3 min-[1001px]:grid-cols-4";

// Os campos têm a mesma aparência, embora venham de três componentes com
// padrões diferentes. `md:text-base` anula o `md:text-sm` do Input.
export const CLASSE_CAMPO = cn(
  "h-11 min-w-0 rounded-[12px] border-borda-campo bg-background px-3 py-0 text-base font-medium shadow-none md:text-base",
  "focus:ring-0 focus-visible:ring-0",
  CLASSE_FOCO,
);

export const CLASSE_ROTULO = "text-[13px] font-normal leading-[1.4] text-texto-secundario";

export const CLASSE_NOTA = "text-[13px] leading-[1.4] text-texto-secundario";

export const CLASSE_ERRO = "text-[14px] leading-[1.4] text-texto-alerta";

export const CLASSE_BOTOES = "flex flex-wrap justify-end gap-2";

const CLASSE_BOTAO = cn(
  "h-11 rounded-[12px] px-4 text-[14px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40",
  CLASSE_FOCO,
);
export const CLASSE_BOTAO_CANCELAR = cn(CLASSE_BOTAO, "bg-realce hover:bg-realce-hover");
export const CLASSE_BOTAO_PRINCIPAL = cn(
  CLASSE_BOTAO,
  "bg-primary text-primary-foreground hover:bg-primary-hover",
);

// Ação à esquerda, sem fundo. No celular os três botões não cabem numa linha,
// e esta ocupa a de cima. A cor depende da ação e vem de quem usa.
export const CLASSE_BOTAO_ESQUERDA = cn(
  "h-11 basis-full rounded-[10px] text-left text-[14px] transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40 md:mr-auto md:basis-auto md:px-1",
  CLASSE_FOCO,
);

// Ação à esquerda com contorno, quando a cor sozinha não diz que é um botão: em
// texto neutro e sem fundo, ela se confunde com a nota do formulário. No celular fica
// embaixo dos outros dois, que dividem a largura.
export const CLASSE_BOTAO_CONTORNO = cn(
  CLASSE_BOTAO,
  "border border-borda-campo hover:bg-realce max-md:order-last max-md:basis-full md:mr-auto",
);
