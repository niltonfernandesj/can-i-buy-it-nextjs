import { montarBarra } from "@/lib/barra-mes";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Bloco principal da Visão mensal (spec-01 §3.25.2, Design §32.3 a §32.5).
// No celular não há card: o conteúdo fica direto sobre o fundo da tela.
export const CLASSE_BLOCO_PRINCIPAL =
  "flex flex-col gap-3.5 md:gap-7 md:rounded-3xl md:bg-card md:p-[clamp(20px,3vw,36px)]";

// Previsto é hachurado, e não só de outra cor: a diferença entre real e
// estimado não pode depender apenas de cor (Design §16.2).
const FUNDO = {
  gasto: "bg-barra-gasto",
  previsto:
    "bg-[repeating-linear-gradient(135deg,var(--barra-gasto)_0_3px,var(--barra-previsto-fundo)_3px_7px)]",
  investido: "bg-barra-investido",
  livre: "bg-barra-livre",
};

function Barra({ partes, marcador }) {
  // Segmento zerado não é renderizado: mesmo com largura zero ele receberia o
  // espaço do flex, e a barra terminaria antes da borda.
  const visiveis = partes.filter((p) => p.largura > 0);

  return (
    <div
      role="img"
      aria-label={partes
        .map((p) => `${p.nome} ${formatarReais(p.valor)}`)
        .join(", ")}
      className="relative flex h-4 gap-[3px] md:h-7 md:gap-1"
    >
      {visiveis.length === 0 && (
        <div className="w-full rounded-[5px] bg-realce md:rounded-[7px]" />
      )}
      {visiveis.map((p) => (
        <div
          key={p.chave}
          data-parte={p.chave}
          style={{ width: `${p.largura}%` }}
          className={cn(
            "rounded-[5px] transition-[width] duration-[350ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none md:rounded-[7px]",
            FUNDO[p.chave],
          )}
        />
      ))}
      {marcador !== null && (
        <div
          data-marcador
          style={{ left: `${marcador}%` }}
          className="absolute -bottom-[5px] -top-[5px] w-0.5 bg-foreground md:-bottom-1.5 md:-top-1.5"
        />
      )}
    </div>
  );
}

// Sempre as quatro partes, mesmo zeradas.
function Legenda({ partes }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 leading-[1.4] md:grid-cols-[repeat(auto-fit,minmax(130px,1fr))] md:gap-x-6 md:gap-y-3.5">
      {partes.map((p) => (
        <div
          key={p.chave}
          data-legenda={p.chave}
          className="flex items-start gap-2 md:gap-2.5"
        >
          <span
            className={cn(
              "mt-[5px] h-2.5 w-2.5 flex-none rounded-[3px] md:h-3 md:w-3 md:rounded",
              FUNDO[p.chave],
            )}
          />
          <div>
            <div className="text-[13px] leading-[1.4] text-texto-secundario md:text-[14px]">
              {p.nome}
            </div>
            {/* Só "Já gasto" pode ser negativo, por estorno: a favor do
                usuário, em verde (Design §8.3.17). */}
            <div
              className={cn(
                "whitespace-nowrap text-[15px] font-medium leading-[1.4] tabular-nums md:text-[20px]",
                p.valor < 0 && "text-entrada",
              )}
            >
              {formatarReais(p.valor)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// `chaveDeslize` só muda no arrasto lateral, para repetir o deslize. Nas setas
// ela fica igual e a barra não é recriada: é o que permite animar a largura
// entre um mês e outro (Design §32.5). `esqueleto` toma o lugar do conteúdo
// enquanto o mês pedido carrega; o seletor continua ativo. `faltaReceita`: quem
// está nos Primeiros passos ainda não disse quanto recebe (Requisitos §3.36.4).
export function BlocoPrincipal({
  seletor,
  entradas,
  composicaoDebito,
  composicaoCredito,
  totalInvestimentos,
  disponivel,
  faltaReceita,
  chaveDeslize,
  classeDeslize,
  esqueleto,
}) {
  const barra = montarBarra({
    debito: composicaoDebito,
    credito: composicaoCredito,
    investido: totalInvestimentos,
    entradas,
    disponivel,
  });

  return (
    <section aria-label="Disponível no mês" className={CLASSE_BLOCO_PRINCIPAL}>
      {seletor}
      {esqueleto || (
        <div
          key={chaveDeslize}
          className={cn("flex flex-col gap-3.5 md:gap-7", classeDeslize)}
        >
          <div>
            {/* Um <h1> por largura: no celular ele é o mês (LinhaMes). */}
            <h1 className="hidden text-[16px] font-normal leading-[1.4] text-texto-secundario md:block">
              Disponível
            </h1>
            <div className="text-[15px] leading-[1.4] text-texto-secundario md:hidden">
              Disponível
            </div>
            <div aria-live="polite">
              {/* Negativo segue na cor padrão: aqui é déficit, contra o usuário,
                  e o verde dos agregados negativos diria o oposto. */}
              <div className="whitespace-nowrap text-[46px] font-bold leading-[1.1] tracking-[-0.035em] tabular-nums md:text-[clamp(46px,5vw,60px)]">
                {formatarReais(barra.disponivel)}
              </div>
              <div
                className={cn(
                  "mt-1.5 text-[14px] leading-[1.4] md:text-[15px]",
                  barra.deficit && !faltaReceita ? "text-texto-alerta" : "text-texto-secundario",
                )}
              >
                {faltaReceita
                  ? "Falta dizer quanto entra no mês"
                  : barra.deficit
                    ? `As saídas passam das entradas, de ${formatarReais(entradas)}`
                    : `de ${formatarReais(entradas)} que entram no mês`}
              </div>
            </div>
          </div>
          <Barra partes={barra.partes} marcador={barra.marcador} />
          <Legenda partes={barra.partes} />
        </div>
      )}
    </section>
  );
}
