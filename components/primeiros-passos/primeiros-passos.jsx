"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, ChevronRight, ListChecks } from "lucide-react";
import { Janela } from "@/components/janela";
import { LinkNavegacao } from "@/components/navegacao/navegacao-imediata";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
  CLASSE_BLOCO,
  CLASSE_FOCO,
  CLASSE_LINHA,
  CLASSE_TITULO,
  IconeTitulo,
  Seta,
} from "@/components/visao-mensal/bloco";
import { dispensarPassos, registrarInstalacao } from "@/lib/actions/primeiro-acesso";
import { contarPassos, COOKIE_RECOLHIDO } from "@/lib/primeiro-acesso";
import { cn } from "@/lib/utils";

const TITULO = "Primeiros passos";
const UM_ANO = 60 * 60 * 24 * 365; // em segundos

const PASSOS = {
  receita: {
    titulo: "Cadastrar seus rendimentos recorrentes",
    detalhe: "Sem isso, não dá para calcular o disponível",
    feito: "Rendimentos recorrentes",
    href: "/valores-padrao",
  },
  gastos: {
    titulo: "Cadastrar seus gastos recorrentes",
    detalhe: "Aluguel, energia, internet",
    feito: "Gastos recorrentes",
    href: "/valores-padrao",
  },
  lancamento: {
    titulo: "Lançar o primeiro gasto",
    detalhe: "No botão +, sempre que gastar",
    feito: "Primeiro gasto lançado",
    href: "/lancamento",
  },
};

const INSTRUCOES = {
  iphone: [
    "Toque em Compartilhar. Se não estiver à vista, abra antes o menu do navegador.",
    "Role a lista e escolha “Adicionar à Tela de Início”.",
    "Toque em Adicionar e abra o app pelo ícone novo. Na primeira vez, ele pede o login.",
  ],
  android: [
    "Abra o menu do navegador, no canto da tela.",
    "Escolha “Adicionar à tela inicial” ou “Instalar app”.",
    "Confirme e abra o app pelo ícone novo.",
  ],
};

const CLASSE_PASSO = cn(CLASSE_LINHA, "min-h-[60px] gap-3.5 py-2");

function ConteudoPasso({ titulo, detalhe }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="h-[22px] w-[22px] flex-none rounded-full border-2 border-circulo-pendente"
      />
      <span className="min-w-0 flex-1 font-medium leading-[1.3]">
        {titulo}
        <span className="mt-0.5 block text-[13px] font-normal text-texto-secundario">
          {detalhe}
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="h-[18px] w-[18px] flex-none text-muted-foreground"
      />
    </>
  );
}

function PassoFeito({ children }) {
  return (
    <p className="flex min-h-10 items-center gap-3.5 text-texto-secundario">
      <span
        aria-hidden="true"
        className="grid h-[22px] w-[22px] flex-none place-items-center rounded-full bg-circulo-feito text-entrada"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
      <span>
        <span className="sr-only">Feito: </span>
        {children}
      </span>
    </p>
  );
}

// O item da tela inicial muda a contagem e o fim da lista conforme a largura.
function PorLargura({ celular, computador }) {
  if (celular === computador) return celular;
  return (
    <>
      <span className="md:hidden">{celular}</span>
      <span className="max-md:hidden">{computador}</span>
    </>
  );
}

const contagem = ({ prontos, total }) => `${prontos} de ${total}`;
const rotuloDoBotao = ({ completo }) => (completo ? "Fechar" : "Dispensar");

function PassoTelaInicial() {
  // Lido ao abrir: o servidor não sabe qual é o aparelho.
  const [aparelho, setAparelho] = useState("iphone");

  return (
    <Dialog
      onOpenChange={(aberta) =>
        aberta && setAparelho(/android/i.test(navigator.userAgent) ? "android" : "iphone")
      }
    >
      <DialogTrigger className={CLASSE_PASSO}>
        <ConteudoPasso
          titulo="Colocar o app na tela inicial"
          detalhe="Abre direto, como os outros aplicativos"
        />
      </DialogTrigger>
      <Janela titulo="Colocar o app na tela inicial">
        <ol className="flex flex-col gap-3.5">
          {INSTRUCOES[aparelho].map((instrucao, i) => (
            <li key={instrucao} className="flex gap-3">
              <span
                aria-hidden="true"
                className="grid h-7 w-7 flex-none place-items-center rounded-full bg-realce text-[14px] font-semibold"
              >
                {i + 1}
              </span>
              <span className="pt-0.5">{instrucao}</span>
            </li>
          ))}
        </ol>
      </Janela>
    </Dialog>
  );
}

