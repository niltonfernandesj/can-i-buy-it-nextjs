import { Skeleton } from "@/components/ui/skeleton";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";

// Mesmas alturas da tela pronta com duas contas e três grupos recolhidos
// (Design §36.7), para ela não saltar.
function BlocoCarregando({ className, linhas }) {
  return (
    <section className={`overflow-hidden rounded-[20px] bg-card px-5 py-2 ${className}`}>
      <div className="flex h-[43.4px] items-center border-b">
        <Skeleton className="h-4 w-44" />
      </div>
      <div className="flex h-[calc(100%-43.4px)] flex-col justify-around">
        {Array.from({ length: linhas }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function InvestimentosLoading() {
  return (
    <Conteiner>
      <TituloTela soCelular>Investimentos</TituloTela>
      <div className="flex flex-col gap-5 max-md:pt-3.5">
        <section className="flex flex-col gap-3.5 md:gap-6 md:rounded-3xl md:bg-card md:p-[clamp(20px,3vw,36px)]">
          <div>
            <div className="flex h-[21px] items-center">
              <Skeleton className="h-3.5 w-24" />
            </div>
            <div className="flex h-[50.6px] items-center md:h-[calc(1.1*clamp(40px,5vw,60px))]">
              <Skeleton className="h-[80%] w-60 md:w-80" />
            </div>
          </div>
          <Skeleton className="h-4 md:h-7" />
          <div className="grid h-[39.2px] grid-cols-2 items-center gap-5 md:h-[46.2px]">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-32" />
          </div>
        </section>
        <BlocoCarregando
          linhas={2}
          className="h-[375.9px] md:h-[307.1px] min-[1001px]:h-[204.4px]"
        />
        <BlocoCarregando linhas={4} className="h-[301.4px]" />
      </div>
    </Conteiner>
  );
}
