"use client";

import { useState } from "react";
import { registrarAtivo } from "@/lib/actions/investimentos";
import { formatarReais } from "@/lib/moeda";
import { hojeISO } from "@/lib/datas";
import {
  ROTULO_ESTRATEGIA,
  ROTULO_PRODUTO,
  ROTULO_INDEXADOR,
  DICA_TAXA,
  INDEXADORES_POR_ESTRATEGIA,
} from "@/lib/ativos";
import { Janela } from "@/components/janela";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
  CLASSE_GRADE,
  CampoData,
  CampoDinheiro,
  CampoOpcoes,
  CampoSelecao,
  CampoTexto,
  Rodape,
} from "./campos";
import { useEnvio } from "./usar-envio";

function FormularioAtivo({ conta, onFechar }) {
  const { erro, carregando, enviar } = useEnvio(onFechar);
  const [form, setForm] = useState({
    estrategia: "POS_FIXADO",
    defasagemMeses: "2",
    produto: "CDB",
    emissor: "",
    indexador: "PERCENTUAL_CDI",
    taxa: "",
    dataAquisicao: hojeISO(),
    vencimento: "",
    centavos: 0,
  });
  const mudar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  // Trocar a estratégia pode invalidar o indexador escolhido — cai no primeiro
  // da estratégia nova em vez de deixar uma combinação que a action recusaria.
  function selecionarEstrategia(estrategia) {
    const permitidos = INDEXADORES_POR_ESTRATEGIA[estrategia];
    setForm((f) => ({
      ...f,
      estrategia,
      indexador: permitidos.includes(f.indexador) ? f.indexador : permitidos[0],
    }));
  }

  function salvar(e) {
    enviar(e, () =>
      registrarAtivo({
        contaId: conta.id,
        estrategia: form.estrategia,
        defasagemMeses: form.defasagemMeses,
        produto: form.produto,
        emissor: form.emissor,
        indexador: form.indexador,
        taxa: form.taxa.replace(",", "."),
        dataAquisicao: form.dataAquisicao,
        vencimento: form.vencimento,
        valorAquisicao: form.centavos / 100,
      }),
    );
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3.5">
      <div className={CLASSE_GRADE}>
        <CampoOpcoes
          rotulo="Estratégia"
          opcoes={Object.entries(ROTULO_ESTRATEGIA)}
          valor={form.estrategia}
          onMudar={selecionarEstrategia}
        />
        <CampoTexto
          id="ativo-emissor"
          rotulo="Emissor"
          required
          value={form.emissor}
          onMudar={mudar("emissor")}
        />
        <CampoSelecao
          id="ativo-produto"
          rotulo="Produto"
          opcoes={Object.entries(ROTULO_PRODUTO)}
          valor={form.produto}
          onMudar={mudar("produto")}
        />
        {/* Restrito pela estratégia (Requisitos §3.13.2) — a lista muda junto,
            em vez de oferecer combinação que a action recusa. */}
        <CampoSelecao
          id="ativo-indexador"
          rotulo="Indexador"
          metade
          opcoes={INDEXADORES_POR_ESTRATEGIA[form.estrategia].map((v) => [v, ROTULO_INDEXADOR[v]])}
          valor={form.indexador}
          onMudar={mudar("indexador")}
        />
        {/* O número muda de sentido com o indexador — 110 é fração em "% do
            CDI" e spread em "CDI +". */}
        <CampoTexto
          id="ativo-taxa"
          rotulo="Taxa"
          metade
          dica={DICA_TAXA[form.indexador]}
          required
          inputMode="decimal"
          value={form.taxa}
          onMudar={mudar("taxa")}
        />
        {/* Só na inflação: nos demais indexadores o campo existe no banco com
            o padrão e é ignorado (Requisitos §3.23.3). */}
        {form.estrategia === "INFLACAO" && (
          <CampoTexto
            id="ativo-defasagem"
            rotulo="Defasagem do índice (meses)"
            inteira
            dica="Quantos meses o índice atrasa. A corretora costuma chamar de “M-2”."
            required
            inputMode="numeric"
            value={form.defasagemMeses}
            onMudar={(v) => mudar("defasagemMeses")(v.replace(/\D/g, "").slice(0, 2))}
          />
        )}
        <CampoDinheiro
          id="ativo-valor"
          rotulo="Valor aplicado"
          inteira
          dica={`Parado em ${conta.nome}: ${formatarReais(conta.emConta)}.`}
          centavos={form.centavos}
          onMudar={mudar("centavos")}
        />
        <CampoData
          id="ativo-aquisicao"
          rotulo="Data de aquisição"
          // Só a aquisição. O vencimento, logo abaixo, NÃO recebe `max`: é a
          // data em que o título vence e precisa ser futura.
          max={hojeISO()}
          value={form.dataAquisicao}
          onMudar={mudar("dataAquisicao")}
        />
        <CampoData
          id="ativo-vencimento"
          rotulo="Vencimento"
          value={form.vencimento}
          onMudar={mudar("vencimento")}
        />
      </div>
      <Rodape
        erro={erro}
        carregando={carregando}
        rotulo="Registrar"
        rotuloCarregando="Registrando..."
        onVoltar={onFechar}
      />
    </form>
  );
}

export function RegistrarAtivo({ conta, className }) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger className={className}>Registrar ativo</DialogTrigger>
      <Janela titulo={`Registrar ativo em ${conta.nome}`}>
        <FormularioAtivo conta={conta} onFechar={() => setAberto(false)} />
      </Janela>
    </Dialog>
  );
}
