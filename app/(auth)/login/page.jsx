"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";
import { PainelMarca } from "@/components/painel-marca/painel-marca";
import { Input } from "@/components/ui/input";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import {
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO,
  CLASSE_ERRO,
} from "@/components/visao-mensal/formulario";
import { cn } from "@/lib/utils";

const CLASSE_ALTURA = "h-[52px] rounded-[14px]";
const CLASSE_ROTULO = "text-[14px] text-texto-secundario";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    const resultado = await signIn("credentials", {
      email,
      password: senha,
      redirect: false,
    });

    if (resultado?.error) {
      setCarregando(false);
      setErro("Email ou senha inválidos.");
      return;
    }

    // `carregando` continua até a Visão mensal abrir.
    router.push("/visao-mensal");
    router.refresh();
  }

  const classeCampo = cn(CLASSE_CAMPO, CLASSE_ALTURA, "px-3.5", erro && "border-texto-alerta");
  const IconeSenha = senhaVisivel ? EyeOff : Eye;

  return (
    <PainelMarca
      titulo="Pode Comprá?"
      frase="Bora ver se dá."
      senhaVisivel={senhaVisivel}
      pulando={carregando}
    >
      <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3.5 md:max-w-[380px]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className={CLASSE_ROTULO}>
            Email
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!erro}
            aria-describedby={erro ? "erro-login" : undefined}
            className={classeCampo}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="senha" className={CLASSE_ROTULO}>
            Senha
          </label>
          <div className="relative">
            <Input
              id="senha"
              type={senhaVisivel ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              aria-invalid={!!erro}
              aria-describedby={erro ? "erro-login" : undefined}
              className={cn(classeCampo, "pr-[54px]")}
            />
            <button
              type="button"
              aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
              // Mantém o foco no campo, para o teclado não fechar.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setSenhaVisivel((visivel) => !visivel)}
              className={cn(
                "absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-[11px] text-texto-secundario transition-colors hover:text-foreground",
                CLASSE_FOCO,
              )}
            >
              <IconeSenha className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          </div>
        </div>
        {erro && (
          <p id="erro-login" role="alert" className={CLASSE_ERRO}>
            {erro}
          </p>
        )}
        <button
          type="submit"
          disabled={carregando}
          className={cn(CLASSE_BOTAO_PRINCIPAL, CLASSE_ALTURA, "mt-1 text-base")}
        >
          {carregando ? "Entrando..." : "Entrar"}
        </button>
        <p className="mt-1 text-center text-[14px] text-texto-secundario">
          Esqueceu a senha? Fale com o administrador.
        </p>
      </form>
    </PainelMarca>
  );
}
