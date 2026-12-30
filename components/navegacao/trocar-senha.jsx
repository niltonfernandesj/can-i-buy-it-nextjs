"use client";

import { useState } from "react";
import { trocarSenha } from "@/lib/actions/usuarios";
import { Janela } from "@/components/janela";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_ROTULO,
} from "@/components/visao-mensal/formulario";

function CampoSenha({ id, rotulo, onMudar, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className={CLASSE_ROTULO}>
        {rotulo}
      </Label>
      <Input
        id={id}
        type="password"
        required
        className={CLASSE_CAMPO}
        onChange={(e) => onMudar(e.target.value)}
        {...props}
      />
    </div>
  );
}

function Formulario({ email, onFechar }) {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [repetida, setRepetida] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [trocada, setTrocada] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    if (nova !== repetida) {
      setErro("A nova senha e a repetição estão diferentes.");
      return;
    }
    setErro("");
    setCarregando(true);
    const resultado = await trocarSenha({ atual, nova });
    setCarregando(false);

    if (resultado?.error) setErro(resultado.error);
    else setTrocada(true);
  }

  if (trocada) {
    return (
      <>
        <p role="status" className="text-[15px]">
          Senha trocada. Use a nova no próximo login.
        </p>
        <div className="flex justify-end pt-1">
          <button type="button" autoFocus onClick={onFechar} className={CLASSE_BOTAO_PRINCIPAL}>
            Fechar
          </button>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3.5">
      {/* Diz ao gerenciador de senhas do aparelho de quem é a senha nova. */}
      <input type="text" autoComplete="username" value={email ?? ""} readOnly hidden />
      <CampoSenha
        id="senha-atual"
        rotulo="Senha atual"
        autoComplete="current-password"
        value={atual}
        onMudar={setAtual}
      />
      <CampoSenha
        id="senha-nova"
        rotulo="Nova senha (mínimo de 6 caracteres)"
        autoComplete="new-password"
        minLength={6}
        value={nova}
        onMudar={setNova}
      />
      <CampoSenha
        id="senha-repetida"
        rotulo="Repita a nova senha"
        autoComplete="new-password"
        minLength={6}
        value={repetida}
        onMudar={setRepetida}
      />
      {erro && (
        <p role="alert" className={CLASSE_ERRO}>
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onFechar}
          disabled={carregando}
          className={CLASSE_BOTAO_CANCELAR}
        >
          Cancelar
        </button>
        <button type="submit" disabled={carregando} className={CLASSE_BOTAO_PRINCIPAL}>
          {carregando ? "Trocando..." : "Trocar senha"}
        </button>
      </div>
    </form>
  );
}

export function TrocarSenha({ aberto, onMudar, email, aoDevolverFoco }) {
  return (
    <Dialog open={aberto} onOpenChange={onMudar}>
      <Janela titulo="Trocar senha" aoDevolverFoco={aoDevolverFoco}>
        <Formulario email={email} onFechar={() => onMudar(false)} />
      </Janela>
    </Dialog>
  );
}