// Recolher numa tela vale nas outras (Requisitos §3.36.4). O servidor lê o cookie
// e já entrega o bloco no estado certo; esta variável cobre as telas que o Next
// guardou antes da mudança.
let recolhidoAqui = null;
const ouvintes = new Set();

function assinar(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

function recolher(valor) {
  recolhidoAqui = valor;
  document.cookie = `${COOKIE_RECOLHIDO}=1; path=/; samesite=lax; max-age=${valor ? UM_ANO : 0}`;
  ouvintes.forEach((avisar) => avisar());
}

const useRecolhido = (doServidor) =>
  useSyncExternalStore(
    assinar,
    () => recolhidoAqui ?? doServidor,
    () => doServidor,
  );

const NO_CELULAR = "(max-width: 767px)";

// Se há um ícone na tela inicial, o navegador não informa. Só se foi aberto por ele.
const abertoPeloIcone = () =>
  window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

/**
 * O que deixa o app pronto para usar (Requisitos §3.36.4, Design §43.6). Recebe o
 * que `carregarPassos` devolve. O item da tela inicial só existe no celular, e é
 * o CSS que decide: no servidor, a largura ainda não é conhecida.
 */
export function PrimeirosPassos({ feitos, instalado: jaInstalado, recolhido: doServidor }) {
  const recolhido = useRecolhido(doServidor);
  const [instalado, setInstalado] = useState(jaInstalado);
  const [dispensado, setDispensado] = useState(false);

  useEffect(() => {
    if (jaInstalado || !abertoPeloIcone() || !window.matchMedia(NO_CELULAR).matches) return;
    setInstalado(true);
    registrarInstalacao().catch(() => {});
  }, [jaInstalado]);

  async function dispensar() {
    setDispensado(true);
    try {
      await dispensarPassos();
    } catch {
      setDispensado(false);
    }
  }

  if (dispensado) return null;

  const { celular, computador } = contarPassos(feitos, instalado);

  return (
    <section aria-label={TITULO} className={CLASSE_BLOCO}>
      <h2 className={CLASSE_TITULO}>
        <button
          type="button"
          aria-expanded={!recolhido}
          onClick={() => recolher(!recolhido)}
          className={cn("flex min-h-11 w-full items-center gap-3 rounded-[10px] text-left", CLASSE_FOCO)}
        >
          <span className="min-w-0 flex-1">
            <IconeTitulo Icone={ListChecks} cor="text-texto-secundario" />
            {TITULO}
          </span>
          <span className="whitespace-nowrap text-[13px] font-normal tabular-nums text-texto-secundario">
            <PorLargura celular={contagem(celular)} computador={contagem(computador)} />
          </span>
          <Seta aberta={!recolhido} />
        </button>
      </h2>
      {!recolhido && (
        <div className="border-t pt-1.5">
          <ul>
            <li>
              <PassoFeito>Conta bancária</PassoFeito>
            </li>
            {Object.keys(PASSOS).map((chave) => (
              <li key={chave}>
                {feitos[chave] ? (
                  <PassoFeito>{PASSOS[chave].feito}</PassoFeito>
                ) : (
                  <LinkNavegacao href={PASSOS[chave].href} className={CLASSE_PASSO}>
                    <ConteudoPasso {...PASSOS[chave]} />
                  </LinkNavegacao>
                )}
              </li>
            ))}
            <li className="md:hidden">
              {instalado ? <PassoFeito>App na tela inicial</PassoFeito> : <PassoTelaInicial />}
            </li>
          </ul>
          {computador.completo && (
            <p className={cn("pb-1 pt-3 font-medium", !celular.completo && "max-md:hidden")}>
              Tudo pronto!
              <span className="mt-0.5 block text-[14px] font-normal text-texto-secundario">
                Agora é só lançar os gastos do dia a dia.
              </span>
            </p>
          )}
          <button
            type="button"
            onClick={dispensar}
            className={cn(
              "min-h-11 rounded-[10px] text-[14px] text-texto-secundario transition-colors hover:text-foreground",
              CLASSE_FOCO,
            )}
          >
            <PorLargura celular={rotuloDoBotao(celular)} computador={rotuloDoBotao(computador)} />
          </button>
        </div>
      )}
    </section>
  );
}
