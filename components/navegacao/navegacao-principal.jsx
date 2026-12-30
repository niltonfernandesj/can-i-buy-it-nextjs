"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  PiggyBank,
  Wallet,
  SlidersHorizontal,
  Tags,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MenuUsuario } from "@/components/navegacao/menu-usuario";

// Design §15.1 e §20.5 — dois grupos semânticos, sete destinos (Categorias
// entrou em Ajustes na Task 91; Investimentos, no M29).
//
// `labelCurto` é o nome na barra do celular. Sem ele, o destino fica no menu da
// engrenagem (Design §40.1).
export const GRUPO_DADOS = [
  { href: "/visao-mensal", label: "Visão mensal", labelCurto: "Mês", Icone: LayoutDashboard },
  { href: "/transacoes", label: "Transações", Icone: ArrowLeftRight },
  { href: "/projecao", label: "Projeção", labelCurto: "Projeção", Icone: TrendingUp },
  { href: "/investimentos", label: "Investimentos", labelCurto: "Investir", Icone: PiggyBank },
];

export const GRUPO_AJUSTES = [
  { href: "/contas", label: "Contas", Icone: Wallet },
  { href: "/categorias", label: "Categorias", Icone: Tags },
  { href: "/valores-padrao", label: "Valores padrão", Icone: SlidersHorizontal },
];

function classeLinkSidebar(ativo) {
  return cn(
    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium",
    ativo ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  );
}

function LinkSidebar({ href, label, Icone, ativo }) {
  return (
    <Link href={href} className={classeLinkSidebar(ativo)}>
      <Icone className="h-4 w-4" />
      {label}
    </Link>
  );
}

function BarraLateralDesktop({ pathname }) {
  return (
    <aside className="hidden flex-col gap-6 border-r bg-background p-4 md:fixed md:inset-y-0 md:left-0 md:flex md:w-56">
      <Link
        href="/lancamento"
        className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
      >
        <Plus className="h-4 w-4" />
        Nova transação
      </Link>

      {/* Design §15.2 — os seis destinos simultâneos, divisor entre grupos,
          sem rótulos de grupo (o agrupamento é só visual). */}
      <nav className="flex flex-col gap-1">
        {GRUPO_DADOS.map((d) => (
          <LinkSidebar key={d.href} {...d} ativo={pathname.startsWith(d.href)} />
        ))}
        <div className="my-2 border-t" aria-hidden="true" />
        {GRUPO_AJUSTES.map((d) => (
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
  const pathname = usePathname();

  return <BarraLateralDesktop pathname={pathname} />;
}
