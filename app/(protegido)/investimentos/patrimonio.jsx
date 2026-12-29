import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// O que está na corretora: investido + parado, sem conta corrente (Requisitos
// §3.29.1, Design §36.2). No celular não há card, como na Visão mensal.
export function Patrimonio({ investido, parado }) {
  const partes = [
    { nome: "Investido", valor: investido, cor: "bg-barra-investido" },
    { nome: "Parado em conta", valor: parado, cor: "bg-barra-livre" },
  ];
  // Parte zerada ou negativa não é desenhada: com largura zero ela ainda
  // receberia o espaço do flex.
  const visiveis = partes.filter((p) => p.valor > 0);
  const soma = visiveis.reduce((total, p) => total + p.valor, 0);

  return (
    <section
      aria-label="Patrimônio"
      className="flex flex-col gap-3.5 leading-[1.4] md:gap-6 md:rounded-3xl md:bg-card md:p-[clamp(20px,3vw,36px)]"
    >
      <div>
        <div className="text-[15px] text-texto-secundario">Patrimônio</div>
        <div className="whitespace-nowrap text-[46px] font-semibold leading-[1.1] tracking-[-0.035em] tabular-nums md:text-[clamp(40px,5vw,60px)]">
          {formatarReais(investido + parado)}
        </div>
      </div>

      <div
        role="img"
        aria-label={partes.map((p) => `${p.nome} ${formatarReais(p.valor)}`).join(", ")}
        className="flex h-4 gap-[3px] md:h-7"
      >
        {visiveis.length === 0 && <div className="w-full rounded-[5px] bg-realce" />}
        {visiveis.map((p) => (
          <div
            key={p.nome}
            style={{ width: `${(p.valor / soma) * 100}%` }}
            className={cn("min-w-1.5 rounded-[5px]", p.cor)}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-5">
        {partes.map((p) => (
          <div key={p.nome} className="flex items-start gap-2">
            <span className={cn("mt-[5px] h-2.5 w-2.5 flex-none rounded-[3px]", p.cor)} />
            <div>
              <div className="text-[13px] text-texto-secundario">{p.nome}</div>
              <div className="whitespace-nowrap text-[15px] font-medium tabular-nums md:text-[20px]">
                {formatarReais(p.valor)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
