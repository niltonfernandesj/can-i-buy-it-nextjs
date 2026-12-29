import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_NOTA,
  CLASSE_ROTULO,
} from "@/components/visao-mensal/formulario";
import { CampoValor } from "@/components/campo-valor";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Campos dos formulários de investimento (Design §36.6). No celular cada um
// ocupa a linha inteira, menos os que recebem `metade`.

export const CLASSE_GRADE = "grid grid-cols-2 gap-x-3 gap-y-3.5";

function classeLargura({ metade, inteira }) {
  if (inteira) return "col-span-2";
  return metade ? undefined : "max-md:col-span-2";
}

function Campo({ id, rotulo, dica, metade, inteira, children }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", classeLargura({ metade, inteira }))}>
      <Label htmlFor={id} className={CLASSE_ROTULO}>
        {rotulo}
      </Label>
      {children}
      {dica && <span className={CLASSE_NOTA}>{dica}</span>}
    </div>
  );
}

export function CampoTexto({ id, rotulo, dica, metade, inteira, onMudar, className, ...props }) {
  return (
    <Campo id={id} rotulo={rotulo} dica={dica} metade={metade} inteira={inteira}>
      <Input
        id={id}
        className={cn(CLASSE_CAMPO, className)}
        onChange={(e) => onMudar(e.target.value)}
        {...props}
      />
    </Campo>
  );
}

// `block`: em `flex`, o ícone do calendário sai cortado.
export function CampoData(props) {
  return <CampoTexto type="date" required className="block" {...props} />;
}

export function CampoDinheiro({ id, rotulo, dica, inteira, centavos, onMudar }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", classeLargura({ inteira }))}>
      <CampoValor
        id={id}
        label={rotulo}
        className="gap-1.5"
        classeCampo={CLASSE_CAMPO}
        classeRotulo={CLASSE_ROTULO}
        valorCentavos={centavos}
        onChange={onMudar}
      />
      {dica && <span className={CLASSE_NOTA}>{dica}</span>}
    </div>
  );
}

// `opcoes`: pares [valor, rótulo].
export function CampoSelecao({ id, rotulo, metade, inteira, opcoes, valor, onMudar }) {
  return (
    <Campo id={id} rotulo={rotulo} metade={metade} inteira={inteira}>
      {/* Dentro de um form, o Radix avisa valor vazio quando a lista de opções
          muda, e isso apagaria a escolha que acabou de ser feita. */}
      <Select value={valor} onValueChange={(v) => v && onMudar(v)}>
        <SelectTrigger
          id={id}
          // Nome longo termina em reticências em vez de ser cortado na seta.
          className={cn(CLASSE_CAMPO, "gap-2 [&>span]:block [&>span]:truncate [&>svg]:flex-none")}
        >
          <SelectValue placeholder="Selecione" />
        </SelectTrigger>
        <SelectContent>
          {opcoes.map(([v, nome]) => (
            <SelectItem key={v} value={v}>
              {nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Campo>
  );
}

// Escolha entre poucas opções de nome curto, todas à vista.
export function CampoOpcoes({ rotulo, opcoes, valor, onMudar }) {
  return (
    <div role="group" aria-label={rotulo} className="col-span-2 flex flex-col gap-1.5">
      <span className={CLASSE_ROTULO}>{rotulo}</span>
      <div className="flex flex-wrap gap-2">
        {opcoes.map(([v, nome]) => (
          <button
            key={v}
            type="button"
            aria-pressed={valor === v}
            onClick={() => onMudar(v)}
            className={cn(
              "min-h-11 rounded-full border px-3.5 text-[14px] transition-colors",
              CLASSE_FOCO,
              valor === v
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-borda-campo hover:bg-realce",
            )}
          >
            {nome}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Rodape({ erro, carregando, rotulo, rotuloCarregando, rotuloVoltar = "Cancelar", onVoltar }) {
  return (
    <>
      {erro && (
        <p role="alert" className={CLASSE_ERRO}>
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onVoltar}
          disabled={carregando}
          className={CLASSE_BOTAO_CANCELAR}
        >
          {rotuloVoltar}
        </button>
        <button type="submit" disabled={carregando} className={CLASSE_BOTAO_PRINCIPAL}>
          {carregando ? rotuloCarregando : rotulo}
        </button>
      </div>
    </>
  );
}
