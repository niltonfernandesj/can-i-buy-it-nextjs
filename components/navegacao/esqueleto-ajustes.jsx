import { TituloTela } from "@/components/titulo-tela";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Telas de cartões simples: `linhas` diz quantas há em cada um (Design §44). */
export function EsqueletoAjustes({ titulo, linhas, estreito }) {
  return (
    <main
      className={cn("mx-auto p-8 max-md:pb-0 max-md:pt-2", estreito ? "max-w-2xl" : "max-w-3xl")}
    >
      <TituloTela>{titulo}</TituloTela>
      <div className="flex flex-col gap-6">
        {linhas.map((quantidade, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-40" />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {Array.from({ length: quantidade }).map((_, k) => (
                <div key={k} className="flex items-center justify-between">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-5 w-12" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
