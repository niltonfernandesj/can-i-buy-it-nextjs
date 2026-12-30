"use client";

import { useState } from "react";
import { Pencil, Plus, ShieldAlert } from "lucide-react";
import {
  criarFamilia,
  criarUsuario,
  editarUsuario,
  renomearFamilia,
} from "@/lib/actions/usuarios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useEnvio } from "../investimentos/usar-envio";

const NOTA_PROVISORIA = "Provisória: a pessoa cria a própria senha ao entrar.";

function Campo({ id, rotulo, onMudar, nota, ...props }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input
        id={id}
        onChange={(e) => onMudar(e.target.value)}
        aria-describedby={nota && `${id}-nota`}
        {...props}
      />
      {nota && (
        <p id={`${id}-nota`} className="text-[13px] text-texto-secundario">
          {nota}
        </p>
      )}
    </div>
  );
}

function CamposPessoa({ pessoa, onMudar }) {
  const mudar = (campo) => (valor) => onMudar({ ...pessoa, [campo]: valor });

  return (
    <>
      <Campo
        id="pessoa-nome"
        rotulo="Nome da pessoa"
        required
        value={pessoa.nome}
        onMudar={mudar("nome")}
      />
      <Campo
        id="pessoa-email"
        rotulo="Email"
        type="email"
        required
        autoComplete="off"
        value={pessoa.email}
        onMudar={mudar("email")}
      />
      <Campo
        id="pessoa-senha"
        rotulo="Senha (mínimo de 6 caracteres)"
        type="password"
        required
        minLength={6}
        // Sem isto, o navegador preenche com a senha do administrador.
        autoComplete="new-password"
        value={pessoa.senha}
        onMudar={mudar("senha")}
        nota={NOTA_PROVISORIA}
      />
    </>
  );
}

function Aviso({ familia }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-alerta-borda bg-alerta-fundo p-3 text-sm text-texto-alerta">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="min-w-0 [overflow-wrap:anywhere]">
        Esta pessoa vai ver e editar todos os dados da família{" "}
        {familia ? <strong>{familia}</strong> : "nova"}, e nada das outras.
      </p>
    </div>
  );
}

