import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import {
  estaBloqueado,
  limparTentativas,
  normalizarEmail,
  registrarFalha,
} from "@/lib/tentativas";

// Ignora maiúsculas (Requisitos §3.32.3). A comparação final é feita aqui porque
// o `insensitive` do Prisma vira ILIKE, em que "%" e "_" são curingas: sem ela,
// "n%" entraria na conta de alguém, e fora do limite de tentativas do e-mail.
export async function buscarPorEmail(email) {
  const candidatos = await db.usuario.findMany({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  return candidatos.find((usuario) => normalizarEmail(usuario.email) === email);
}

export const authOptions = {
  session: {
    strategy: "jwt",
    // Explícito em vez de herdar o padrão de 30 dias do NextAuth (Design §17.5).
    // Sessões JWT não são revogáveis do lado do servidor — este valor é a única
    // forma de limitar quanto tempo um token vazado continua válido.
    maxAge: 60 * 60 * 24 * 7, // 7 dias
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = normalizarEmail(credentials.email);

        // Bloqueia antes de tocar no banco/bcrypt — nem a existência do email
        // nem a senha são verificadas enquanto a janela estiver ativa. O erro
        // devolvido ao usuário é o mesmo de "senha incorreta" (ver login/page.jsx),
        // então o bloqueio não confirma a existência da conta.
        if (estaBloqueado(email)) {
          return null;
        }

        const usuario = await buscarPorEmail(email);

        if (!usuario) {
          registrarFalha(email);
          return null;
        }

        const senhaValida = await bcrypt.compare(
          credentials.password,
          usuario.senhaHash
        );

        if (!senhaValida) {
          registrarFalha(email);
          return null;
        }

        limparTentativas(email);

        return {
          id: usuario.id,
          name: usuario.nome,
          email: usuario.email,
          ehAdmin: usuario.ehAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.ehAdmin = user.ehAdmin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.ehAdmin = token.ehAdmin;
      }
      return session;
    },
  },
};
