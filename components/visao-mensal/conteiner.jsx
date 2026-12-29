// Contêiner da Visão mensal (Design §32.2), igual na tela, no carregamento e
// no erro — é o que impede a tela de saltar entre eles.
export function Conteiner({ children }) {
  return (
    <main className="px-5 pb-6 pt-3 md:px-[clamp(16px,3vw,40px)] md:pb-8 md:pt-7">
      <div className="mx-auto max-w-[1120px]">{children}</div>
    </main>
  );
}
