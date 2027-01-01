"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { cn } from "@/lib/utils";
import { focarSemRolar } from "./focar-sem-rolar";
// Importadas, e não em public/: lá, o middleware as redirecionaria para o login
// (Design §42.1).
import mascote from "./mascote.webp";
import olhosFechados from "./olhos-fechados.webp";
import estilos from "./painel-marca.module.css";

const ehCampo = (alvo) => alvo.matches("input:not([type=checkbox])");

/**
 * Área verde com o mascote e, ao lado ou abaixo, o painel com o formulário
 * (Design §42 e §43.5). Com um campo em foco, no celular, a área encolhe; com um
 * campo de senha oculto em foco, o mascote fecha os olhos.
 *
 * Só no primeiro acesso: `formato` ("abertura", "etapa" ou "fim"), `progresso`
 * ({ etapa, total }), `aoVoltar` e `chave`, que muda a cada etapa.
 */
export function PainelMarca({
  titulo,
  frase,
  senhaVisivel,
  pulando,
  formato,
  progresso,
  aoVoltar,
  chave,
  children,
}) {
  const [emFoco, setEmFoco] = useState(null);
  const [recolhida, setRecolhida] = useState(false);
  const [pulo, setPulo] = useState(false);
  const espera = useRef();
  const cancelarFoco = useRef(() => {});
  const nome = useRef();
  const chaveAnterior = useRef(chave);

  useEffect(
    () => () => {
      clearTimeout(espera.current);
      cancelarFoco.current();
    },
    [],
  );

  // Etapa nova: um pulo, e o foco no título, para o leitor de tela anunciá-la. O
  // campo que estava em foco sai da tela sem avisar, então a área volta aqui.
  useEffect(() => {
    if (chaveAnterior.current === chave) return;
    chaveAnterior.current = chave;
    clearTimeout(espera.current);
    setEmFoco(null);
    setRecolhida(false);
    setPulo(true);
    window.scrollTo(0, 0);
    nome.current.focus({ preventScroll: true });
  }, [chave]);

  function aoFocar({ target }) {
    if (!ehCampo(target)) return;
    clearTimeout(espera.current);
    setEmFoco(target.autocomplete.endsWith("password") ? "senha" : "outro");
    setRecolhida(true);
    cancelarFoco.current();
    cancelarFoco.current = focarSemRolar(target);
  }

  // O topo só volta depois de uma espera: antes dela, o botão mudaria de lugar
  // entre o toque e o clique (Design §42.3).
  function aoSair({ target }) {
    if (!ehCampo(target)) return;
    cancelarFoco.current();
    setEmFoco(null);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => setRecolhida(false), 250);
  }

  return (
    <main
      className={cn(
        estilos.tela,
        estilos[formato],
        recolhida && estilos.recolhida,
        emFoco === "senha" && !senhaVisivel && estilos.semOlhar,
        pulo && estilos.pulo,
        pulando && estilos.pulando,
      )}
    >
      <div className={estilos.marca}>
        {aoVoltar && (
          <button
            type="button"
            aria-label="Voltar"
            onClick={aoVoltar}
            className={cn(estilos.voltar, CLASSE_FOCO)}
          >
            <ArrowLeft className="h-[22px] w-[22px]" aria-hidden="true" />
          </button>
        )}
        {progresso && (
          <div
            role="img"
            aria-label={`Etapa ${progresso.etapa} de ${progresso.total}`}
            className={estilos.progresso}
          >
            {Array.from({ length: progresso.total }, (_, i) => (
              <span key={i} className={cn(i < progresso.etapa && estilos.feita)} />
            ))}
          </div>
        )}
        <h1 ref={nome} tabIndex={-1} className={cn(estilos.nome, "outline-none")}>
          {titulo}
        </h1>
        <p className={estilos.frase}>{frase}</p>
        <div className={estilos.mascote}>
          <div className={estilos.corpo} onAnimationEnd={() => setPulo(false)}>
            <Image src={mascote} alt="" priority unoptimized />
            <Image
              src={olhosFechados}
              alt=""
              priority
              unoptimized
              className={estilos.olhosFechados}
            />
          </div>
        </div>
      </div>

      {children && (
        <div className={estilos.painel} onFocus={aoFocar} onBlur={aoSair}>
          {children}
        </div>
      )}
    </main>
  );
}
