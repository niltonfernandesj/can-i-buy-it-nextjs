import { useRef, useState } from "react";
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
import { CLASSE_FOCO, CLASSE_LINHA, MensagemBloco, Seta } from "@/components/visao-mensal/bloco";
import {
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO,
  CLASSE_ROTULO,
} from "@/components/visao-mensal/formulario";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

const TITULO = "Simular compra";

function hojeISO() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// "YYYY-MM-DD" (formato de <input type="date">) precisa virar data local —
// new Date(string) trataria como UTC meia-noite e "voltaria" um dia em fusos
// atrás de UTC, corrompendo o cálculo de fatura (mesmo cuidado de
// lib/actions/transacoes.js, aqui reimplementado porque roda no cliente).
function dataLocalDoInput(valor) {
  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return null;
  const [, ano, mes, dia] = partes;
  return new Date(Number(ano), Number(mes) - 1, Number(dia));
}

function formInicial() {
  return { cartaoId: "", data: hojeISO(), valorCentavos: 0, numeroParcelas: "2" };
}

function TituloBloco({ className }) {
  return (
    <div className={cn("border-b py-2.5", className)}>
      <h2 className="text-[16px] font-semibold leading-[1.4]">{TITULO}</h2>
    </div>
  );
}

function Resumo({ simulacao, cartao, parcelasNaJanela, onLimpar }) {
  const { valorTotal, numeroParcelas } = simulacao;

  return (
    <div className="flex items-center justify-between gap-3 border-t py-2">
      <p className="min-w-0 text-[15px] tabular-nums [overflow-wrap:anywhere]">
        {formatarReais(valorTotal)} em {numeroParcelas}x no {cartao.nome}
        <span className="block text-[13px] text-texto-secundario">
          {parcelasNaJanela} de {numeroParcelas}{" "}
          {numeroParcelas === 1 ? "parcela dentro" : "parcelas dentro"} dos 12 meses
        </span>
      </p>
      <button
        type="button"
        onClick={onLimpar}
        className={cn(
          "-mr-3 h-11 flex-none rounded-[12px] px-3 text-[14px] text-foco transition-colors hover:bg-muted",
          CLASSE_FOCO,
        )}
      >
        Limpar
      </button>
    </div>
  );
}

// Formulário e resumo da simulação (Design §34.5). No celular começa
// recolhido; a partir de `md` está sempre aberto, e `aberto` não tem efeito.
export function SimularCompra({ cartoes, simulacao, parcelasNaJanela, onSimular, onLimpar }) {
  const [form, setForm] = useState(formInicial);
  const [aberto, setAberto] = useState(false);
  const tituloRef = useRef(null);
  const cartaoRef = useRef(null);

  // O controle acionado some ao recolher ou limpar. O título só existe para o
  // foco no celular; oculto por CSS, `focus()` nele não faz nada.
  function devolverFoco() {
    const titulo = tituloRef.current;
    if (titulo?.offsetParent) titulo.focus();
    else cartaoRef.current?.focus();
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSimular({
      cartaoId: form.cartaoId,
      data: dataLocalDoInput(form.data),
      valorTotal: form.valorCentavos / 100,
      numeroParcelas: Number(form.numeroParcelas),
    });
    setAberto(false);
    // No computador nada some, e o foco fica no botão.
    if (tituloRef.current?.offsetParent) tituloRef.current.focus();
  }

  function limpar() {
    setForm(formInicial());
    onLimpar();
    devolverFoco();
  }

  const classeBloco = "rounded-[20px] bg-card px-5 py-2 leading-[1.4]";

  if (cartoes.length === 0) {
    return (
      <section aria-label={TITULO} className={classeBloco}>
        <TituloBloco />
        <MensagemBloco>Cadastre um cartão de crédito em Contas para simular uma compra.</MensagemBloco>
      </section>
    );
  }

  return (
    <section aria-label={TITULO} className={classeBloco}>
      <h2 className="md:hidden">
        <button
          ref={tituloRef}
          type="button"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
          className={cn(CLASSE_LINHA, "justify-between text-[16px] font-semibold leading-[1.4]")}
        >
          {TITULO}
          <Seta aberta={aberto} />
        </button>
      </h2>
      <TituloBloco className="hidden md:block" />

      <form
        onSubmit={handleSubmit}
        className={cn(
          "grid-cols-2 items-end gap-3 border-t pb-3 pt-3.5 md:grid md:border-t-0 min-[1001px]:grid-cols-[repeat(4,minmax(0,1fr))_auto]",
          aberto ? "grid" : "hidden",
        )}
      >
        <div className="flex min-w-0 flex-col gap-1.5 max-md:col-span-2">
          <Label htmlFor="simCartao" className={CLASSE_ROTULO}>
            Cartão
          </Label>
          <Select value={form.cartaoId} onValueChange={(cartaoId) => setForm({ ...form, cartaoId })}>
            <SelectTrigger
              ref={cartaoRef}
              id="simCartao"
              className={cn(CLASSE_CAMPO, "gap-2 [&>span]:block [&>span]:truncate [&>svg]:flex-none")}
            >
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {cartoes.map((cartao) => (
                <SelectItem key={cartao.id} value={cartao.id}>
                  {cartao.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Linha inteira no celular: o iPhone escreve a data por extenso. */}
        <div className="flex min-w-0 flex-col gap-1.5 max-md:col-span-2">
          <Label htmlFor="simData" className={CLASSE_ROTULO}>
            Data da compra
          </Label>
          <Input
            id="simData"
            type="date"
            required
            value={form.data}
            onChange={(e) => setForm({ ...form, data: e.target.value })}
            // Em `flex`, o ícone do calendário sai cortado.
            className={cn(CLASSE_CAMPO, "block")}
          />
        </div>

        <CampoValor
          id="simValor"
          label="Valor total"
          valorCentavos={form.valorCentavos}
          onChange={(valorCentavos) => setForm({ ...form, valorCentavos })}
          className="min-w-0 gap-1.5"
          classeCampo={CLASSE_CAMPO}
          classeRotulo={CLASSE_ROTULO}
        />

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="simParcelas" className={CLASSE_ROTULO}>
            Nº de parcelas
          </Label>
          <Input
            id="simParcelas"
            type="number"
            inputMode="numeric"
            min={1}
            required
            value={form.numeroParcelas}
            onChange={(e) => setForm({ ...form, numeroParcelas: e.target.value })}
            className={CLASSE_CAMPO}
          />
        </div>

        <button
          type="submit"
          disabled={!form.cartaoId || form.valorCentavos === 0}
          className={cn(CLASSE_BOTAO_PRINCIPAL, "col-start-2 min-[1001px]:col-start-auto")}
        >
          Simular
        </button>
      </form>

      <div aria-live="polite">
        {simulacao && (
          <Resumo
            simulacao={simulacao}
            cartao={cartoes.find((c) => c.id === simulacao.cartaoId)}
            parcelasNaJanela={parcelasNaJanela}
            onLimpar={limpar}
          />
        )}
      </div>
    </section>
  );
}
