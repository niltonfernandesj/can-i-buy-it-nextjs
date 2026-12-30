import { cn } from "@/lib/utils";

/**
 * Título da tela. No celular fica na linha dos botões fixos do topo, entre os
 * dois (Design §40.2). `soCelular`: no computador, só para leitores de tela.
 */
export function TituloTela({ soCelular, children }) {
  return (
    <h1
      className={cn(
        "max-md:mb-3.5 max-md:flex max-md:h-11 max-md:items-center max-md:justify-center max-md:text-[17px] max-md:font-semibold max-md:leading-[1.4]",
        soCelular ? "md:sr-only" : "md:mb-6 md:text-2xl md:font-semibold",
      )}
    >
      {children}
    </h1>
  );
}
