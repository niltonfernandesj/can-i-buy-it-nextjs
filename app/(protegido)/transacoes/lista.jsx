import { CLASSE_FOCO, CLASSE_LINHA } from "@/components/visao-mensal/bloco";
import { IconeConta } from "@/components/icone-conta";
import { MarcadorCor } from "@/components/marcador-categoria";
import { MODALIDADE_LABELS } from "@/lib/contas";
import { formatarDiaMes } from "@/lib/datas";
import { ehEstorno } from "@/lib/estorno";
import { somarPorTipo } from "@/lib/lista-transacoes";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

const CLASSE_COLUNAS =
  "hidden grid-cols-[64px_minmax(0,1fr)_170px_140px_130px] items-center gap-4 min-[1001px]:grid";

function indicadores(t) {
  return [
    t.numeroParcela && `${t.numeroParcela} de ${t.totalParcelas}`,
    t.ehInvestimento && (t.tipo === "SAIDA" ? "Aporte" : "Resgate"),
    // O valor de um estorno é "+" em verde, idêntico ao de um salário: sem a
    // tag, a única pista seria a conta ser um cartão (Design §12.1).
    ehEstorno(t) && "Estorno",
  ].filter(Boolean);
}

function Descricao({ texto, tags }) {
  return (
    <>
      {texto}
      {tags.map((tag) => (
        <span key={tag}>
          {" "}
          {/* O realce da linha tem a cor da tag: sem trocar, ela sumiria. */}
          <span className="mx-0.5 whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[12px] text-muted-foreground group-hover:bg-realce">
            {tag}
          </span>
        </span>
      ))}
    </>
  );
}

// Uma linha, dois desenhos: lista até 1000px, tabela a partir de 1001px.
function Linha({ transacao: t, onAbrir }) {
  const tags = indicadores(t);
  const data = formatarDiaMes(t.dataCompra);
  const ehEntrada = t.tipo === "ENTRADA";
  const valor = `${ehEntrada ? "+ " : ""}${formatarReais(t.valor)}`;
  const classeValor = cn(
    "whitespace-nowrap font-medium tabular-nums",
    ehEntrada ? "text-entrada" : "text-foreground",
  );

  return (
    <button
      type="button"
      aria-label={[
        t.descricao,
        ...tags,
        `${ehEntrada ? "entrada" : "saída"} de ${formatarReais(t.valor)}`,
        data,
        t.categoria?.nome,
        t.conta.nome,
        MODALIDADE_LABELS[t.conta.tipo],
      ]
        .filter(Boolean)
        .join(", ")}
      onClick={(e) => onAbrir(t, e.currentTarget)}
      className={cn(
        "group -mx-2.5 block w-[calc(100%+20px)] rounded-xl px-2.5 py-2 text-left text-[15px] leading-[1.4] hover:bg-muted",
        CLASSE_FOCO,
      )}
    >
      <span className="flex items-center gap-3 min-[1001px]:hidden">
        <MarcadorCor cor={t.categoria?.cor} className="h-2 w-2" />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span className="block">
            <Descricao texto={t.descricao} tags={tags} />
          </span>
          <span className="block text-[13px] text-muted-foreground">
            {[data, t.categoria?.nome].filter(Boolean).join(" · ")}
            {" · "}
            <span className="inline-block max-w-full">
              <IconeConta tipo={t.conta.tipo} className="mr-[5px] h-3.5 w-3.5 align-[-2px]" />
              {t.conta.nome}
            </span>
          </span>
        </span>
        <span className={classeValor}>{valor}</span>
      </span>

      <span className={cn(CLASSE_COLUNAS, "min-h-7")}>
        <span className="tabular-nums text-texto-secundario">{data}</span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <Descricao texto={t.descricao} tags={tags} />
        </span>
        <span className="flex min-w-0 items-center gap-2 text-texto-secundario">
          {t.categoria ? (
            <>
              <MarcadorCor cor={t.categoria.cor} className="h-2 w-2" />
              <span className="truncate">{t.categoria.nome}</span>
            </>
          ) : (
            <span className="pl-4">—</span>
          )}
        </span>
        <span className="truncate text-texto-secundario">
          <IconeConta tipo={t.conta.tipo} />
          {t.conta.nome}
        </span>
        <span className={cn(classeValor, "text-right")}>{valor}</span>
      </span>
    </button>
  );
}

function Grupo({ grupo, onAbrir }) {
  return (
    <div className="mt-2 border-t first:mt-0 first:border-t-0">
      {grupo.titulo && (
        <h2 className="pb-1 pt-4 text-[13px] font-medium leading-[1.4] text-texto-secundario">
          {grupo.titulo}
        </h2>
      )}
      {grupo.transacoes.map((t) => (
        <Linha key={t.id} transacao={t} onAbrir={onAbrir} />
      ))}
    </div>
  );
}

function resumirSoma(transacoes) {
  const { saidas, entradas } = somarPorTipo(transacoes);
  return [
    saidas > 0 && `${formatarReais(saidas)} em saídas`,
    entradas > 0 && `${formatarReais(entradas)} em entradas`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function ListaTransacoes({
  grupos,
  proximos,
  verProximos,
  onVerProximos,
  encontradas,
  mostrarSoma,
  mensagemVazia,
  onAbrir,
}) {
  const total = encontradas.length;
  const totalProximos = proximos.reduce((soma, g) => soma + g.transacoes.length, 0);

  return (
    <section aria-label="Lançamentos" className="rounded-[20px] bg-card px-5 py-2 leading-[1.4]">
      <div
        aria-live="polite"
        className="mb-1 flex flex-wrap justify-between gap-x-3 gap-y-0.5 border-b py-2.5 text-[13px] leading-[1.4] text-texto-secundario"
      >
        <span>
          {total} {total === 1 ? "lançamento" : "lançamentos"}
        </span>
        {mostrarSoma && <span className="tabular-nums">{resumirSoma(encontradas)}</span>}
      </div>

      {total === 0 ? (
        <p className="py-5 text-[14px] leading-[1.4] text-texto-secundario [overflow-wrap:anywhere]">
          {mensagemVazia}
        </p>
      ) : (
        <>
          {/* Fora da leitura de tela: cada linha já diz tudo no próprio rótulo. */}
          <div
            aria-hidden="true"
            className={cn(CLASSE_COLUNAS, "border-b py-3 text-[13px] text-texto-secundario")}
          >
            <span>Data</span>
            <span>Descrição</span>
            <span>Categoria</span>
            <span>Conta</span>
            <span className="text-right">Valor</span>
          </div>
          <div>
            {[...grupos, ...(verProximos ? proximos : [])].map((grupo) => (
              <Grupo key={grupo.chave} grupo={grupo} onAbrir={onAbrir} />
            ))}
          </div>
          {totalProximos > 0 && (
            <div className="mt-2 border-t">
              <button
                type="button"
                aria-expanded={verProximos}
                onClick={() => onVerProximos(!verProximos)}
                className={cn(CLASSE_LINHA, "text-[14px] leading-[1.4] text-foco")}
              >
                {verProximos ? "Ocultar próximos meses" : "Próximos meses"} · {totalProximos}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
