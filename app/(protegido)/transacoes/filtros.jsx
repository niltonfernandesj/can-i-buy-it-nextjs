import { useRef, useState } from "react";
import { ListFilter, Search, X } from "lucide-react";
import { IconeConta } from "@/components/icone-conta";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { CLASSE_BOTAO_PRINCIPAL, CLASSE_CAMPO } from "@/components/visao-mensal/formulario";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MODALIDADE_LABELS } from "@/lib/contas";
import { cn } from "@/lib/utils";

// Card só no computador; no celular os controles ficam sobre o fundo.
export const CLASSE_CARD_TOPO =
  "flex flex-col gap-3 md:gap-4 md:rounded-[24px] md:bg-card md:p-5";

const CLASSE_LIMPAR = cn("h-11 rounded-[10px] px-1 text-[14px] text-foco", CLASSE_FOCO);

// Item do Radix não aceita valor vazio.
const TODAS = "todas";

function CampoBusca({ busca, onBusca }) {
  const campoRef = useRef(null);

  return (
    <div className="relative min-w-0 flex-1 md:flex-[2_1_340px]">
      <Search
        aria-hidden="true"
        strokeWidth={1.8}
        className="pointer-events-none absolute left-3.5 top-[13px] h-[18px] w-[18px] text-muted-foreground"
      />
      <Input
        ref={campoRef}
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Buscar em todos os meses"
        placeholder="Buscar"
        value={busca}
        onChange={(e) => onBusca(e.target.value)}
        className={cn(CLASSE_CAMPO, "bg-card pl-10 pr-11 font-normal md:bg-background")}
      />
      {busca && (
        <button
          type="button"
          aria-label="Limpar busca"
          onClick={() => {
            onBusca("");
            campoRef.current?.focus();
          }}
          className={cn(
            "absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-[12px] text-texto-secundario",
            CLASSE_FOCO,
          )}
        >
          <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}

// Só as contas têm modalidade; categoria usa os mesmos controles sem ela.
function nomeCompleto({ nome, modalidade }) {
  return modalidade ? `${nome} (${modalidade})` : nome;
}

function CampoFiltro({ rotulo, rotuloTodas, opcoes, valor, onMudar }) {
  return (
    <div className="hidden min-w-0 md:block md:flex-[1_1_150px]">
      <Select value={valor ?? TODAS} onValueChange={(v) => onMudar(v === TODAS ? null : v)}>
        <SelectTrigger aria-label={rotulo} className={CLASSE_CAMPO}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={TODAS}>{rotuloTodas}</SelectItem>
          {opcoes.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.modalidade && <IconeConta tipo={o.tipo} />}
              {o.nome}
              {o.modalidade && <span className="sr-only"> ({o.modalidade})</span>}
              {o.ativa === false && (
                <span className="ml-2 text-xs text-muted-foreground">(inativa)</span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Opcoes({ titulo, opcoes, valor, onMudar }) {
  return (
    <div role="group" aria-label={titulo} className="flex flex-col gap-3.5">
      <span className="text-[13px] leading-[1.4] text-texto-secundario">{titulo}</span>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const escolhida = o.id === valor;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={escolhida}
              aria-label={`${nomeCompleto(o)}${o.ativa === false ? " (inativa)" : ""}`}
              onClick={() => onMudar(escolhida ? null : o.id)}
              className={cn(
                "min-h-11 max-w-full rounded-full border px-3.5 text-[14px] leading-[1.4] [overflow-wrap:anywhere]",
                CLASSE_FOCO,
                escolhida
                  ? "border-primary bg-primary font-semibold text-primary-foreground"
                  : "border-borda-campo hover:bg-realce",
              )}
            >
              {o.modalidade && <IconeConta tipo={o.tipo} />}
              {o.nome}
              {o.ativa === false && " (inativa)"}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FolhaFiltros({ ativos, onLimpar, quantidade, children }) {
  const [aberta, setAberta] = useState(false);

  return (
    <Sheet open={aberta} onOpenChange={setAberta}>
      <SheetTrigger
        className={cn(
          "flex h-11 flex-none items-center gap-2 whitespace-nowrap rounded-[12px] border border-borda-campo px-3.5 text-[15px] leading-[1.4] hover:bg-muted md:hidden",
          CLASSE_FOCO,
        )}
      >
        <ListFilter aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
        {ativos > 0 ? `Filtros · ${ativos}` : "Filtros"}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto rounded-t-[24px] border-borda-campo bg-card px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3"
      >
        {/* O × da folha ocupa o canto: "Limpar" para antes dele. */}
        <div className="flex min-h-11 items-center justify-between pr-9">
          <SheetTitle className="text-[18px] leading-[1.4]">Filtros</SheetTitle>
          {ativos > 0 && (
            <button type="button" onClick={onLimpar} className={CLASSE_LIMPAR}>
              Limpar
            </button>
          )}
        </div>
        {children}
        <button
          type="button"
          onClick={() => setAberta(false)}
          className={cn(CLASSE_BOTAO_PRINCIPAL, "flex-none")}
        >
          {quantidade === 0
            ? "Nenhum lançamento"
            : `Ver ${quantidade} ${quantidade === 1 ? "lançamento" : "lançamentos"}`}
        </button>
      </SheetContent>
    </Sheet>
  );
}

export function Filtros({
  busca,
  onBusca,
  filtros,
  onFiltros,
  onLimpar,
  contas,
  categorias,
  quantidade,
}) {
  // Conta de investimento nunca é a conta principal de um lançamento: o
  // filtro por ela daria sempre vazio.
  const contasFiltraveis = contas
    .filter((c) => c.tipo !== "CONTA_INVESTIMENTO")
    .map((c) => ({ ...c, modalidade: MODALIDADE_LABELS[c.tipo] }));
  const mudarConta = (contaId) => onFiltros({ ...filtros, contaId });
  const mudarCategoria = (categoriaId) => onFiltros({ ...filtros, categoriaId });

  const etiquetas = [
    { item: contasFiltraveis.find((c) => c.id === filtros.contaId), tirar: () => mudarConta(null) },
    {
      item: categorias.find((c) => c.id === filtros.categoriaId),
      tirar: () => mudarCategoria(null),
    },
  ].filter((e) => e.item);

  return (
    <>
      <div className="flex gap-2 md:flex-wrap md:gap-3">
        <CampoBusca busca={busca} onBusca={onBusca} />
        <FolhaFiltros ativos={etiquetas.length} onLimpar={onLimpar} quantidade={quantidade}>
          <Opcoes
            titulo="Conta"
            opcoes={contasFiltraveis}
            valor={filtros.contaId}
            onMudar={mudarConta}
          />
          <Opcoes
            titulo="Categoria"
            opcoes={categorias}
            valor={filtros.categoriaId}
            onMudar={mudarCategoria}
          />
        </FolhaFiltros>
        <CampoFiltro
          rotulo="Conta"
          rotuloTodas="Todas as contas"
          opcoes={contasFiltraveis}
          valor={filtros.contaId}
          onMudar={mudarConta}
        />
        <CampoFiltro
          rotulo="Categoria"
          rotuloTodas="Todas as categorias"
          opcoes={categorias}
          valor={filtros.categoriaId}
          onMudar={mudarCategoria}
        />
        {etiquetas.length > 0 && (
          <button
            type="button"
            onClick={onLimpar}
            className={cn(CLASSE_LIMPAR, "hidden md:block")}
          >
            Limpar
          </button>
        )}
      </div>

      {etiquetas.length > 0 && (
        <div className="flex flex-wrap gap-2 md:hidden">
          {etiquetas.map(({ item, tirar }) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Remover filtro ${nomeCompleto(item)}`}
              onClick={tirar}
              className={cn(
                "flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-realce pl-3.5 pr-2.5 text-[14px] leading-[1.4] hover:bg-realce-hover",
                CLASSE_FOCO,
              )}
            >
              <span className="truncate">{nomeCompleto(item)}</span>
              <X aria-hidden="true" className="h-4 w-4 flex-none" strokeWidth={1.8} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
