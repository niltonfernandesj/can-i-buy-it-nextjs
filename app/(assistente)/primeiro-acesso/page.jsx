import { redirect } from "next/navigation";
import { etapaInicial, etapasDoAcesso, limparRascunho } from "@/lib/primeiro-acesso";
import { obterAcesso } from "@/lib/sessao";
import { Assistente } from "./assistente";

export default async function PrimeiroAcessoPage() {
  // obterAcesso, e não acessoDaPagina: ela mandaria de volta para cá.
  const acesso = await obterAcesso();
  if (!acesso) redirect("/login");
  const { db, usuario } = acesso;

  const { senhaProvisoria } = usuario;
  const assistentePendente = !usuario.assistenteConcluidoEm;
  const etapas = etapasDoAcesso({
    senhaProvisoria,
    assistentePendente,
    familiaTemConta: assistentePendente && (await db.conta.count()) > 0,
  });
  if (etapas.length === 0) redirect("/visao-mensal");

  const { assistenteRascunho, familia } = await db.usuario.findUniqueOrThrow({
    where: { id: usuario.id },
    select: { assistenteRascunho: true, familia: { select: { nome: true } } },
  });
  const rascunho = limparRascunho(assistenteRascunho);

  return (
    <Assistente
      nome={usuario.nome.trim().split(/\s+/)[0]}
      email={usuario.email}
      familia={familia.nome}
      etapas={etapas}
      inicio={etapaInicial(etapas, { senhaProvisoria, rascunho })}
      comSenha={!senhaProvisoria}
      rascunho={rascunho}
    />
  );
}
