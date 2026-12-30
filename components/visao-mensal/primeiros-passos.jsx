"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, ListChecks } from "lucide-react";
import { Janela } from "@/components/janela";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Bloco, CLASSE_FOCO, CLASSE_LINHA } from "@/components/visao-mensal/bloco";
import { dispensarPassos } from "@/lib/actions/primeiro-acesso";
import { resumirPassos } from "@/lib/primeiro-acesso";
import { cn } from "@/lib/utils";

const PASSOS = {
  receita: {
    titulo: "Cadastrar seus rendimentos recorrentes",
    detalhe: "Sem isso, não dá para calcular o disponível",
    href: "/valores-padrao",
  },
  cartao: {
    titulo: "Cadastrar o cartão de crédito",
    detalhe: "O fechamento define em que fatura cai cada compra",
    href: "/contas",
  },
  gastos: {
    titulo: "Cadastrar seus gastos recorrentes",
    detalhe: "Aluguel, energia, internet",
    href: "/valores-padrao",
  },
  lancamento: {
    titulo: "Lançar o primeiro gasto",
    detalhe: "No botão +, sempre que gastar",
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

function PassoTelaInicial() {
  // Lido ao abrir: o servidor não sabe qual é o aparelho.
  const [aparelho, setAparelho] = useState("iphone");

  return (
    <Dialog
      onOpenChange={(aberta) =>
        aberta && setAparelho(/android/i.test(navigator.userAgent) ? "android" : "iphone")
      }
    >
      <DialogTrigger className={cn(CLASSE_PASSO, "md:hidden")}>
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

/**
 * O que falta para o app ficar pronto (Requisitos §3.36.4, Design §43.6).
 * `feitos` vem do servidor. O item da tela inicial só existe no celular, e é o
 * CSS que decide: no servidor, a largura ainda não é conhecida.
 */
export function PrimeirosPassos({ feitos }) {
  const [instalado, setInstalado] = useState(false);
  const [dispensado, setDispensado] = useState(false);

  useEffect(() => {
    setInstalado(
      window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
    );
  }, []);

  const { faltam, noCelular, noComputador } = resumirPassos(feitos, instalado);
  const completo = faltam.length === 0 && instalado;

  // Tudo feito, no app instalado: não volta nem ao abrir pelo navegador.
  useEffect(() => {
    if (completo) dispensarPassos().catch(() => {});
  }, [completo]);

  async function dispensar() {
    setDispensado(true);
    try {
      await dispensarPassos();
    } catch {
      setDispensado(false);
    }
  }

  if (completo || dispensado) return null;

  return (
    <div className={cn(faltam.length === 0 && "md:hidden")}>
      <Bloco
        titulo="Primeiros passos"
        Icone={ListChecks}
        corIcone="text-texto-secundario"
        resumo={
          <>
            <span className="md:hidden">{noCelular}</span>
            <span className="max-md:hidden">{noComputador}</span>
          </>
        }
      >
        {faltam.map((chave) => (
          <Link key={chave} href={PASSOS[chave].href} className={CLASSE_PASSO}>
            <ConteudoPasso {...PASSOS[chave]} />
          </Link>
        ))}
        {!instalado && <PassoTelaInicial />}
        <button
          type="button"
          onClick={dispensar}
          className={cn(
            "min-h-11 rounded-[10px] text-[14px] text-texto-secundario transition-colors hover:text-foreground",
            CLASSE_FOCO,
          )}
        >
          Dispensar
        </button>
      </Bloco>
    </div>
  );
}
