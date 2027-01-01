"use client";

import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  PiggyBank,
  Wallet,
  SlidersHorizontal,
  Tags,
  Plus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MenuUsuario } from "@/components/navegacao/menu-usuario";
import { LinkNavegacao, useCaminho } from "@/components/navegacao/navegacao-imediata";

// Os mesmos dois grupos nas duas larguras (Design §40.7): este é a barra do
// celular, onde vale o `labelCurto`, e o começo da barra lateral.
export const GRUPO_DADOS = [
  { href: "/visao-mensal", label: "Visão mensal", labelCurto: "Mês", Icone: LayoutDashboard },
  { href: "/projecao", label: "Projeção", labelCurto: "Projeção", Icone: TrendingUp },
  { href: "/investimentos", label: "Investimentos", labelCurto: "Investir", Icone: PiggyBank },
];

// Depois da divisória na barra lateral e, no celular, no menu da engrenagem.
const GRUPO_AJUSTES = [
  { href: "/transacoes", label: "Transações", Icone: ArrowLeftRight },
  { href: "/contas", label: "Contas", Icone: Wallet },
  { href: "/categorias", label: "Categorias", Icone: Tags },
  { href: "/valores-padrao", label: "Valores padrão", Icone: SlidersHorizontal },
  { href: "/usuarios", label: "Famílias", Icone: Users, soAdmin: true },
];

export function destinosDeAjustes(usuario) {
  return GRUPO_AJUSTES.filter((d) => !d.soAdmin || usuario?.ehAdmin);
}

function classeLinkSidebar(ativo) {
  return cn(
    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium",
    ativo ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  );
}

function LinkSidebar({ href, label, Icone, ativo }) {
  return (
    <LinkNavegacao href={href} className={classeLinkSidebar(ativo)}>
      <Icone className="h-4 w-4" />
      {label}
    </LinkNavegacao>
  );
}

function BarraLateralDesktop({ pathname }) {
  const { data: session } = useSession();

  return (
    <aside className="hidden flex-col gap-6 border-r bg-background p-4 md:fixed md:inset-y-0 md:left-0 md:flex md:w-56">
      <LinkNavegacao
        href="/lancamento"
        className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
      >
        <Plus className="h-4 w-4" />
        Nova transação
      </LinkNavegacao>

      {/* Design §15.2 — todos os destinos simultâneos, divisor entre grupos,
          sem rótulos de grupo (o agrupamento é só visual). */}
      <nav className="flex flex-col gap-1">
        {GRUPO_DADOS.map((d) => (
          <LinkSidebar key={d.href} {...d} ativo={pathname.startsWith(d.href)} />
        ))}
        <div className="my-2 border-t" aria-hidden="true" />
        {destinosDeAjustes(session?.user).map((d) => (
          <LinkSidebar key={d.href} {...d} ativo={pathname.startsWith(d.href)} />
        ))}
      </nav>

      <div className="mt-auto">
        <MenuUsuario />
      </div>
    </aside>
  );
}

export function NavegacaoPrincipal() {
  const pathname = useCaminho();

  return <BarraLateralDesktop pathname={pathname} />;
}
