import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized: ({ token, req }) => {
      if (!token) return false;
      if (req.nextUrl.pathname.startsWith("/usuarios")) {
        return token.ehAdmin === true;
      }
      return true;
    },
  },
});

export const config = {
  // manifest.webmanifest, apple-touch-icon e icon-* precisam ficar de fora da
  // proteção (Design §19.3): protegidos, o navegador recebe um redirecionamento
  // para /login com corpo HTML no lugar do arquivo, e a instalação na tela
  // inicial falha **em silêncio**, sem erro visível. Liberar é seguro — são
  // arquivos estáticos, sem dado algum do usuário.
  //
  // TEMPORÁRIO (teste de conexão MCP): api/mcp-teste tem autenticação própria,
  // por token. O $ libera só o caminho exato. .well-known sai da proteção para
  // o cliente MCP receber 404 na descoberta de OAuth, e não o HTML do login.
  matcher: [
    "/((?!api/mcp-teste$|\\.well-known/|api/auth|login|_next/static|_next/image|favicon.ico|manifest.webmanifest|apple-touch-icon|icon-).*)",
  ],
};
