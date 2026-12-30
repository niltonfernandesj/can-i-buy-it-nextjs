"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { buscarPorEmail } from "@/lib/auth";
import { CATEGORIAS_INICIAIS } from "@/lib/categorias";
import { db } from "@/lib/db";
import { obterAcesso } from "@/lib/sessao";
import {
  estaBloqueado,
  limparTentativas,
  normalizarEmail,
  registrarFalha,
} from "@/lib/tentativas";

const SENHA_MIN_CARACTERES = 6;
const ERRO_SENHA_CURTA = `A senha deve ter pelo menos ${SENHA_MIN_CARACTERES} caracteres.`;

// Verificação em três camadas (spec-02 §17.2) — esta é a que realmente protege,
// já que Server Actions são endpoints HTTP invocáveis diretamente.
async function exigirAdmin() {
  // Do banco, e não do token: quem deixou de ser administrador perde o poder na hora.
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };
  if (!acesso.usuario.ehAdmin) {
    return { error: "Apenas administradores podem gerenciar famílias." };
  }
  return { usuario: acesso.usuario };
}

// editarUsuario só expõe nome e senha (spec-02 §17.2) — sem campo de email nem
// de ehAdmin, as travas contra auto-bloqueio ("não alterar o próprio email",
// "não remover o próprio ehAdmin") ficam garantidas pela própria assinatura,
// sem precisar de validação especial para o caso "editando a si mesmo".
function validarNomeSenha({ nome, senha }, { senhaObrigatoria }) {
  if (!nome?.trim()) {
    return { erro: "Informe o nome." };
  }

  if (senhaObrigatoria && !senha) {
    return { erro: "Informe a senha." };
  }

  if (senha && senha.length < SENHA_MIN_CARACTERES) {
    return { erro: ERRO_SENHA_CURTA };
  }

  return { valores: { nome: nome.trim(), senha: senha || null } };
}

const ERRO_EMAIL_REPETIDO = "Já existe um usuário cadastrado com este email.";

// Dados de uma pessoa nova, prontos para gravar, ou `erro`.
async function prepararPessoa({ nome, email, senha }) {
  if (!email?.trim()) {
    return { erro: "Informe o email." };
  }

  const { erro, valores } = validarNomeSenha({ nome, senha }, { senhaObrigatoria: true });
  if (erro) {
    return { erro };
  }

  // O índice único diferencia maiúsculas, e o login não: sem esta busca, dois
  // cadastros disputariam o mesmo e-mail.
  const normalizado = normalizarEmail(email);
  if (await buscarPorEmail(normalizado)) {
    return { erro: ERRO_EMAIL_REPETIDO };
  }

  return {
    pessoa: {
      nome: valores.nome,
      email: normalizado,
      senhaHash: await bcrypt.hash(valores.senha, 10),
      senhaProvisoria: true,
    },
  };
}

export async function criarUsuario({ familiaId, ...dados }) {
  const { error } = await exigirAdmin();
  if (error) {
    return { error };
  }

  const familia =
    typeof familiaId === "string" && (await db.familia.findUnique({ where: { id: familiaId } }));
  if (!familia) {
    return { error: "Família não encontrada." };
  }

  const { erro, pessoa } = await prepararPessoa(dados);
  if (erro) {
    return { error: erro };
  }

  try {
    await db.usuario.create({ data: { ...pessoa, familiaId } });
  } catch (err) {
    if (err.code === "P2002") {
      return { error: ERRO_EMAIL_REPETIDO };
    }
    throw err;
  }

  revalidatePath("/usuarios");
  return { success: true };
}

// Família, categorias e primeira pessoa numa transação: um e-mail repetido não
// pode deixar uma família vazia para trás (Design §39.6).
export async function criarFamilia({ nome, pessoa: dados }) {
  const { error } = await exigirAdmin();
  if (error) {
    return { error };
  }

  if (!nome?.trim()) {
    return { error: "Informe o nome da família." };
  }

  const { erro, pessoa } = await prepararPessoa(dados ?? {});
  if (erro) {
    return { error: erro };
  }

  try {
    await db.$transaction(async (tx) => {
      const { id: familiaId } = await tx.familia.create({ data: { nome: nome.trim() } });
      // As telas ordenam por `criadoEm`: um milissegundo entre elas fixa a ordem.
      const agora = Date.now();
      await tx.categoria.createMany({
        data: CATEGORIAS_INICIAIS.map((categoria, i) => ({
          ...categoria,
          familiaId,
          criadoEm: new Date(agora + i),
        })),
      });
      await tx.usuario.create({ data: { ...pessoa, familiaId } });
    });
  } catch (err) {
    if (err.code === "P2002") {
      return { error: ERRO_EMAIL_REPETIDO };
    }
    throw err;
  }

  revalidatePath("/usuarios");
  return { success: true };
}

export async function renomearFamilia(id, nome) {
  const { error } = await exigirAdmin();
  if (error) {
    return { error };
  }

  if (!nome?.trim()) {
    return { error: "Informe o nome da família." };
  }

  try {
    await db.familia.update({ where: { id }, data: { nome: nome.trim() } });
  } catch (err) {
    if (err.code === "P2025") {
      return { error: "Família não encontrada." };
    }
    throw err;
  }

  revalidatePath("/usuarios");
  return { success: true };
}

export async function editarUsuario(id, { nome, senha }) {
  const { error, usuario } = await exigirAdmin();
  if (error) {
    return { error };
  }

  const { erro, valores } = validarNomeSenha({ nome, senha }, { senhaObrigatoria: false });
  if (erro) {
    return { error: erro };
  }

  const dados = { nome: valores.nome };
  if (valores.senha) {
    dados.senhaHash = await bcrypt.hash(valores.senha, 10);
    // A senha que outra pessoa escolheu só serve para entrar (Design §43.4).
    dados.senhaProvisoria = id !== usuario.id;
  }

  await db.usuario.update({ where: { id }, data: dados });

  revalidatePath("/usuarios");
  return { success: true };
}

// A própria senha, para qualquer pessoa (Requisitos §3.32.3). Quem é alterado sai
// da sessão, nunca dos argumentos.
export async function trocarSenha({ atual, nova }) {
  const acesso = await obterAcesso();
  if (!acesso) return { error: "Não autenticado." };

  if (typeof nova !== "string" || nova.length < SENHA_MIN_CARACTERES) {
    return { error: ERRO_SENHA_CURTA };
  }

  // Mesmo limite do login: uma sessão aberta num aparelho alheio não serve para
  // descobrir a senha. Aqui dá para dizer que bloqueou, porque a pessoa já entrou.
  const email = normalizarEmail(acesso.usuario.email);
  if (estaBloqueado(email)) {
    return { error: "Muitas tentativas. Espere 15 minutos e tente de novo." };
  }

  const { id } = acesso.usuario;
  const { senhaHash } = await db.usuario.findUniqueOrThrow({
    where: { id },
    select: { senhaHash: true },
  });
  if (typeof atual !== "string" || !(await bcrypt.compare(atual, senhaHash))) {
    registrarFalha(email);
    return { error: "A senha atual não confere." };
  }

  limparTentativas(email);
  await db.usuario.update({
    where: { id },
    data: { senhaHash: await bcrypt.hash(nova, 10), senhaProvisoria: false },
  });
  return { success: true };
}
