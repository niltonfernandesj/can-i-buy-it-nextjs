import { Skeleton } from "@/components/ui/skeleton";
import { CLASSE_BLOCO_PRINCIPAL } from "@/components/visao-mensal/bloco-principal";
import { Conteiner } from "@/components/visao-mensal/conteiner";
import { EsqueletoBlocos, EsqueletoDisponivel } from "@/components/visao-mensal/esqueleto";

export default function VisaoMensalLoading() {
  return (
    <Conteiner>
      <div className="flex flex-col gap-5">
        <section className={CLASSE_BLOCO_PRINCIPAL}>
          <div className="flex h-11 items-center justify-center max-md:mb-3.5 md:h-[52px]">
            <Skeleton className="h-6 w-40 md:h-full md:w-full md:rounded-2xl" />
          </div>
          <EsqueletoDisponivel />
        </section>
        <EsqueletoBlocos />
      </div>
    </Conteiner>
  );
}
