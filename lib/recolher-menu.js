/**
 * Decide se a barra do celular encolhe ou volta durante a rolagem (Design
 * §40.4). Pura, para ser testada sem tela.
 */

const DESCE_PX = 14;
const SOBE_PX = 10;

/** Até aqui a tela conta como no topo. */
export const TOPO_PX = 8;

/** Barra aberta, começando a contar da posição `y`. */
export function menuAberto(y = 0) {
  return { recolhido: false, posicao: y, soma: 0 };
}

/** Próximo estado para a rolagem em `y`, de no máximo `maximo`. */
export function aoRolar(estado, y, maximo) {
  // O elástico do iPhone passa dos dois limites e volta sozinho: sem isto, a
  // volta no fim da página contaria como subida.
  const posicao = Math.max(0, Math.min(y, maximo));
  const passo = posicao - estado.posicao;
  const inverteu = passo * estado.soma < 0;
  const soma = inverteu ? passo : estado.soma + passo;

  let { recolhido } = estado;
  if (posicao <= TOPO_PX) recolhido = false;
  else if (soma >= DESCE_PX) recolhido = true;
  else if (soma <= -SOBE_PX) recolhido = false;

  return { recolhido, posicao, soma };
}
