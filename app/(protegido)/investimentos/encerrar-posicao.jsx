"use client";

import { useState } from "react";
import { liquidarAtivo } from "@/lib/actions/investimentos";
import { hojeISO } from "@/lib/datas";
import { rotuloEncerramento } from "@/lib/ativos";
import { CLASSE_GRADE, CampoData, CampoDinheiro, Rodape } from "./campos";
import { useEnvio } from "./usar-envio";

// O valor recebido começa no líquido calculado: é o que a corretora deve ter
// pago, e só se corrige a diferença (Requisitos §3.13.2 e §3.29.4).
export function FormularioEncerrar({ ativo, vencido, rotuloVoltar, onVoltar, onFechar }) {
  const { acao, gerundio, campoData } = rotuloEncerramento(vencido);
  const { erro, carregando, enviar } = useEnvio(onFechar);
  const [data, setData] = useState(hojeISO());
  const [recebido, setRecebido] = useState(
    Math.round((ativo.liquido ?? ativo.valor ?? ativo.base) * 100),
  );
  const [remanescente, setRemanescente] = useState(0);

  function salvar(e) {
    enviar(e, () =>
      liquidarAtivo(ativo.id, {
        data,
        valor: recebido / 100,
        remanescente: remanescente / 100,
      }),
    );
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3.5">
      <div className={CLASSE_GRADE}>
        <CampoData
          id="encerrar-data"
          rotulo={campoData}
          // Investimento não é agendamento (Requisitos §3.13.5). O `max` é
          // conveniência: a autoridade é a Server Action.
          max={hojeISO()}
          value={data}
          onMudar={setData}
        />
        <CampoDinheiro
          id="encerrar-recebido"
          rotulo="Valor recebido"
          dica="O que caiu na conta, já sem IR e IOF."
          centavos={recebido}
          onMudar={setRecebido}
        />
        <CampoDinheiro
          id="encerrar-remanescente"
          rotulo="Saldo remanescente"
          inteira
          dica="Quanto continua aplicado. Zero encerra a posição."
          centavos={remanescente}
          onMudar={setRemanescente}
        />
      </div>
      <Rodape
        erro={erro}
        carregando={carregando}
        rotulo={acao}
        rotuloCarregando={`${gerundio}...`}
        rotuloVoltar={rotuloVoltar}
        onVoltar={onVoltar}
      />
    </form>
  );
}
