/**
 * Decisões do gesto de puxar para atualizar (Design §37.2). Puras, para serem
 * testadas sem toque.
 */

const LIMIAR_DIRECAO_PX = 8;

/** A partir de quantos pixels puxados soltar atualiza. */
export const DISPARO_PX = 64;

/** Onde o conteúdo repousa enquanto os dados chegam. */
export const REPOUSO_PX = 60;

/**
 * Para que serve este arraste? `null` enquanto o dedo andou pouco demais para
 * dizer. Quem chama guarda a primeira resposta: mudar de ideia no meio faria um
 * puxão virar troca de mês.
 */
export function direcaoDoGesto(dx, dy, noTopo) {
  if (Math.hypot(dx, dy) < LIMIAR_DIRECAO_PX) return null;
  if (Math.abs(dx) > Math.abs(dy)) return "lado";
  return dy > 0 && noTopo ? "puxar" : "rolar";
}

/** Quanto a tela desce para o dedo que andou `dy`: cada vez menos. */
export function distanciaPuxada(dy) {
  return Math.max(0, 140 * (1 - Math.exp(-(dy - LIMIAR_DIRECAO_PX) / 160)));
}
