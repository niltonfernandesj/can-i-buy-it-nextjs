"use client";

import { useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { KeyRound, User, LogOut } from "lucide-react";
import { TrocarSenha } from "@/components/navegacao/trocar-senha";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Só no computador; no celular, o menu está em menus-celular.jsx.
export function MenuUsuario() {
  const { data: session } = useSession();
  const [trocando, setTrocando] = useState(false);
  const botao = useRef(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={botao}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <User className="h-4 w-4" />
          {session?.user?.name ?? "Usuário"}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel className="font-normal text-muted-foreground">
            {session?.user?.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setTrocando(true)}>
            <KeyRound className="h-4 w-4" />
            Trocar senha
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="h-4 w-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Fora do menu: ao fechar, ele desmontaria a janela junto. */}
      <TrocarSenha
        aberto={trocando}
        onMudar={setTrocando}
        email={session?.user?.email}
        aoDevolverFoco={() => botao.current?.focus()}
      />
    </>
  );
}
