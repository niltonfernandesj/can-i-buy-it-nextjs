// Regras do primeiro acesso (Requisitos §3.36, Design §43), sem banco nem tela.

export const ETAPAS = ["abertura", "senha", "conta", "cartao", "receita", "gastos"];

export const SUGESTOES_GASTO = [
  "Aluguel",
  "Condomínio",
  "Energia",
  "Água",
  "Internet",
  "Streaming",
  "Academia",
  "Escola",
];
export const LIMITE_GASTOS = 30;
const LIMITE_TEXTO = 80;

/** O que falta para a pessoa usar o app. Vazio: nada, ela segue para as telas. */
export function etapasDoAcesso({ senhaProvisoria, assistentePendente, familiaTemConta }) {
  if (!assistentePendente) return senhaProvisoria ? ["senha"] : [];
  return familiaTemConta ? ["abertura", "senha"] : ETAPAS;
}

/** Onde retomar: a senha vem antes de tudo; depois dela, vale o rascunho. */
export function etapaInicial(etapas, { senhaProvisoria, rascunho }) {
  if (senhaProvisoria) return etapas[0];
  if (etapas.includes(rascunho.etapa)) return rascunho.etapa;
  return etapas.includes("conta") ? "conta" : "senha";
}

const paraTexto = (valor) => (typeof valor === "string" ? valor.slice(0, LIMITE_TEXTO) : "");
const paraDia = (valor) => paraTexto(valor).replace(/\D/g, "").slice(0, 2);
const paraCentavos = (valor) => (Number.isSafeInteger(valor) && valor > 0 ? valor : 0);

/**
 * O rascunho só com os campos conhecidos, venha ele da tela ou do banco. A senha
 * não está entre eles, e por isso nunca é gravada. Valores em centavos. Sem
 * cartão, todo gasto é no débito.
 */
export function limparRascunho(dados) {
  const { etapa, conta, cartao, receita, gastos } = dados ?? {};
  const lista = Array.isArray(gastos?.lista) ? gastos.lista : [];
  const usaCartao = cartao?.usa === true;

  return {
    etapa: ETAPAS.includes(etapa) ? etapa : null,
    conta: { nome: paraTexto(conta?.nome) },
    cartao: {
      usa: usaCartao,
      nome: paraTexto(cartao?.nome),
      fechamento: paraDia(cartao?.fechamento),
      vencimento: paraDia(cartao?.vencimento),
    },
    receita: {
      pulada: receita?.pulada === true,
      descricao: receita ? paraTexto(receita.descricao) : "Salário",
      valor: paraCentavos(receita?.valor),
      dia: paraDia(receita?.dia),
    },
    gastos: {
      pulados: gastos?.pulados === true,
      lista: lista.slice(0, LIMITE_GASTOS).map((gasto) => ({
        nome: paraTexto(gasto?.nome),
        valor: paraCentavos(gasto?.valor),
        meio: usaCartao && gasto?.meio === "CREDITO" ? "CREDITO" : "DEBITO",
      })),
    },
  };
}

const ERRO_DIA = "Use um dia de 1 a 31.";
const diaValido = (dia) => /^\d{1,2}$/.test(dia) && Number(dia) >= 1 && Number(dia) <= 31;

function validarConta({ conta }) {
  if (conta.nome.trim()) return null;
  return { mensagem: "Dê um nome para a conta.", campos: ["conta-nome"] };
}

function validarCartao({ cartao }) {
  if (!cartao.usa) return null;
  if (!cartao.nome.trim()) {
    return {
      mensagem: "Dê um nome para o cartão ou toque em “Não uso cartão”.",
      campos: ["cartao-nome"],
    };
  }
  const campos = ["fechamento", "vencimento"]
    .filter((campo) => !diaValido(cartao[campo]))
    .map((campo) => `cartao-${campo}`);
  return campos.length > 0 ? { mensagem: ERRO_DIA, campos } : null;
}

function validarReceita({ receita }) {
  if (receita.pulada) return null;
  if (!receita.descricao.trim()) {
    return { mensagem: "Diga o que é, como “Salário”.", campos: ["receita-descricao"] };
  }
  if (!receita.valor) return { mensagem: "Informe o valor.", campos: ["receita-valor"] };
  if (!diaValido(receita.dia)) return { mensagem: ERRO_DIA, campos: ["receita-dia"] };
  return null;
}

function validarGastos({ gastos }) {
  if (gastos.pulados) return null;
  if (gastos.lista.length === 0) {
    return { mensagem: "Adicione um gasto ou toque em “Fazer depois”.", campos: [] };
  }
  const campos = gastos.lista.flatMap((gasto, i) => [
    ...(gasto.nome.trim() ? [] : [`gasto-nome-${i}`]),
    ...(gasto.valor ? [] : [`gasto-valor-${i}`]),
  ]);
  return campos.length > 0
    ? { mensagem: "Preencha o nome e o valor de cada gasto.", campos }
    : null;
}

const VALIDACOES = {
  conta: validarConta,
  cartao: validarCartao,
  receita: validarReceita,
  gastos: validarGastos,
};

/** `{ mensagem, campos }` do que impede de continuar, ou `null`. */
export function validarEtapa(etapa, rascunho) {
  return VALIDACOES[etapa]?.(rascunho) ?? null;
}

/** Existe quando a pessoa recolheu os Primeiros passos neste aparelho. */
export const COOKIE_RECOLHIDO = "passos_recolhidos";

/**
 * Quantos Primeiros passos estão prontos. A conta já entra como feita; o app na
 * tela inicial só conta no celular (Requisitos §3.36.4).
 */
export function contarPassos(feitos, instalado) {
  const contar = (passos) => {
    const prontos = passos.filter(Boolean).length;
    return { prontos, total: passos.length, completo: prontos === passos.length };
  };
  const computador = [true, ...Object.values(feitos)];
  return { celular: contar([...computador, instalado]), computador: contar(computador) };
}

const CATEGORIAS_DO_GASTO = new Map([
  ["aluguel", "Moradia"],
  ["condomínio", "Moradia"],
  ["energia", "Moradia"],
  ["água", "Moradia"],
  ["internet", "Moradia"],
  ["streaming", "Lazer"],
  ["academia", "Saúde"],
]);

export const categoriaDoGasto = (nome) =>
  CATEGORIAS_DO_GASTO.get(nome.trim().toLowerCase()) ?? "Outros";

const COMUNS_NO_CREDITO = new Set(["Streaming", "Academia"]);

/** O meio com que uma sugestão entra na lista, antes de a pessoa mudar. */
export const meioSugerido = (nome, usaCartao) =>
  usaCartao && COMUNS_NO_CREDITO.has(nome) ? "CREDITO" : "DEBITO";

/**
 * A categoria com esse nome, entre as ativas da família. Ela pode ter sido
 * renomeada ou desativada: aí vale Outros e, sem Outros, a primeira.
 */
export function escolherCategoria(categorias, nome) {
  const comNome = (n) => categorias.find((categoria) => categoria.nome === n);
  return comNome(nome) ?? comNome("Outros") ?? categorias[0];
}
