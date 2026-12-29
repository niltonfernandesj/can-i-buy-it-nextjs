import { TriangleAlert } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { MESES, formatarDataCurta } from "@/lib/datas";
import { ROTULO_PRODUTO, rotuloIndexador } from "@/lib/ativos";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { cn } from "@/lib/utils";

// Uma posição vencida é a que passou do vencimento e ainda não foi liquidada.
// Comparação por DIA, não por instante: um título que vence hoje só conta como
// vencido amanhã (Design §20.3).
export function estaVencido(ativo, hoje) {
  const soData = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return soData(new Date(ativo.vencimento)) < soData(hoje);
}

export const brutoDe = (ativo) => ativo.valor ?? ativo.base;
export const liquidoDe = (ativo) => ativo.liquido ?? brutoDe(ativo);

/**
 * "Índices de julho e agosto não obtidos — ...", ou null.
 *
 * **Marca ausência, não provisoriedade** (Requisitos §3.24.7, Design §31.7). Um
 * valor vindo da projeção da ANBIMA é o dado certo para o mês aberto e não
 * recebe aviso; o que recebe é a posição que atravessou uma janela sem índice
 * nenhum e, por isso, não rendeu o que devia.
 */
export function avisoDeIndice({ semIndice = [] }) {
  if (semIndice.length === 0) return null;
  const nomes = semIndice.map((mes) => MESES[Number(mes.slice(5, 7)) - 1].toLowerCase());
  const frase =
    nomes.length === 1
      ? `Índice de ${nomes[0]} não obtido`
      : `Índices de ${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)} não obtidos`;
  return `${frase} — o valor pode estar desatualizado.`;
}

export function EtiquetaVencido({ children = "Vencido" }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-full bg-vencido-selo px-2 py-0.5 text-[12px] font-medium tracking-normal text-saida-credito">
      {children}
    </span>
  );
}

function Bruto({ ativo, aviso }) {
  return (
    <span className="whitespace-nowrap">
      {aviso && (
        <span title={aviso} className="mr-[5px]">
          <TriangleAlert
            aria-hidden="true"
            strokeWidth={1.8}
            className="inline h-[15px] w-[15px] align-[-2px] text-atencao"
          />
        </span>
      )}
      {formatarReais(brutoDe(ativo))}
    </span>
  );
}

function Dado({ rotulo, className, children }) {
  return (
    <span className="flex justify-between gap-3 text-[14px]">
      <span className="text-texto-secundario">{rotulo}</span>
      <span className={cn("tabular-nums", className)}>{children}</span>
    </span>
  );
}

// As colunas da tabela, iguais no cabeçalho e em cada linha.
export const CLASSE_COLUNAS =
  "grid-cols-[minmax(0,1.6fr)_120px_170px_130px_130px] items-center gap-4";

/**
 * A posição: card até 1000px, linha da tabela a partir daí (Design §36.4). Um
 * botão só, com duas árvores escolhidas por classe — nunca por medição em JS,
 * que trocaria a tela depois da hidratação. O `aria-label` vale pelas duas.
 */
export function Posicao({ ativo, vencida, onAbrir }) {
  const aviso = avisoDeIndice(ativo);
  const produto = ROTULO_PRODUTO[ativo.produto];
  const taxa = rotuloIndexador(ativo.indexador, ativo.taxa);
  const vencimento = formatarDataCurta(ativo.vencimento);
  const liquido = formatarReais(liquidoDe(ativo));

  const nome = (
    <>
      {ativo.emissor} {vencida && <EtiquetaVencido />}
    </>
  );

  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={[
        ativo.emissor,
        produto,
        taxa,
        `${vencida ? "vencido" : "vence"} em ${vencimento}`,
        `líquido ${liquido}`,
        `bruto ${formatarReais(brutoDe(ativo))}`,
        aviso,
      ]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "rounded-[14px] px-4 py-3.5 text-left transition-colors",
        "min-[1001px]:-mx-2.5 min-[1001px]:block min-[1001px]:w-[calc(100%+20px)] min-[1001px]:rounded-[12px] min-[1001px]:px-2.5 min-[1001px]:py-2",
        CLASSE_FOCO,
        vencida
          ? "bg-vencido-fundo ring-1 ring-inset ring-vencido-borda hover:bg-vencido-selo min-[1001px]:ring-0"
          : "bg-background hover:bg-muted",
      )}
    >
      <span className="grid gap-[7px] min-[1001px]:hidden">
        <span className="text-[15px] font-medium [overflow-wrap:anywhere]">
          {nome}
          <span className="block text-[13px] font-normal text-muted-foreground">{produto}</span>
        </span>
        <Dado rotulo="Vencimento" className={cn(vencida && "text-saida-credito")}>
          {vencimento}
        </Dado>
        <Dado rotulo="Taxa">{taxa}</Dado>
        <Dado rotulo="Bruto">
          <Bruto ativo={ativo} aviso={aviso} />
        </Dado>
        <Dado rotulo="Líquido" className="font-semibold">
          {liquido}
        </Dado>
      </span>

      <span
        className={cn(
          "hidden min-h-10 text-[15px] tabular-nums text-texto-secundario min-[1001px]:grid",
          CLASSE_COLUNAS,
        )}
      >
        <span className="min-w-0 text-foreground [overflow-wrap:anywhere]">
          {nome}
          <span className="block text-[13px] text-muted-foreground">{produto}</span>
        </span>
        <span>{taxa}</span>
        <span className={cn(vencida && "text-saida-credito")}>{vencimento}</span>
        <span className="text-right">
          <Bruto ativo={ativo} aviso={aviso} />
        </span>
        <span className="text-right font-medium text-foreground">{liquido}</span>
      </span>
    </button>
  );
}
