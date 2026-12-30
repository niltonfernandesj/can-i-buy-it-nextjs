import { Skeleton } from "@/components/ui/skeleton";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";

// Mesmas alturas da tela pronta (Design §33.6), para ela não saltar.
export default function TransacoesLoading() {
  return (
    <Conteiner>
      <TituloTela soCelular>Transações</TituloTela>
      <div className="flex flex-col gap-3 md:gap-5">
        <div className="flex flex-col gap-3 md:gap-4 md:rounded-[24px] md:bg-card md:p-5">
          <div className="flex gap-2 md:flex-wrap md:gap-3">
            <Skeleton className="h-11 flex-1 rounded-[12px] md:flex-[2_1_340px]" />
            <Skeleton className="h-11 w-[99px] rounded-[12px] md:w-auto md:flex-[1_1_150px]" />
            <Skeleton className="hidden h-11 rounded-[12px] md:block md:flex-[1_1_150px]" />
          </div>
          <div className="flex h-11 items-center justify-center md:h-[52px]">
            <Skeleton className="h-6 w-40 md:h-full md:w-full md:rounded-2xl" />
          </div>
        </div>
        <section className="rounded-[20px] bg-card px-5 py-2">
          <div className="mb-1 flex h-[39.2px] items-center border-b">
            <Skeleton className="h-3.5 w-28" />
          </div>
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="flex h-[55.2px] items-center justify-between min-[1001px]:h-11"
            >
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </section>
      </div>
    </Conteiner>
  );
}
