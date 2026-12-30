import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Usado ao abrir a Visão mensal e ao trocar de mês (Design §41). Mesmas alturas
// da tela pronta, para ela não saltar.

export function EsqueletoDisponivel({ className }) {
  return (
    <div className={cn("flex flex-col gap-3.5 md:gap-7", className)}>
      <div>
        <Skeleton className="h-[21px] w-24 md:h-[22px]" />
        <Skeleton className="mt-1 h-[47px] w-60 md:h-[calc(clamp(46px,5vw,60px)*1.1-4px)] md:w-96" />
        <Skeleton className="mt-1.5 h-5 w-56 md:h-[21px]" />
      </div>
      <Skeleton className="h-4 w-full md:h-7" />
      <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 md:grid-cols-[repeat(auto-fit,minmax(130px,1fr))] md:gap-x-6 md:gap-y-3.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[39px] w-28 md:h-[47.6px]" />
        ))}
      </div>
    </div>
  );
}

// Os demais blocos (Design §32.6 a §32.12): mesmo card, cabeçalho e altura de linha.
function EsqueletoBloco({ linhas, classeLinha }) {
  return (
    <section className="rounded-[20px] bg-card px-5 py-2">
      <div className="flex h-[43.4px] items-center justify-between border-b">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3.5 w-20" />
      </div>
      {Array.from({ length: linhas }).map((_, i) => (
        <div key={i} className={cn("flex items-center justify-between", classeLinha)}>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </section>
  );
}

export function EsqueletoBlocos({ className }) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <EsqueletoBloco linhas={3} classeLinha="h-[50px]" />
      <EsqueletoBloco linhas={2} classeLinha="h-[64.8px]" />
      <EsqueletoBloco linhas={2} classeLinha="h-[50px]" />
      <EsqueletoBloco linhas={1} classeLinha="h-[50px]" />
    </div>
  );
}
