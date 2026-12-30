"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { CampoSenha } from "@/components/painel-marca/campo-senha";
import {
  CLASSE_BOTAO,
  CLASSE_CAMPO,
  CLASSE_COM_ERRO,
  CLASSE_ERRO,
  CLASSE_FORMULARIO,
  CLASSE_ROTULO,
} from "@/components/painel-marca/formulario";
import { PainelMarca } from "@/components/painel-marca/painel-marca";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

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

    // `carregando` continua até a próxima tela abrir. Pelo primeiro acesso, que
    // manda para a Visão mensal quem não tem nada a fazer lá: o contrário
    // mostraria o esqueleto do app antes do assistente (Design §43.2).
    router.push("/primeiro-acesso");
    router.refresh();
  }

  const classeCampo = cn(CLASSE_CAMPO, erro && CLASSE_COM_ERRO);

  return (
    <PainelMarca
      titulo="Pode Comprá?"
      frase="Bora ver se dá."
      senhaVisivel={senhaVisivel}
      pulando={carregando}
    >
      <form onSubmit={handleSubmit} className={CLASSE_FORMULARIO}>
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
          <CampoSenha
            id="senha"
            visivel={senhaVisivel}
            aoAlternar={() => setSenhaVisivel((visivel) => !visivel)}
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            aria-invalid={!!erro}
            aria-describedby={erro ? "erro-login" : undefined}
            className={classeCampo}
          />
        </div>
        {erro && (
          <p id="erro-login" role="alert" className={CLASSE_ERRO}>
            {erro}
          </p>
        )}
        <button
          type="submit"
          disabled={carregando}
          className={CLASSE_BOTAO}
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
