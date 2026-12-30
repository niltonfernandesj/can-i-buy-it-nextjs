"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mascote } from "@/components/mascote";
import { DISPARO_PX, REPOUSO_PX, direcaoDoGesto, distanciaPuxada } from "@/lib/gesto-puxar";
import { cn } from "@/lib/utils";

const CELULAR = "(max-width: 767.98px)";
const TEMPO_FORA_MS = 60_000;
const DURACAO_MINIMA_MS = 800;
const DURACAO_AVISO_MS = 2600;
const LIMITE_CONEXAO_MS = 5000;
const SEM_INTERNET = "Sem internet. Os valores são da última atualização.";

const CLASSE_TRANSICAO =
  "duration-[280ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none";

// Quando o pedido do `refresh` falha, o Next recarrega a página inteira — sem
// rede, uma tela de erro. É provável logo que o iPhone reabre o app, e
// `navigator.onLine` só diz que há rede, não que ela responde (Design §37.3).
async function temConexao() {
  if (!navigator.onLine) return false;
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), LIMITE_CONEXAO_MS);
  try {
    const opcoes = { method: "HEAD", cache: "no-store", signal: controle.signal };
    return (await fetch("/manifest.webmanifest", opcoes)).ok;
  } catch {
    return false;
  } finally {
    clearTimeout(limite);
  }
}

// Uma versão nova do app recarrega a página, e o que está sendo digitado se
// perderia sem que a pessoa tenha pedido nada (Requisitos §3.30).
function emUso() {
  return Boolean(
    document.querySelector('[role="dialog"], [role="alertdialog"]') ||
      document.activeElement?.matches("input, textarea, select"),
  );
}

/**
 * Contêiner do conteúdo que, no celular, se atualiza ao ser puxado e ao voltar
 * do segundo plano (Requisitos §3.30, Design §37). Janelas e menus ficam em
 * portais, fora dele, então um toque ali não chega ao gesto.
 */
