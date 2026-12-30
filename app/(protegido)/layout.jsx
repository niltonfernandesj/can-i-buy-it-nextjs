import { MenusCelular } from "@/components/navegacao/menus-celular";
import { NavegacaoPrincipal } from "@/components/navegacao/navegacao-principal";
import { AtualizarAoPuxar } from "@/components/atualizar-ao-puxar";

export default function ProtegidoLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <NavegacaoPrincipal />
      <MenusCelular />
      {/* No fim, espaço para o último controle não ficar sob a barra, que sobe
          com o inset do sistema. Em cima não: os botões do topo dividem a
          linha com o título de cada tela (Design §40.2). */}
      <AtualizarAoPuxar
        className="flex-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] md:pb-0 md:pl-56 md:pt-0"
      >
        {children}
      </AtualizarAoPuxar>
    </div>
  );
}
