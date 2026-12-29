// Regras da tela de Transações (spec-01 §3.26, Design §33.1). Sem banco: a
// tela recebe todas as transações e filtra no navegador.

function semAcento(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function filtrarTransacoes(transacoes, { busca = "", contaId = null, categoriaId = null }) {
  const termo = semAcento(busca.trim());
  return transacoes.filter(
    (t) =>
      (!contaId || t.contaId === contaId) &&
      (!categoriaId || t.categoriaId === categoriaId) &&
      (!termo || semAcento(t.descricao).includes(termo)),
  );
}

// O dia sai da data em UTC pela mesma razão de `formatarDiaMes`: transações
// antigas, gravadas à meia-noite UTC, ficariam atrás das demais do mesmo dia.
function diaUTC(data) {
  return new Date(data).toISOString().slice(0, 10);
}

function maisRecentePrimeiro(a, b) {
  return (
    diaUTC(b.dataCompra).localeCompare(diaUTC(a.dataCompra)) ||
    new Date(b.criadoEm) - new Date(a.criadoEm)
  );
}

export function montarMes(transacoes, mes, ano) {
  const doMes = transacoes
    .filter((t) => t.mesReferencia === mes && t.anoReferencia === ano)
    .sort(maisRecentePrimeiro);

  // A primeira parcela é uma compra deste mês; as demais são de meses atrás.
  return {
    lancamentos: doMes.filter((t) => !(t.numeroParcela > 1)),
    parcelasAnteriores: doMes.filter((t) => t.numeroParcela > 1),
  };
}

export function montarBusca(transacoes, mesAtual, anoAtual) {
  const indice = (mes, ano) => ano * 12 + mes;
  const porMes = new Map();
  for (const t of transacoes) {
    const chave = indice(t.mesReferencia, t.anoReferencia);
    if (!porMes.has(chave)) {
      porMes.set(chave, { mes: t.mesReferencia, ano: t.anoReferencia, transacoes: [] });
    }
    porMes.get(chave).transacoes.push(t);
  }

  const atual = indice(mesAtual, anoAtual);
  const grupos = [...porMes.entries()].sort(([a], [b]) => a - b);
  for (const [, grupo] of grupos) grupo.transacoes.sort(maisRecentePrimeiro);

  return {
    ateHoje: grupos
      .filter(([chave]) => chave <= atual)
      .map(([, grupo]) => grupo)
      .reverse(),
    proximos: grupos.filter(([chave]) => chave > atual).map(([, grupo]) => grupo),
  };
}

export function somarPorTipo(transacoes) {
  const somar = (tipo) =>
    transacoes
      .filter((t) => t.tipo === tipo)
      .reduce((soma, t) => soma + Math.round(Number(t.valor) * 100), 0) / 100;
  return { saidas: somar("SAIDA"), entradas: somar("ENTRADA") };
}
