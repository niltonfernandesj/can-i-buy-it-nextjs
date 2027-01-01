import { MenusCelular } from "@/components/navegacao/menus-celular";
import { NavegacaoPrincipal } from "@/components/navegacao/navegacao-principal";
import { ConteudoDaRota, NavegacaoImediata } from "@/components/navegacao/navegacao-imediata";
import { AtualizarAoPuxar } from "@/components/atualizar-ao-puxar";
import { acessoDaPagina } from "@/lib/sessao";

export default async function ProtegidoLayout({ children }) {
  // As páginas também conferem, mas depois do esqueleto: o desvio para o primeiro
  // acesso chegaria no meio da tela, e no iPhone o Next quebra (Design §43.2). A
  // consulta é a mesma da página, feita uma vez só.
  await acessoDaPagina();

  return (
    <NavegacaoImediata>
      <div className="flex min-h-screen flex-col md:flex-row">
        <NavegacaoPrincipal />
        <MenusCelular />
        {/* No fim, espaço para o último controle não ficar sob a barra. Em cima
            não: os botões do topo dividem a linha com o título de cada tela
            (Design §40.2). */}
        <AtualizarAoPuxar
          className="flex-1 pb-[calc(92px+var(--folga-barra))] pt-[env(safe-area-inset-top)] md:pb-0 md:pl-56 md:pt-0"
        >
          <ConteudoDaRota>{children}</ConteudoDaRota>
        </AtualizarAoPuxar>
      </div>
    </NavegacaoImediata>
  );
}
