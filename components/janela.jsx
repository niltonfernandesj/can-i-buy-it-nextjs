"use client";

import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Preso à base no celular, centralizado no computador (Design §33.5 e §36.6).
// As classes de animação desfazem as do DialogContent, que partem do centro.
export const CLASSE_JANELA = cn(
  "max-h-[90dvh] gap-3.5 overflow-y-auto border-borda-campo bg-card px-5 pt-4 leading-[1.4]",
  "rounded-b-none rounded-t-[24px] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-b-none sm:rounded-t-[24px]",
  "max-md:bottom-0 max-md:left-0 max-md:top-auto max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:border-x-0 max-md:border-b-0",
  "max-md:data-[state=open]:slide-in-from-left-0 max-md:data-[state=open]:slide-in-from-bottom-full max-md:data-[state=open]:zoom-in-100",
  "max-md:data-[state=closed]:slide-out-to-left-0 max-md:data-[state=closed]:slide-out-to-bottom-full max-md:data-[state=closed]:zoom-out-100",
  "md:max-w-[480px] md:rounded-[24px] md:px-6 md:pb-6",
);

// O botão de fechar vem do DialogContent, com 16px. Aqui ele chega a 44.
const CLASSE_FECHAR = cn(
  "[&>button:last-child]:right-2.5 [&>button:last-child]:top-3 [&>button:last-child]:grid [&>button:last-child]:h-11 [&>button:last-child]:w-11",
  "[&>button:last-child]:place-items-center [&>button:last-child]:rounded-[12px]",
);

// `aoDevolverFoco`: para janelas abertas por estado, em que o Radix não sabe a
// quem devolver o foco.
export function Janela({ titulo, etiqueta, subtitulo, aoDevolverFoco, children }) {
  return (
    <DialogContent
      aria-describedby={undefined}
      // Sem contorno: no toque o foco vai para a janela, que não é um controle.
      className={cn(CLASSE_JANELA, CLASSE_FECHAR, "outline-none md:max-w-[520px]")}
      // No toque, focar o primeiro campo abriria o teclado sobre o formulário.
      onOpenAutoFocus={(e) => {
        if (!window.matchMedia("(pointer: coarse)").matches) return;
        e.preventDefault();
        e.currentTarget.focus();
      }}
      onCloseAutoFocus={
        aoDevolverFoco &&
        ((e) => {
          e.preventDefault();
          aoDevolverFoco();
        })
      }
    >
      <div className="flex min-h-9 flex-col justify-center pr-9">
        <DialogTitle className="text-[18px] leading-[1.4] tracking-normal [overflow-wrap:anywhere]">
          {titulo} {etiqueta}
        </DialogTitle>
        {subtitulo && <p className="text-[13px] text-texto-secundario">{subtitulo}</p>}
      </div>
      {children}
    </DialogContent>
  );
}

// Linha de ação de um menu aberto como janela, no celular.
export const CLASSE_LINHA_MENU = cn(
  "flex min-h-[50px] w-full items-center gap-3 rounded-[10px] border-t text-left text-[16px] transition-colors hover:text-primary-hover",
  CLASSE_FOCO,
);
