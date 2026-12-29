"use client";

import { MESES, formatarMesCurto } from "@/lib/datas";
import { formatarReais } from "@/lib/moeda";
import { indiceDoMes, mesDoIndice } from "@/lib/receita-padrao";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ANOS_ATRAS = 5;
const ANOS_A_FRENTE = 10;

// Dois Select porque `type="month"` não funciona no Safari do computador.
function MesAno({ id, rotulo, valor, onChange, anoAtual, disabled }) {
  const { mes, ano } = mesDoIndice(valor);
  const primeiro = Math.min(anoAtual - ANOS_ATRAS, ano);
  const ultimo = Math.max(anoAtual + ANOS_A_FRENTE, ano);
  const anos = Array.from({ length: ultimo - primeiro + 1 }, (_, i) => primeiro + i);

  return (
    <div className="flex gap-2">
      <Select
        value={String(mes)}
        onValueChange={(v) => v && onChange(indiceDoMes(Number(v), ano))}
        disabled={disabled}
      >
        <SelectTrigger id={id} aria-label={`${rotulo}: mês`} className="min-w-0 flex-1">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MESES.map((nome, i) => (
            <SelectItem key={nome} value={String(i + 1)}>
              {nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={String(ano)}
        onValueChange={(v) => v && onChange(indiceDoMes(mes, Number(v)))}
        disabled={disabled}
      >
        <SelectTrigger aria-label={`${rotulo}: ano`} className="w-24 flex-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {anos.map((a) => (
            <SelectItem key={a} value={String(a)}>
              {a}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Lista de meses para um aviso: "mar/27, abr/27". */
export function listarMeses(meses) {
  return meses.map(({ mes, ano }) => formatarMesCurto(mes, ano)).join(", ");
}

// O que só receita padrão tem (spec-01 §3.31.1 e §3.31.3). `form.inicio` e
// `form.fim` são meses em número corrido; `fim` null é sem fim.
export function CamposReceita({ form, setForm, contasCorrentes, item, mesAtual, anoAtual }) {
  const lancamentos = item?.lancamentos;
  const apagados =
    form.fim === null
      ? []
      : (lancamentos?.futuros ?? []).filter(({ mes, ano }) => indiceDoMes(mes, ano) > form.fim);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="conta-ENTRADA">Conta</Label>
          <Select
            value={form.contaId}
            onValueChange={(contaId) => contaId && setForm({ ...form, contaId })}
          >
            <SelectTrigger id="conta-ENTRADA">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {contasCorrentes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="dia-ENTRADA">Dia do mês</Label>
          <Input
            id="dia-ENTRADA"
            type="number"
            inputMode="numeric"
            min={1}
            max={31}
            required
            value={form.diaDoMes}
            onChange={(e) => setForm({ ...form, diaDoMes: e.target.value })}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="inicio-ENTRADA">A partir de</Label>
          <MesAno
            id="inicio-ENTRADA"
            rotulo="A partir de"
            valor={form.inicio}
            onChange={(inicio) => setForm({ ...form, inicio })}
            anoAtual={anoAtual}
            // Mudar o início não desfaz o que já foi lançado.
            disabled={lancamentos?.temRegistro}
          />
        </div>
        {form.fim !== null && (
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="fim-ENTRADA">Vale até</Label>
            <MesAno
              id="fim-ENTRADA"
              rotulo="Vale até"
              valor={form.fim}
              onChange={(fim) => setForm({ ...form, fim })}
              anoAtual={anoAtual}
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="tem-fim-ENTRADA"
          checked={form.fim !== null}
          onCheckedChange={(marcado) =>
            setForm({
              ...form,
              fim: marcado ? Math.max(form.inicio, indiceDoMes(mesAtual, anoAtual)) : null,
            })
          }
        />
        <Label htmlFor="tem-fim-ENTRADA" className="font-normal">
          Definir até quando vale
        </Label>
      </div>
      {apagados.length > 0 && (
        <p className="text-sm text-atencao">
          {apagados.length === 1
            ? `O lançamento de ${listarMeses(apagados)} será apagado.`
            : `Os lançamentos de ${listarMeses(apagados)} serão apagados.`}
        </p>
      )}

      {lancamentos?.valorMesAtual != null && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="atualizar-mes-ENTRADA"
            checked={form.atualizarMesAtual}
            onCheckedChange={(v) => setForm({ ...form, atualizarMesAtual: Boolean(v) })}
          />
          <Label htmlFor="atualizar-mes-ENTRADA" className="font-normal leading-[1.4]">
            Atualizar também o lançamento de {MESES[mesAtual - 1].toLowerCase()} (
            {formatarReais(lancamentos.valorMesAtual)})
          </Label>
        </div>
      )}
    </>
  );
}