function Formulario({ acao, rotulo, rotuloCarregando, onFechar, children }) {
  const { erro, carregando, enviar } = useEnvio(onFechar);

  return (
    <form onSubmit={(e) => enviar(e, acao)} className="flex flex-col gap-4">
      {children}
      {erro && (
        <p role="alert" className="text-sm text-texto-alerta">
          {erro}
        </p>
      )}
      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="outline" onClick={onFechar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={carregando}>
          {carregando ? rotuloCarregando : rotulo}
        </Button>
      </DialogFooter>
    </form>
  );
}

const PESSOA_VAZIA = { nome: "", email: "", senha: "" };

function NovaFamilia({ onFechar }) {
  const [nome, setNome] = useState("");
  const [pessoa, setPessoa] = useState(PESSOA_VAZIA);

  return (
    <Formulario
      acao={() => criarFamilia({ nome, pessoa })}
      rotulo="Criar família"
      rotuloCarregando="Criando..."
      onFechar={onFechar}
    >
      <Campo
        id="familia-nome"
        rotulo="Nome da família"
        required
        value={nome}
        onMudar={setNome}
      />
      <CamposPessoa pessoa={pessoa} onMudar={setPessoa} />
      <Aviso familia={nome.trim()} />
    </Formulario>
  );
}

function AdicionarPessoa({ familia, onFechar }) {
  const [pessoa, setPessoa] = useState(PESSOA_VAZIA);

  return (
    <Formulario
      acao={() => criarUsuario({ ...pessoa, familiaId: familia.id })}
      rotulo="Adicionar"
      rotuloCarregando="Adicionando..."
      onFechar={onFechar}
    >
      <CamposPessoa pessoa={pessoa} onMudar={setPessoa} />
      <Aviso familia={familia.nome} />
    </Formulario>
  );
}

function RenomearFamilia({ familia, onFechar }) {
  const [nome, setNome] = useState(familia.nome);

  return (
    <Formulario
      acao={() => renomearFamilia(familia.id, nome)}
      rotulo="Salvar"
      rotuloCarregando="Salvando..."
      onFechar={onFechar}
    >
      <Campo
        id="familia-nome"
        rotulo="Nome da família"
        required
        value={nome}
        onMudar={setNome}
      />
    </Formulario>
  );
}

function EditarPessoa({ pessoa, ehVoce, onFechar }) {
  const [nome, setNome] = useState(pessoa.nome);
  const [senha, setSenha] = useState("");

  return (
    <Formulario
      acao={() => editarUsuario(pessoa.id, { nome, senha: senha || undefined })}
      rotulo="Salvar"
      rotuloCarregando="Salvando..."
      onFechar={onFechar}
    >
      <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{pessoa.email}</p>
      <Campo id="edit-nome" rotulo="Nome" required value={nome} onMudar={setNome} />
      <Campo
        id="edit-senha"
        rotulo="Nova senha"
        type="password"
        minLength={6}
        autoComplete="new-password"
        placeholder="Em branco, mantém a atual"
        value={senha}
        onMudar={setSenha}
        nota={ehVoce ? undefined : NOTA_PROVISORIA}
      />
    </Formulario>
  );
}

const JANELAS = {
  novaFamilia: { titulo: "Nova família", Conteudo: NovaFamilia },
  adicionarPessoa: { titulo: "Adicionar pessoa", Conteudo: AdicionarPessoa },
  renomearFamilia: { titulo: "Renomear família", Conteudo: RenomearFamilia },
  editarPessoa: { titulo: "Editar pessoa", Conteudo: EditarPessoa },
};

function LinhaPessoa({ pessoa, ehVoce, onEditar }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 text-sm">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
          <span className="min-w-0 [overflow-wrap:anywhere]">{pessoa.nome}</span>
          {pessoa.ehAdmin && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
              Administrador
            </span>
          )}
          {ehVoce && <span className="text-xs font-normal text-muted-foreground">(você)</span>}
        </p>
        <p className="truncate text-xs text-muted-foreground">{pessoa.email}</p>
      </div>
      <Button size="sm" variant="outline" aria-label={`Editar ${pessoa.nome}`} onClick={onEditar}>
        Editar
      </Button>
    </div>
  );
}

export function FamiliasClient({ familias, usuarioAtualId }) {
  // { tipo, familia?, pessoa? }. Continua preenchida depois de fechar, para o
  // conteúdo não sumir antes da animação de saída.
  const [janela, setJanela] = useState(null);
  const [aberta, setAberta] = useState(false);
  const abrir = (nova) => {
    setJanela(nova);
    setAberta(true);
  };
  const { titulo, Conteudo } = JANELAS[janela?.tipo] ?? {};

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button onClick={() => abrir({ tipo: "novaFamilia" })}>
          <Plus className="h-4 w-4" />
          Nova família
        </Button>
      </div>

      {familias.map((familia) => (
        <Card key={familia.id} role="group" aria-label={`Família ${familia.nome}`}>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="min-w-0 text-base leading-snug [overflow-wrap:anywhere]">
              {familia.nome}
            </CardTitle>
            <button
              type="button"
              onClick={() => abrir({ tipo: "renomearFamilia", familia })}
              aria-label={`Renomear ${familia.nome}`}
              title="Renomear"
              className="shrink-0 rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col divide-y divide-border">
              {familia.usuarios.map((pessoa) => (
                <LinhaPessoa
                  key={pessoa.id}
                  pessoa={pessoa}
                  ehVoce={pessoa.id === usuarioAtualId}
                  onEditar={() =>
                    abrir({ tipo: "editarPessoa", pessoa, ehVoce: pessoa.id === usuarioAtualId })
                  }
                />
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => abrir({ tipo: "adicionarPessoa", familia })}
            >
              <Plus className="h-4 w-4" />
              Adicionar pessoa
            </Button>
          </CardContent>
        </Card>
      ))}

      <Dialog open={aberta} onOpenChange={setAberta}>
        <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
          </DialogHeader>
          {Conteudo && <Conteudo {...janela} onFechar={() => setAberta(false)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
