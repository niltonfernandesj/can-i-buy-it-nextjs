"use client";

import { useRef, useState } from "react";
import { ArrowUpFromLine, MoreHorizontal, Plus } from "lucide-react";
import { registrarMovimento } from "@/lib/actions/investimentos";
import { formatarReais } from "@/lib/moeda";
import { hojeISO } from "@/lib/datas";
import { MOTIVOS_POR_NATUREZA, ROTULO_MOTIVO, ROTULO_NATUREZA } from "@/lib/ativos";
import { cn } from "@/lib/utils";
import { CLASSE_LINHA_MENU, Janela } from "@/components/janela";
import { CLASSE_BOTAO_CANCELAR } from "@/components/visao-mensal/formulario";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CLASSE_GRADE,
  CampoData,
  CampoDinheiro,
  CampoOpcoes,
  CampoTexto,
  Rodape,
} from "./campos";
import { FormularioMovimentar, tituloDaOperacao } from "./movimentar-conta";
import { useEnvio } from "./usar-envio";

const ACOES = [
  { modo: "resgate", rotulo: "Resgatar para a conta corrente", Icone: ArrowUpFromLine },
  { modo: "movimento", rotulo: "Registrar movimento", Icone: Plus },
];

const CLASSE_GATILHO = cn(CLASSE_BOTAO_CANCELAR, "w-11 flex-none place-items-center px-0");

function FormularioMovimento({ conta, onFechar }) {
  const { erro, carregando, enviar } = useEnvio(onFechar);
  const [form, setForm] = useState({
    natureza: "CREDITO",
    motivo: "CUPOM",
    data: hojeISO(),
    centavos: 0,
    descricao: "",
  });
  const mudar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  // Trocar a natureza pode invalidar o motivo — cai no primeiro da natureza
  // nova em vez de deixar uma combinação que a action recusaria.
  function selecionarNatureza(natureza) {
    const permitidos = MOTIVOS_POR_NATUREZA[natureza];
    setForm((f) => ({
      ...f,
      natureza,
      motivo: permitidos.includes(f.motivo) ? f.motivo : permitidos[0],
    }));
  }

  function salvar(e) {
    enviar(e, () =>
      registrarMovimento({
        contaId: conta.id,
        natureza: form.natureza,
        motivo: form.motivo,
        data: form.data,
        valor: form.centavos / 100,
        descricao: form.descricao,
      }),
    );
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3.5">
      <div className={CLASSE_GRADE}>
        <CampoOpcoes
          rotulo="Natureza"
          opcoes={Object.entries(ROTULO_NATUREZA)}
          valor={form.natureza}
          onMudar={selecionarNatureza}
        />
        {/* Restrito pela natureza: cupom só entra, taxa e corretagem só saem,
            ajuste serve aos dois (Requisitos §3.13.3). */}
        <CampoOpcoes
          rotulo="Motivo"
          opcoes={MOTIVOS_POR_NATUREZA[form.natureza].map((v) => [v, ROTULO_MOTIVO[v]])}
          valor={form.motivo}
          onMudar={mudar("motivo")}
        />
        <CampoDinheiro
          id="movimento-valor"
          rotulo="Valor"
          dica={`Parado em ${conta.nome}: ${formatarReais(conta.emConta)}.`}
          centavos={form.centavos}
          onMudar={mudar("centavos")}
        />
        <CampoData
          id="movimento-data"
          rotulo="Data"
          // Investimento não é agendamento (Requisitos §3.13.5). O `max` é
          // conveniência: a autoridade é a Server Action.
          max={hojeISO()}
          value={form.data}
          onMudar={mudar("data")}
        />
        <CampoTexto
          id="movimento-descricao"
          rotulo="Descrição (opcional)"
          inteira
          placeholder="Ex.: cupom 1º semestre"
          value={form.descricao}
          onMudar={mudar("descricao")}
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

/**
 * O menu de mais ações da conta. Guarda o que é raro: resgate acontece no
 * vencimento ou numa necessidade, e cupom e taxa duas vezes por ano por posição
 * — precisam ser acháveis, não rápidos (Requisitos §3.14.4).
 *
 * No celular o menu é uma janela da base, e a ação troca o conteúdo dela; no
 * computador, um menu suspenso. Dois botões, escolhidos por classe (Design
 * §36.3).
 */
export function MenuDaConta({ conta, contasCorrentes }) {
  const [aberto, setAberto] = useState(false);
  // Separado de `aberto` para o conteúdo não sumir durante a animação de saída.
  const [modo, setModo] = useState("menu");
  const gatilhos = [useRef(null), useRef(null)];

  function abrir(novoModo) {
    setModo(novoModo);
    setAberto(true);
  }
  const fechar = () => setAberto(false);

  const rotulo = `Mais ações em ${conta.nome}`;
  const titulo = {
    menu: conta.nome,
    resgate: tituloDaOperacao("resgate", conta),
    movimento: `Registrar movimento em ${conta.nome}`,
  }[modo];

  return (
    <>
      <button
        ref={gatilhos[0]}
        type="button"
        aria-label={rotulo}
        aria-haspopup="dialog"
        onClick={() => abrir("menu")}
        className={cn(CLASSE_GATILHO, "grid md:hidden")}
      >
        <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger
          ref={gatilhos[1]}
          aria-label={rotulo}
          className={cn(CLASSE_GATILHO, "hidden md:grid")}
        >
          <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-[12px] border-borda-campo">
          {ACOES.map((acao) => (
            <DropdownMenuItem
              key={acao.modo}
              onSelect={() => abrir(acao.modo)}
              className="min-h-11 gap-3 rounded-[8px] px-3 text-[14px]"
            >
              <acao.Icone aria-hidden="true" className="text-texto-secundario" />
              {acao.rotulo}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <Janela
          titulo={titulo}
          // Um dos dois está oculto, e focá-lo não tem efeito.
          aoDevolverFoco={() => gatilhos.forEach((g) => g.current?.focus())}
        >
          {modo === "menu" && (
            <div>
              {ACOES.map((acao) => (
                <button
                  key={acao.modo}
                  type="button"
                  onClick={() => setModo(acao.modo)}
                  className={CLASSE_LINHA_MENU}
                >
                  <acao.Icone
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-[18px] w-[18px] flex-none text-texto-secundario"
                  />
                  {acao.rotulo}
                </button>
              ))}
            </div>
          )}
          {modo === "resgate" && (
            <FormularioMovimentar
              operacao="resgate"
              conta={conta}
              contasCorrentes={contasCorrentes}
              onFechar={fechar}
            />
          )}
          {modo === "movimento" && <FormularioMovimento conta={conta} onFechar={fechar} />}
        </Janela>
      </Dialog>
    </>
  );
}
