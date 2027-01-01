"use client";

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import InvestimentosLoading from "@/app/(protegido)/investimentos/loading";
import ProjecaoLoading from "@/app/(protegido)/projecao/loading";
import TransacoesLoading from "@/app/(protegido)/transacoes/loading";
import VisaoMensalLoading from "@/app/(protegido)/visao-mensal/loading";
import { EsqueletoAjustes } from "@/components/navegacao/esqueleto-ajustes";
import { useDemorou } from "@/components/use-demorou";

// Sem `loading.jsx` nas telas de ajustes (Design §44).
const ESQUELETOS = {
  "/visao-mensal": <VisaoMensalLoading />,
  "/projecao": <ProjecaoLoading />,
  "/investimentos": <InvestimentosLoading />,
  "/transacoes": <TransacoesLoading />,
  "/contas": <EsqueletoAjustes titulo="Contas" linhas={[1, 1, 1]} />,
  "/categorias": <EsqueletoAjustes titulo="Categorias" linhas={[7]} />,
  "/valores-padrao": <EsqueletoAjustes titulo="Valores padrão" linhas={[1, 4]} />,
  "/usuarios": <EsqueletoAjustes titulo="Famílias" linhas={[2, 2]} estreito />,
  "/lancamento": <EsqueletoAjustes titulo="Lançamento" linhas={[7]} estreito />,
};

const Contexto = createContext(null);

/**
 * Faz a navegação responder no toque (Requisitos §3.37, Design §44). O Next só
 * troca a URL quando o servidor responde, a menos que a rota esteja
 * pré-carregada, e isso se perde em cinco minutos ou a cada gravação.
 */
export function NavegacaoImediata({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendente, iniciar] = useTransition();
  const [destino, setDestino] = useState(null);

  const irPara = useCallback(
    (href) => {
      // Fora da transição: dentro dela, só apareceria no fim.
      setDestino(href.split("?")[0]);
      iniciar(() => router.push(href));
    },
    [router],
  );

  const caminho = pendente ? destino : pathname;
  const valor = useMemo(() => ({ caminho, pendente, irPara }), [caminho, pendente, irPara]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** O caminho que a tela mostra: o destino desde o toque, e depois o da URL. */
export const useCaminho = () => useContext(Contexto).caminho;

/** O conteúdo da rota ou, se o destino demora, o esqueleto dele. */
export function ConteudoDaRota({ children }) {
  const { caminho, pendente } = useContext(Contexto);
  const esqueleto = useDemorou(pendente) && pendente ? ESQUELETOS[caminho] : null;
  const trocou = Boolean(esqueleto);

  useLayoutEffect(() => {
    if (trocou) window.scrollTo(0, 0);
  }, [trocou]);

  return (
    <div aria-busy={pendente}>
      {esqueleto}
      {/* Escondido, e não desmontado: se a navegação falhar, ele volta como estava. */}
      <div hidden={trocou}>{children}</div>
    </div>
  );
}

const cliqueComum = (e) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** O `Link` do Next, para as telas de dentro do app. */
export const LinkNavegacao = forwardRef(function LinkNavegacao({ href, onClick, ...props }, ref) {
  const { irPara } = useContext(Contexto);

  function aoClicar(e) {
    onClick?.(e);
    if (e.defaultPrevented || !cliqueComum(e)) return;
    if (href === window.location.pathname + window.location.search) return;
    e.preventDefault();
    irPara(href);
  }

  return <Link ref={ref} href={href} onClick={aoClicar} {...props} />;
});
