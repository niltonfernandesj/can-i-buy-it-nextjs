"use client";

import { useState } from "react";
import { aportar, resgatar } from "@/lib/actions/investimentos";
import { formatarReais } from "@/lib/moeda";
import { hojeISO } from "@/lib/datas";
import { Janela } from "@/components/janela";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
  CLASSE_GRADE,
  CampoData,
  CampoDinheiro,
  CampoSelecao,
  CampoTexto,
  Rodape,
} from "./campos";
import { useEnvio } from "./usar-envio";

/**
 * Aporte e resgate são a mesma operação em sentidos opostos — mesmos campos,
 * mesma validação, só muda para onde o dinheiro vai. Um componente só,
 * parametrizado, em vez de dois arquivos quase idênticos.
 */
const OPERACOES = {
  aporte: {
    acao: aportar,
    titulo: (conta) => `Aportar em ${conta.nome}`,
    rotuloConta: "Sai de",
    submeter: "Aportar",
    submetendo: "Aportando...",
  },
  resgate: {
    acao: resgatar,
    titulo: (conta) => `Resgatar de ${conta.nome}`,
    rotuloConta: "Vai para",
    submeter: "Resgatar",
    submetendo: "Resgatando...",
  },
};

export const tituloDaOperacao = (operacao, conta) => OPERACOES[operacao].titulo(conta);

export function FormularioMovimentar({ operacao, conta, contasCorrentes, onFechar }) {
  const config = OPERACOES[operacao];
  const { erro, carregando, enviar } = useEnvio(onFechar);
  const [form, setForm] = useState({
    contaCorrenteId: contasCorrentes[0]?.id ?? "",
    data: hojeISO(),
    centavos: 0,
    descricao: "",
  });
  const mudar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  function salvar(e) {
    enviar(e, () =>
      config.acao({
        contaInvestimentoId: conta.id,
        contaCorrenteId: form.contaCorrenteId,
        valor: form.centavos / 100,
        data: form.data,
        descricao: form.descricao,
      }),
    );
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3.5">
      <div className={CLASSE_GRADE}>
        <CampoDinheiro
          id={`${operacao}-valor`}
          rotulo="Valor"
          dica={
            operacao === "resgate" && `Parado em ${conta.nome}: ${formatarReais(conta.emConta)}.`
          }
          centavos={form.centavos}
          onMudar={mudar("centavos")}
        />
        <CampoData
          id={`${operacao}-data`}
          rotulo="Data"
          // Investimento não é agendamento (Requisitos §3.13.5). O `max` é
          // conveniência: a autoridade é a Server Action.
          max={hojeISO()}
          value={form.data}
          onMudar={mudar("data")}
        />
        <CampoSelecao
          id={`${operacao}-conta`}
          rotulo={config.rotuloConta}
          inteira
          opcoes={contasCorrentes.map((c) => [c.id, c.nome])}
          valor={form.contaCorrenteId}
          onMudar={mudar("contaCorrenteId")}
        />
        <CampoTexto
          id={`${operacao}-descricao`}
          rotulo="Descrição (opcional)"
          inteira
          placeholder={config.titulo(conta)}
          value={form.descricao}
          onMudar={mudar("descricao")}
        />
      </div>
      <Rodape
        erro={erro}
        carregando={carregando}
        rotulo={config.submeter}
        rotuloCarregando={config.submetendo}
        onVoltar={onFechar}
      />
    </form>
  );
}

export function Aportar({ conta, contasCorrentes, className }) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger className={className}>Aportar</DialogTrigger>
      <Janela titulo={tituloDaOperacao("aporte", conta)}>
        <FormularioMovimentar
          operacao="aporte"
          conta={conta}
          contasCorrentes={contasCorrentes}
          onFechar={() => setAberto(false)}
        />
      </Janela>
    </Dialog>
  );
}
