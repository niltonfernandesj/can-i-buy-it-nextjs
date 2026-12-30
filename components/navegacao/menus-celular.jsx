"use client";

import { useEffect, useRef, useState } from "react";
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

function Menu({ rotulo, Icone, marcado, align, botaoRef, onAbrir, children }) {
  return (
    <DropdownMenu onOpenChange={onAbrir}>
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

function BotoesDoTopo({ pathname, onAbrir }) {
  const { data: session } = useSession();
  const [trocando, setTrocando] = useState(false);
  const botaoUsuario = useRef(null);
  const usuario = session?.user;
  const configuracoes = usuario?.ehAdmin ? [...CONFIGURACOES, FAMILIAS] : CONFIGURACOES;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-between pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))] pt-[calc(8px+env(safe-area-inset-top))]">
      <Menu
        rotulo="Configurações"
        Icone={Settings}
        align="start"
        marcado={configuracoes.some((d) => pathname.startsWith(d.href))}
        onAbrir={onAbrir}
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
        onAbrir={onAbrir}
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

function BarraInferior({ pathname }) {
  const atual = BARRA.findIndex((d) => pathname.startsWith(d.href));

  return (
    <nav
      aria-label="Principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-end justify-between gap-2 pb-[calc(12px+env(safe-area-inset-bottom))] pl-[calc(12px+env(safe-area-inset-left))] pr-[calc(12px+env(safe-area-inset-right))]"
    >
      <div className="vidro pointer-events-auto relative flex h-[60px] flex-1 rounded-[30px] p-1">
        {atual >= 0 && (
          <span
            aria-hidden="true"
            style={{ transform: `translateX(${atual * 100}%)` }}
            className={cn(
              "absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] rounded-[26px] bg-vidro-item transition-transform",
              CLASSE_TRANSICAO,
            )}
          />
        )}
        {BARRA.map(({ href, labelCurto, Icone }, i) => (
          <Link
            key={href}
            href={href}
            aria-current={i === atual ? "page" : undefined}
            className={cn(
              "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[26px]",
              i === atual ? "text-foreground" : "text-texto-secundario",
              CLASSE_FOCO,
            )}
          >
            <Icone aria-hidden="true" className="h-[22px] w-[22px]" />
            <span className="text-[10.5px] font-medium leading-[13px]">{labelCurto}</span>
          </Link>
        ))}
      </div>

      <Link
        href="/lancamento"
        aria-label="Nova transação"
        aria-current={pathname.startsWith("/lancamento") ? "page" : undefined}
        className={cn(
          "pointer-events-auto grid h-[60px] w-[60px] flex-none place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_28px_rgba(0,0,0,.42)] hover:bg-primary-hover",
          CLASSE_FOCO,
        )}
      >
        <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={2.2} />
      </Link>
    </nav>
  );
}

function useRolou() {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const medir = () => setRolou(window.scrollY > 8);
    medir();
    window.addEventListener("scroll", medir, { passive: true });
    return () => window.removeEventListener("scroll", medir);
  }, []);
  return rolou;
}

export function MenusCelular() {
  const pathname = usePathname();
  const rolou = useRolou();
  const [menuAberto, setMenuAberto] = useState(false);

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
        className="degrade-base pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[calc(104px+env(safe-area-inset-bottom))]"
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 motion-reduce:transition-none",
          !menuAberto && "opacity-0",
        )}
      />
      <BotoesDoTopo pathname={pathname} onAbrir={setMenuAberto} />
      <BarraInferior pathname={pathname} />
    </div>
  );
}
