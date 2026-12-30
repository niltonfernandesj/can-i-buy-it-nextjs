"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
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
 */
export function PainelMarca({ titulo, frase, senhaVisivel, pulando, children }) {
  const [emFoco, setEmFoco] = useState(null);
  const [recolhida, setRecolhida] = useState(false);
  const espera = useRef();

  useEffect(() => () => clearTimeout(espera.current), []);

  function aoFocar({ target }) {
    if (!ehCampo(target)) return;
    clearTimeout(espera.current);
    setEmFoco(target.autocomplete.endsWith("password") ? "senha" : "outro");
    setRecolhida(true);
  }

  // O topo só volta depois de uma espera: antes dela, o botão mudaria de lugar
  // entre o toque e o clique (Design §42.3).
  function aoSair({ target }) {
    if (!ehCampo(target)) return;
    setEmFoco(null);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => setRecolhida(false), 250);
  }

  return (
    <main
      className={cn(
        estilos.tela,
        recolhida && estilos.recolhida,
        emFoco === "senha" && !senhaVisivel && estilos.semOlhar,
        pulando && estilos.pulando,
      )}
    >
      <div className={estilos.marca}>
        <h1 className={estilos.nome}>{titulo}</h1>
        <p className={estilos.frase}>{frase}</p>
        <div className={estilos.mascote}>
          <div className={estilos.corpo}>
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

      <div className={estilos.painel} onFocus={aoFocar} onBlur={aoSair}>
        {children}
      </div>
    </main>
  );
}
