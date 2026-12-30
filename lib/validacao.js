import { validarVigencia } from "@/lib/receita-padrao";

// O que uma conta e um valor padrão precisam ter para serem gravados. Fora das
// ações porque o primeiro acesso grava os mesmos registros (Design §43.3).

const TIPOS_DE_CONTA = ["CONTA_CORRENTE", "CARTAO_CREDITO", "CONTA_INVESTIMENTO"];

function paraInteiroOuNull(valor) {
  if (valor === "" || valor === null || valor === undefined) {
    return null;
  }
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : NaN;
}

export function validarConta({ nome, tipo, diaFechamento, diaVencimento }) {
  if (!nome?.trim()) {
    return { erro: "Informe o nome da conta." };
  }

  if (!TIPOS_DE_CONTA.includes(tipo)) {
    return { erro: "Tipo de conta inválido." };
  }

  const ehCartao = tipo === "CARTAO_CREDITO";

  if (!ehCartao) {
    return { valores: { nome: nome.trim(), tipo, diaFechamento: null, diaVencimento: null } };
  }

  const diaFechamentoNum = paraInteiroOuNull(diaFechamento);
  const diaVencimentoNum = paraInteiroOuNull(diaVencimento);

  if (diaFechamentoNum === null || diaVencimentoNum === null) {
    return { erro: "Dia de fechamento e dia de vencimento são obrigatórios para cartão de crédito." };
  }

  if (Number.isNaN(diaFechamentoNum) || diaFechamentoNum < 1 || diaFechamentoNum > 31) {
    return { erro: "Dia de fechamento deve ser um número entre 1 e 31." };
  }

  if (Number.isNaN(diaVencimentoNum) || diaVencimentoNum < 1 || diaVencimentoNum > 31) {
    return { erro: "Dia de vencimento deve ser um número entre 1 e 31." };
  }

  return {
    valores: {
      nome: nome.trim(),
      tipo,
      diaFechamento: diaFechamentoNum,
      diaVencimento: diaVencimentoNum,
    },
  };
}

const TIPOS_DE_VALOR = ["ENTRADA", "SAIDA"];
const MEIOS_VALIDOS = ["CREDITO", "DEBITO"];

// `idAtual` permite que uma categoria já inativa continue valendo numa
// edição (Design §18.3).
export async function resolverCategoria(db, categoriaId, idAtual) {
  if (!categoriaId) {
    return { erro: "Informe a categoria." };
  }

  const categoria = await db.categoria.findUnique({ where: { id: categoriaId } });
  if (!categoria) {
    return { erro: "Categoria não encontrada." };
  }

  if (!categoria.ativa && categoriaId !== idAtual) {
    return { erro: `A categoria "${categoria.nome}" está inativa e não pode ser usada.` };
  }

  return { campos: { categoriaId: categoria.id } };
}

function paraNumeroPositivo(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

export async function validarValorPadrao(db, dados, categoriaIdAtual) {
  const { descricao, valor, tipo, meio, categoriaId, contaId } = dados;
  if (!descricao?.trim()) {
    return { erro: "Informe a descrição." };
  }

  if (!TIPOS_DE_VALOR.includes(tipo)) {
    return { erro: "Tipo inválido." };
  }

  const valorNum = paraNumeroPositivo(valor);
  if (valorNum === null) {
    return { erro: "Valor deve ser um número maior que zero." };
  }

  if (tipo === "SAIDA" && !MEIOS_VALIDOS.includes(meio)) {
    return { erro: "Informe se a despesa padrão é no crédito ou no débito." };
  }

  const { erro: erroCategoria, campos } = await resolverCategoria(db, categoriaId, categoriaIdAtual);
  if (erroCategoria) {
    return { erro: erroCategoria };
  }

  const comuns = { descricao: descricao.trim(), valor: valorNum, tipo, ...campos };
  if (tipo === "SAIDA") {
    return { valores: { ...comuns, meio } };
  }

  // Receita vira lançamento sozinha, então precisa de tudo o que um lançamento
  // exige (spec-01 §3.31.1).
  const conta = contaId ? await db.conta.findUnique({ where: { id: contaId } }) : null;
  if (conta?.tipo !== "CONTA_CORRENTE") {
    return { erro: "Selecione uma conta corrente." };
  }
  const { erro: erroVigencia, campos: vigencia } = validarVigencia(dados);
  if (erroVigencia) {
    return { erro: erroVigencia };
  }

  return { valores: { ...comuns, meio: null, contaId: conta.id, ...vigencia } };
}