export function AtualizarAoPuxar({ className, children }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  // null | "gesto" | "automatico"
  const [origem, setOrigem] = useState(null);
  // Só depois de confirmada a conexão, quando os dados são de fato pedidos.
  const [pedido, setPedido] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [aviso, setAviso] = useState("");

  const raizRef = useRef(null);
  const vaoRef = useRef(null);
  const conteudoRef = useRef(null);
  const ocupadoRef = useRef(false);
  const inicioRef = useRef(0);

  // Escrita direta nos elementos: o dedo se move dezenas de vezes por segundo,
  // e renderizar a cada uma engasgaria a tela.
  const posicionar = useCallback((px, animado) => {
    const vao = vaoRef.current;
    const conteudo = conteudoRef.current;
    vao.style.transitionProperty = animado ? "height" : "none";
    conteudo.style.transitionProperty = animado ? "transform" : "none";
    vao.style.height = px ? `${px + 6}px` : "0px";
    vao.style.setProperty("--leque", Math.min(1, Math.max(0, (px - 20) / (DISPARO_PX - 20))));
    // Vazio, e não translateY(0): um transform mudaria a referência de
    // elementos fixos dentro da tela.
    conteudo.style.transform = px ? `translateY(${px}px)` : "";
  }, []);

  const atualizar = useCallback(
    async (nova) => {
      if (ocupadoRef.current) return;
      ocupadoRef.current = true;
      inicioRef.current = Date.now();
      setAviso("");
      setOrigem(nova);
      if (nova === "gesto") {
        posicionar(REPOUSO_PX, true);
        vaoRef.current.style.setProperty("--leque", 1);
      }

      if (await temConexao()) {
        setPedido(true);
        iniciar(() => router.refresh());
        return;
      }
      posicionar(0, true);
      setOrigem(null);
      ocupadoRef.current = false;
      if (nova === "gesto") setAviso(SEM_INTERNET);
    },
    [posicionar, router],
  );

  // Os dados chegaram: recolhe, respeitando a duração mínima da animação.
  useEffect(() => {
    if (!pedido || pendente) return;
    const falta = Math.max(0, DURACAO_MINIMA_MS - (Date.now() - inicioRef.current));
    const espera = setTimeout(() => {
      posicionar(0, true);
      setPedido(false);
      setOrigem(null);
      ocupadoRef.current = false;
    }, falta);
    return () => clearTimeout(espera);
  }, [pedido, pendente, posicionar]);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(""), DURACAO_AVISO_MS);
    return () => clearTimeout(espera);
  }, [aviso]);

  useEffect(() => {
    let escondidoEm = null;
    function aoMudar() {
      if (document.hidden) {
        escondidoEm = Date.now();
        return;
      }
      const fora = escondidoEm === null ? 0 : Date.now() - escondidoEm;
      escondidoEm = null;
      if (fora >= TEMPO_FORA_MS && window.matchMedia(CELULAR).matches && !emUso()) {
        atualizar("automatico");
      }
    }
    document.addEventListener("visibilitychange", aoMudar);
    return () => document.removeEventListener("visibilitychange", aoMudar);
  }, [atualizar]);

  // Ouvintes nativos: os do React são passivos, e o preventDefault não valeria.
  useEffect(() => {
    const raiz = raizRef.current;
    let gesto = null;

    function largar() {
      if (gesto?.direcao === "puxar") {
        posicionar(0, true);
        setPronto(false);
      }
      gesto = null;
    }

    function aoTocar(e) {
      if (e.touches.length > 1) return largar();
      if (ocupadoRef.current || !window.matchMedia(CELULAR).matches) return;
      const { clientX: x, clientY: y } = e.touches[0];
      gesto = { x, y, noTopo: window.scrollY <= 0, direcao: null, px: 0 };
    }

    function aoMover(e) {
      if (!gesto) return;
      const dx = e.touches[0].clientX - gesto.x;
      const dy = e.touches[0].clientY - gesto.y;
      gesto.direcao ??= direcaoDoGesto(dx, dy, gesto.noTopo);

      // Já no primeiro movimento, antes de haver direção: se o iPhone começa a
      // esticar a tela, os eventos seguintes deixam de ser canceláveis.
      const indecisoParaBaixo = gesto.direcao === null && gesto.noTopo && dy > 0;
      if ((gesto.direcao === "puxar" || indecisoParaBaixo) && e.cancelable) e.preventDefault();

      if (gesto.direcao === "puxar") {
        gesto.px = distanciaPuxada(dy);
        posicionar(gesto.px, false);
        setPronto(gesto.px >= DISPARO_PX);
      }
    }

    function aoSoltar(e) {
      if (gesto?.direcao !== "puxar") {
        gesto = null;
        return;
      }
      // Um puxão que termina de lado não pode também trocar de mês.
      e.stopPropagation();
      const disparou = gesto.px >= DISPARO_PX;
      largar();
      if (disparou) atualizar("gesto");
    }

    raiz.addEventListener("touchstart", aoTocar, { passive: true });
    raiz.addEventListener("touchmove", aoMover, { passive: false });
    raiz.addEventListener("touchend", aoSoltar);
    raiz.addEventListener("touchcancel", largar);
    return () => {
      raiz.removeEventListener("touchstart", aoTocar);
      raiz.removeEventListener("touchmove", aoMover);
      raiz.removeEventListener("touchend", aoSoltar);
      raiz.removeEventListener("touchcancel", largar);
    };
  }, [atualizar, posicionar]);

  const automatico = origem === "automatico";

  return (
    <div ref={raizRef} className={className}>
      <div className="relative">
        <div
          ref={vaoRef}
          data-mascote="gesto"
          style={{ height: 0 }}
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 overflow-hidden md:hidden",
            CLASSE_TRANSICAO,
          )}
        >
          <Mascote
            estado={origem === "gesto" ? "pulando" : pronto ? "pronto" : undefined}
            className="absolute bottom-0.5 left-1/2 -ml-6 w-12"
          />
        </div>
        <div ref={conteudoRef} className={CLASSE_TRANSICAO}>
          {children}
        </div>
      </div>

      {/* Fixo acima da barra: a tela não se mexe sozinha (Design §40.5). */}
      <div
        data-mascote="automatico"
        className={cn(
          "vidro pointer-events-none fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 z-[51] -ml-[22px] grid h-11 w-11 place-items-center rounded-full transition-[transform,opacity] md:hidden",
          CLASSE_TRANSICAO,
          automatico ? "opacity-100" : "translate-y-3.5 opacity-0",
        )}
      >
        <Mascote estado={automatico ? "pulando" : undefined} className="w-8" />
      </div>

      <div role="status" className="md:hidden">
        {origem && <span className="sr-only">Atualizando</span>}
        {aviso && (
          <p className="fixed inset-x-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[51] rounded-[14px] border border-borda-campo bg-realce px-4 py-3 text-[14px] leading-[1.4] duration-200 animate-in fade-in slide-in-from-bottom-3 motion-reduce:animate-none">
            {aviso}
          </p>
        )}
      </div>
    </div>
  );
}
