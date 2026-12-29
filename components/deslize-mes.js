"use client";

import { useRef } from "react";

// Arraste lateral para trocar de mês no celular, comum à Visão mensal e a
// Transações.

const LIMIAR_SWIPE_PX = 50;
const BREAKPOINT_MD_PX = 768;

export function useSwipeMes(mesAnterior, mesSeguinte) {
  const toqueInicial = useRef(null);

  function onTouchStart(e) {
    const t = e.touches[0];
    toqueInicial.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e) {
    if (!toqueInicial.current || window.innerWidth >= BREAKPOINT_MD_PX) {
      toqueInicial.current = null;
      return;
    }
    const t = e.changedTouches[0];
    const deltaX = t.clientX - toqueInicial.current.x;
    const deltaY = t.clientY - toqueInicial.current.y;
    toqueInicial.current = null;

    if (
      Math.abs(deltaX) <= Math.abs(deltaY) ||
      Math.abs(deltaX) < LIMIAR_SWIPE_PX
    )
      return;

    if (deltaX < 0) mesSeguinte();
    else mesAnterior();
  }

  return { onTouchStart, onTouchEnd };
}

export function classeAnimacaoSwipe(direcao) {
  if (direcao === "proxima")
    return "animate-in fade-in slide-in-from-right-8 duration-200";
  if (direcao === "anterior")
    return "animate-in fade-in slide-in-from-left-8 duration-200";
  return "";
}
