const CELULAR = "(max-width: 767px)";
const ESPERA_MS = 450; // o teclado abre e o topo termina de encolher
const FOLGA_PX = 8;

/**
 * Ao focar um campo, o iPhone rola a página até ele com as medidas de antes de o
 * topo encolher, e de novo a cada troca de campo, escondendo o nome do app
 * (Design §42.3). Fora do lugar por um quadro, o campo não provoca a rolagem. Com
 * a página já rolada, vale o comportamento do aparelho.
 *
 * Devolve a função que cancela a conferência do fim.
 */
export function focarSemRolar(campo) {
  if (!window.matchMedia(CELULAR).matches || window.scrollY > 0) return () => {};

  campo.style.transform = "translateY(-2000px)";
  requestAnimationFrame(() => {
    campo.style.transform = "";
  });

  // Num formulário longo, o campo pode ter ficado atrás do teclado.
  const conferencia = setTimeout(() => {
    const altura = window.visualViewport?.height ?? window.innerHeight;
    if (campo.getBoundingClientRect().bottom + FOLGA_PX > altura) {
      campo.scrollIntoView({ block: "center" });
    }
  }, ESPERA_MS);
  return () => clearTimeout(conferencia);
}
