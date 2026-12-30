import { Skeleton } from "@/components/ui/skeleton";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";

// Mesmas alturas da tela pronta (Design §34.6), para ela não saltar.
export default function ProjecaoLoading() {
  return (
    <Conteiner>
      <TituloTela soCelular>Projeção</TituloTela>
      <div className="flex flex-col gap-5">
        <section className="hidden h-[358.2px] flex-col rounded-[20px] bg-card px-5 py-2 md:flex">
          <div className="flex h-[43.4px] flex-none items-center border-b">
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="mb-3 mt-6 flex-1" />
        </section>
        <section className="h-[66px] rounded-[20px] bg-card px-5 py-2 md:h-[289.8px] min-[1001px]:h-[153.6px]">
          <div className="flex h-[50px] items-center md:h-[43.4px] md:border-b">
            <Skeleton className="h-4 w-32" />
          </div>
        </section>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="flex h-[109.8px] items-start justify-between rounded-[20px] bg-card px-5 py-4 min-[1001px]:h-[78.2px] min-[1001px]:items-center"
            >
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-6 w-32" />
            </div>
          ))}
        </div>
      </div>
    </Conteiner>
  );
}
