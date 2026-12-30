"use client";

import { Button } from "@/components/ui/button";
import { TituloTela } from "@/components/titulo-tela";
import { Conteiner } from "@/components/visao-mensal/conteiner";

export default function VisaoMensalError({ reset }) {
  return (
    <Conteiner>
      <TituloTela soCelular>Visão mensal</TituloTela>
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed py-16 text-center">
        <p className="text-sm text-muted-foreground">Não foi possível carregar suas informações.</p>
        <Button onClick={() => reset()}>Tentar novamente</Button>
      </div>
    </Conteiner>
  );
}
