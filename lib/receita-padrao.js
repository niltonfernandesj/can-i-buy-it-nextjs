import { ultimoDiaDoMes } from "@/lib/parcelamento";

// Regras de quando uma receita padrão vale e o que ela é em cada mês (Design
// §38.2). Puras: quem grava é lib/lancar-receitas.js e as Server Actions.

// Meses como número corrido, para comparar sem tratar a virada do ano.
export function indiceDoMes(mes, ano) {
  return ano * 12 + mes - 1;
}

export function mesDoIndice(indice) {
  return { mes: (indice % 12) + 1, ano: Math.floor(indice / 12) };
}

export function indiceDaData(data) {
  return indiceDoMes(data.getMonth() + 1, data.getFullYear());
}

/** Tem o que um lançamento exige? As cadastradas antes do M48 não têm. */
export function estaCompleta(item) {
  return Boolean(
    item.contaId && item.categoriaId && item.diaDoMes && item.mesInicio && item.anoInicio
  );
}

/** O fim em número corrido; sem fim, Infinity. */
export function indiceDoFim(item) {
  return item.mesFim && item.anoFim ? indiceDoMes(item.mesFim, item.anoFim) : Infinity;
}

export function valeNoMes(item, mes, ano) {
  const indice = indiceDoMes(mes, ano);
  return indiceDoMes(item.mesInicio, item.anoInicio) <= indice && indice <= indiceDoFim(item);
}

/**
 * Quanto uma receita **sem registro no mês** soma como previsão.
 *
 * Um mês passado de receita completa só chega aqui se o lançamento automático
 * falhou; contar a previsão mantém o total certo até a próxima tentativa.
 */
export function previsaoDaReceita(item, mes, ano, hoje) {
  const vale = estaCompleta(item)
    ? valeNoMes(item, mes, ano)
    : indiceDoMes(mes, ano) >= indiceDaData(hoje);
  return vale ? Number(item.valor) : 0;
}

/** Meses que já deveriam ter lançamento e ainda não têm registro. */
export function mesesALancar(item, registros, hoje) {
  if (!estaCompleta(item)) return [];

  const comRegistro = new Set(
    registros.map((r) => indiceDoMes(r.mesReferencia, r.anoReferencia))
  );
  const ultimo = Math.min(indiceDaData(hoje), indiceDoFim(item));
  const meses = [];
  for (let i = indiceDoMes(item.mesInicio, item.anoInicio); i <= ultimo; i++) {
    if (!comRegistro.has(i)) meses.push(mesDoIndice(i));
  }
  return meses;
}

/**
 * Dia, início e fim vindos do formulário. Devolve `{ erro }` ou `{ campos }`.
 * O limite de ano existe porque cada mês desde o início vira um lançamento.
 */
export function validarVigencia({ diaDoMes, mesInicio, anoInicio, mesFim, anoFim }) {
  const mesValido = (mes, ano) =>
    Number.isInteger(mes) && mes >= 1 && mes <= 12 && Number.isInteger(ano) && ano >= 2000 && ano <= 2100;

  const dia = Number(diaDoMes);
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    return { erro: "O dia do mês deve ser um número de 1 a 31." };
  }
  if (!mesValido(mesInicio, anoInicio)) {
    return { erro: "Informe a partir de que mês a receita vale." };
  }

  const semFim = mesFim == null && anoFim == null;
  if (!semFim && !mesValido(mesFim, anoFim)) {
    return { erro: "Informe até que mês a receita vale." };
  }
  if (!semFim && indiceDoMes(mesFim, anoFim) < indiceDoMes(mesInicio, anoInicio)) {
    return { erro: "O fim não pode ser antes do início." };
  }

  return {
    campos: {
      diaDoMes: dia,
      mesInicio,
      anoInicio,
      mesFim: semFim ? null : mesFim,
      anoFim: semFim ? null : anoFim,
    },
  };
}

/** Registros de meses posteriores a `indice`. */
export function registrosDepoisDe(registros, indice) {
  return registros.filter((r) => indiceDoMes(r.mesReferencia, r.anoReferencia) > indice);
}

/** O que a tela de Valores padrão precisa saber dos meses já lançados. */
export function resumirRegistros(registros, hoje) {
  const atual = indiceDaData(hoje);
  const doMesAtual = registros.find((r) => indiceDoMes(r.mesReferencia, r.anoReferencia) === atual);
  const futuros = registrosDepoisDe(registros, atual);

  return {
    temRegistro: registros.length > 0,
    jaComecou: registros.length > futuros.length,
    valorMesAtual: doMesAtual?.transacao ? Number(doMesAtual.transacao.valor) : null,
    // Um futuro zerado não tem lançamento a apagar.
    futuros: futuros
      .filter((r) => r.transacaoId)
      .map((r) => indiceDoMes(r.mesReferencia, r.anoReferencia))
      .sort((a, b) => a - b)
      .map(mesDoIndice),
  };
}

/** Dia 31 em fevereiro vira 28 ou 29. */
export function dataDoLancamento(dia, mes, ano) {
  return new Date(ano, mes - 1, Math.min(dia, ultimoDiaDoMes(ano, mes)));
}

/** A transação que uma receita gera num mês. */
export function dadosDoLancamento(item, mes, ano, valor = item.valor) {
  const data = dataDoLancamento(item.diaDoMes, mes, ano);
  return {
    tipo: "ENTRADA",
    valor,
    descricao: item.descricao,
    categoriaId: item.categoriaId,
    contaId: item.contaId,
    dataCompra: data,
    dataEfetiva: data,
    mesReferencia: mes,
    anoReferencia: ano,
    ehInvestimento: false,
  };
}

/**
 * As linhas de receita do bloco Entradas (Design §38.5).
 * `situacao`: "lancada" | "naoRecebida" | "prevista".
 */
export function montarReceitasDoMes({ valoresPadrao, consolidacoes, transacoes, mes, ano, hoje }) {
  const futuro = indiceDoMes(mes, ano) > indiceDaData(hoje);

  return valoresPadrao
    .filter((v) => v.tipo === "ENTRADA")
    .map((item) => {
      const base = {
        id: item.id,
        descricao: item.descricao,
        valorPadrao: Number(item.valor),
        editavel: estaCompleta(item),
        futuro,
        data: null,
      };
      const registro = consolidacoes.find((c) => c.valorPadraoId === item.id);

      if (!registro) {
        const valor = previsaoDaReceita(item, mes, ano, hoje);
        return valor > 0 ? { ...base, situacao: "prevista", valor } : null;
      }
      if (!registro.transacaoId) return { ...base, situacao: "naoRecebida", valor: 0 };

      // Não está no mês: a data foi mudada, e ela aparece onde estiver.
      const lancamento = transacoes.find((t) => t.id === registro.transacaoId);
      return lancamento
        ? {
            ...base,
            situacao: "lancada",
            descricao: lancamento.descricao,
            valor: Number(lancamento.valor),
            data: lancamento.dataCompra,
          }
        : null;
    })
    .filter(Boolean);
}
