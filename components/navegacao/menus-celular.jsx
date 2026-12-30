"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { KeyRound, LogOut, Plus, Settings, User, Users } from "lucide-react";
import { GRUPO_AJUSTES, GRUPO_DADOS } from "@/components/navegacao/navegacao-principal";
import { TrocarSenha } from "@/components/navegacao/trocar-senha";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TOPO_PX, aoRolar, menuAberto } from "@/lib/recolher-menu";
import { cn } from "@/lib/utils";

// Navegação do celular (Requisitos §3.33, Design §40): barra flutuante embaixo
// e dois botões no topo, na linha do título de cada tela.
const BARRA = GRUPO_DADOS.filter((d) => d.labelCurto);
const CONFIGURACOES = [...GRUPO_DADOS.filter((d) => !d.labelCurto), ...GRUPO_AJUSTES];
const FAMILIAS = { href: "/usuarios", label: "Famílias", Icone: Users };

const CLASSE_TRANSICAO =
  "duration-[320ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none";

const CLASSE_BOTAO_TOPO = cn(
  "vidro pointer-events-auto grid h-11 w-11 place-items-center rounded-full text-foreground",
  CLASSE_FOCO,
);

// A divisória é um pseudo-elemento, recuada em relação ao realce do item.
const CLASSE_ITEM =
  "min-h-12 gap-3.5 rounded-[18px] px-3 text-[16px] before:absolute before:inset-x-3 before:top-0 before:h-px before:bg-vidro-item first:before:hidden focus:bg-vidro-item focus:text-foreground [&>svg]:size-5 [&>svg]:text-texto-secundario";

function Menu({ rotulo, Icone, marcado, align, botaoRef, aberto, onMudar, children }) {
  return (
    <DropdownMenu open={aberto} onOpenChange={onMudar}>
      <DropdownMenuTrigger
        ref={botaoRef}
        aria-label={rotulo}
        // `!`: a classe do vidro vem depois dos utilitários.
        className={cn(
          CLASSE_BOTAO_TOPO,
          "data-[state=open]:!bg-vidro-marcado",
          marcado && "!bg-vidro-marcado",
        )}
      >
        <Icone aria-hidden="true" className="h-[21px] w-[21px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        sideOffset={8}
        collisionPadding={12}
        className="vidro-menu w-[236px] rounded-[24px] border-0 p-1.5 text-foreground"
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// `aberto`: "configuracoes", "usuario" ou null. Um só estado para os dois: abrir
// um fecha o outro.
function BotoesDoTopo({ pathname, aberto, onMudar }) {
  const { data: session } = useSession();
  const [trocando, setTrocando] = useState(false);
  const botaoUsuario = useRef(null);
  const usuario = session?.user;
  const controle = (nome) => ({
    aberto: aberto === nome,
    // O que se fecha não pode levar junto o que acabou de abrir.
    onMudar: (abrir) => onMudar((atual) => (abrir ? nome : atual === nome ? null : atual)),
  });
  const configuracoes = usuario?.ehAdmin ? [...CONFIGURACOES, FAMILIAS] : CONFIGURACOES;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-between pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))] pt-[calc(8px+env(safe-area-inset-top))]">
      <Menu
        rotulo="Configurações"
        Icone={Settings}
        align="start"
        marcado={configuracoes.some((d) => pathname.startsWith(d.href))}
        {...controle("configuracoes")}
      >
        {configuracoes.map(({ href, label, Icone }) => (
          <DropdownMenuItem key={href} asChild className={CLASSE_ITEM}>
            <Link href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
              <Icone aria-hidden="true" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </Menu>

      <Menu
        rotulo="Usuário"
        Icone={User}
        align="end"
        botaoRef={botaoUsuario}
        {...controle("usuario")}
      >
        <DropdownMenuLabel className="px-3 pb-2 pt-2.5 leading-[1.4] [overflow-wrap:anywhere]">
          <span className="block text-[16px] font-semibold">{usuario?.name}</span>
          <span className="block text-[13px] font-normal text-texto-secundario">
            {usuario?.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuItem className={CLASSE_ITEM} onSelect={() => setTrocando(true)}>
          <KeyRound aria-hidden="true" />
          Trocar senha
        </DropdownMenuItem>
        <DropdownMenuItem
          className={CLASSE_ITEM}
          onSelect={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut aria-hidden="true" />
          Sair
        </DropdownMenuItem>
      </Menu>
      {/* Fora do menu: ao fechar, ele desmontaria a janela junto. */}
      <TrocarSenha
        aberto={trocando}
        onMudar={setTrocando}
        email={usuario?.email}
        aoDevolverFoco={() => botaoUsuario.current?.focus()}
      />
    </header>
  );
}

// Encolhida, a barra é o próprio item da tela atual, já sem os vizinhos: é o que
// permite animar de um estado ao outro. Ele vira o botão que a reabre.
function BarraInferior({ pathname, recolhida, onAbrir }) {
  const atual = BARRA.findIndex((d) => pathname.startsWith(d.href));
  const [ultima, setUltima] = useState(0);
  if (atual >= 0 && atual !== ultima) setUltima(atual);
  const visivel = atual >= 0 ? atual : ultima;

  return (
    <nav
      aria-label="Principal"
      // Só o foco do teclado: com o do toque, a barra abriria entre o dedo
      // encostar e soltar, e o toque cairia num link.
      onFocus={(e) => recolhida && e.target.matches(":focus-visible") && onAbrir()}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-end justify-between pb-[var(--folga-barra)] pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))]"
    >
      <div
        className={cn(
          "vidro pointer-events-auto relative flex overflow-hidden rounded-[30px] p-1 transition-[width,height]",
          CLASSE_TRANSICAO,
          recolhida ? "h-[46px] w-[46px]" : "h-[60px] w-[calc(100%-68px)]",
        )}
      >
        {atual >= 0 && (
          <span
            aria-hidden="true"
            style={{ transform: `translateX(${atual * 100}%)` }}
            className={cn(
              "absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] rounded-[26px] bg-vidro-item transition-[transform,opacity]",
              CLASSE_TRANSICAO,
              recolhida && "opacity-0",
            )}
          />
        )}
        {BARRA.map(({ href, labelCurto, Icone }, i) => {
          const reabre = recolhida && i === visivel;
          return (
            <Link
              key={href}
              href={href}
              role={reabre ? "button" : undefined}
              aria-label={reabre ? "Abrir menu" : undefined}
              aria-current={i === atual && !reabre ? "page" : undefined}
              onClick={(e) => {
                if (!reabre) return;
                e.preventDefault();
                onAbrir();
              }}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center rounded-[26px] transition-[flex-grow,opacity,visibility]",
                CLASSE_TRANSICAO,
                i === atual || reabre ? "text-foreground" : "text-texto-secundario",
                recolhida && !reabre && "invisible flex-[0_1_0%] opacity-0",
                CLASSE_FOCO,
                "focus-visible:outline-offset-[-3px]",
              )}
            >
              <Icone aria-hidden="true" className="h-[22px] w-[22px] flex-none" />
              <span
                className={cn(
                  "whitespace-nowrap text-[10.5px] font-medium leading-[13px] transition-[height,margin,opacity]",
                  CLASSE_TRANSICAO,
                  recolhida ? "h-0 opacity-0" : "mt-[3px] h-[13px]",
                )}
              >
                {labelCurto}
              </span>
            </Link>
          );
        })}
      </div>

      <Link
        href="/lancamento"
        aria-label="Nova transação"
        aria-current={pathname.startsWith("/lancamento") ? "page" : undefined}
        className={cn(
          "pointer-events-auto grid flex-none place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_28px_rgba(0,0,0,.42)] transition-[width,height] hover:bg-primary-hover",
          CLASSE_TRANSICAO,
          recolhida ? "h-[46px] w-[46px]" : "h-[60px] w-[60px]",
          CLASSE_FOCO,
        )}
      >
        <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={2.2} />
      </Link>
    </nav>
  );
}

// Renderiza só quando algo muda, e não a cada evento de rolagem.
function useRolagem(pathname) {
  const [rolou, setRolou] = useState(false);
  const [recolhida, setRecolhida] = useState(false);
  const menuRef = useRef(menuAberto());
  // Ao voltar para uma tela, o navegador restaura a rolagem sozinho, e isso não
  // pode encolher a barra: só conta depois de um gesto de quem usa.
  const houveGestoRef = useRef(false);

  const abrir = useCallback(() => {
    menuRef.current = menuAberto(window.scrollY);
    setRecolhida(false);
  }, []);

  useEffect(() => {
    houveGestoRef.current = false;
    abrir();
  }, [abrir, pathname]);

  useEffect(() => {
    function marcarGesto() {
      houveGestoRef.current = true;
    }
    function medir() {
      const maximo = document.documentElement.scrollHeight - window.innerHeight;
      menuRef.current = houveGestoRef.current
        ? aoRolar(menuRef.current, window.scrollY, maximo)
        : menuAberto(window.scrollY);
      setRecolhida(menuRef.current.recolhido);
      setRolou(window.scrollY > TOPO_PX);
    }
    medir();
    const gestos = ["touchstart", "wheel", "keydown"];
    gestos.forEach((g) => window.addEventListener(g, marcarGesto, { passive: true }));
    window.addEventListener("scroll", medir, { passive: true });
    return () => {
      gestos.forEach((g) => window.removeEventListener(g, marcarGesto));
      window.removeEventListener("scroll", medir);
    };
  }, []);

  return { rolou, recolhida, abrir };
}

export function MenusCelular() {
  const pathname = usePathname();
  const { rolou, recolhida, abrir } = useRolagem(pathname);
  const [menuDoTopo, setMenuDoTopo] = useState(null);

  return (
    <div className="md:hidden">
      {/* Só com a tela rolada: no topo, escureceria o título. */}
      <div
        aria-hidden="true"
        className={cn(
          "degrade-topo pointer-events-none fixed inset-x-0 top-0 z-40 h-[calc(72px+env(safe-area-inset-top))] transition-opacity",
          CLASSE_TRANSICAO,
          !rolou && "opacity-0",
        )}
      />
      <div
        aria-hidden="true"
        className="degrade-base pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[calc(92px+var(--folga-barra))]"
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 motion-reduce:transition-none",
          !menuDoTopo && "opacity-0",
        )}
      />
      <BotoesDoTopo pathname={pathname} aberto={menuDoTopo} onMudar={setMenuDoTopo} />
      <BarraInferior pathname={pathname} recolhida={recolhida} onAbrir={abrir} />
    </div>
  );
}
