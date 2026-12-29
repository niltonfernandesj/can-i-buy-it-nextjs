"use client";

import { useState } from "react";
import { editarTransacao, apagarTransacao } from "@/lib/actions/transacoes";
import { formatarDataCurta, formatarMesReferencia, hojeISO } from "@/lib/datas";
import { TIPO_LABELS } from "@/lib/categorias";
import { TIPO_CONTA_LABELS, TIPO_CONTA_ICONES } from "@/lib/contas";
import { CampoValor } from "@/components/campo-valor";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_NOTA,
  CLASSE_ROTULO,
} from "@/components/visao-mensal/formulario";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const CLASSE_BOTAO_DESTRUTIVO = cn("h-11 rounded-[12px] px-4 text-[14px] font-semibold", CLASSE_FOCO);

function paraISO(data) {
  const d = new Date(data);
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function CamposCompletos({ form, setForm, contas }) {
  const contasParaSelecao = contas.filter((c) => c.tipo !== "CONTA_INVESTIMENTO");
  const contasInvestimento = contas.filter((c) => c.tipo === "CONTA_INVESTIMENTO");
  const contaSelecionada = contas.find((c) => c.id === form.contaId);
  const ehContaCorrente = contaSelecionada?.tipo === "CONTA_CORRENTE";

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-tipo" className={CLASSE_ROTULO}>Tipo</Label>
        <Select value={form.tipo} onValueChange={(tipo) => setForm({ ...form, tipo })}>
          <SelectTrigger id="edit-tipo" className={CLASSE_CAMPO}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(TIPO_LABELS).map(([valor, label]) => (
              <SelectItem key={valor} value={valor}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-conta" className={CLASSE_ROTULO}>Conta</Label>
        <Select value={form.contaId} onValueChange={(contaId) => setForm({ ...form, contaId })}>
          <SelectTrigger id="edit-conta" className={CLASSE_CAMPO}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {contasParaSelecao.map((c) => {
              const IconeConta = TIPO_CONTA_ICONES[c.tipo];
              return (
                <SelectItem key={c.id} value={c.id}>
                  <span className="flex items-center gap-2">
                    <IconeConta className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    {c.nome}
                    <span className="text-xs text-muted-foreground">
                      · {TIPO_CONTA_LABELS[c.tipo]}
                    </span>
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-data" className={CLASSE_ROTULO}>Data</Label>
        <Input
          id="edit-data"
          type="date"
          // Em `flex`, o ícone do calendário sai cortado.
          className={cn(CLASSE_CAMPO, "block")}
          required
          // Condicional: um aporte não pode ir para o futuro (Requisitos
          // §3.13.5), mas uma saída comum agendada é legítima e a Projeção
          // depende dela. Aplicar sempre tiraria essa capacidade.
          max={form.ehInvestimento ? hojeISO() : undefined}
          value={form.dataCompra}
          onChange={(e) => setForm({ ...form, dataCompra: e.target.value })}
        />
      </div>

      {/* Sem checkbox desde o M34: esta tela edita e apaga, não cria nem
          converte. Uma saída comum não vira aporte por edição — apaga-se e
          lança-se em /investimentos (Requisitos §3.14.5). O seletor de conta
          fica, condicionado ao que a transação **já é**, para dar como
          corrigir a corretora de um aporte existente. */}
      {ehContaCorrente && form.ehInvestimento && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="edit-contaInvestimentoId" className={CLASSE_ROTULO}>Conta de investimento</Label>
          <Select
            value={form.contaInvestimentoId}
            onValueChange={(v) => setForm({ ...form, contaInvestimentoId: v })}
          >
            <SelectTrigger id="edit-contaInvestimentoId" className={CLASSE_CAMPO}>
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {contasInvestimento.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}

function ConfirmarExclusao({ transacao, ehParcela, ehLinhaBloqueada, onVoltar, onApagado }) {
  const [carregando, setCarregando] = useState(false);

  async function apagar(propagarParaRestantes) {
    setCarregando(true);
    const resultado = await apagarTransacao(transacao.id, { propagarParaRestantes });
    setCarregando(false);

    if (resultado?.error) {
      window.alert(resultado.error);
      return;
    }
    onApagado();
  }

  return (
    <div className="flex flex-col gap-3.5">
      <p className={CLASSE_NOTA}>
        {ehParcela &&
          `Esta é a parcela ${transacao.numeroParcela} de ${transacao.totalParcelas}. Apagar só esta parcela, ou também as parcelas restantes desta compra?`}
        {!ehLinhaBloqueada && "Esta ação não pode ser desfeita."}
      </p>

      {/* No celular os três botões não cabem numa linha: empilhados, com
          "Voltar" por último. */}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <button
          type="button"
          onClick={onVoltar}
          disabled={carregando}
          className={CLASSE_BOTAO_CANCELAR}
        >
          Voltar
        </button>
        {ehLinhaBloqueada && (
          <Button
            variant="destructive"
            className={CLASSE_BOTAO_DESTRUTIVO}
            onClick={() => apagar(true)}
            disabled={carregando}
          >
            Apagar esta e as restantes
          </Button>
        )}
        <Button
          variant="destructive"
          className={CLASSE_BOTAO_DESTRUTIVO}
          onClick={() => apagar(false)}
          disabled={carregando}
        >
          {ehLinhaBloqueada ? "Apagar só esta" : "Apagar"}
        </Button>
      </div>
    </div>
  );
}

function DetalheTransacaoConteudo({ transacao, contas, categorias, onSalvo, onApagado }) {
  const ehParcela = transacao.parcelamentoId !== null;
  const ehLinhaBloqueada = ehParcela;
  const podePropagar = ehParcela ? transacao.numeroParcela < transacao.totalParcelas : false;

  const [modo, setModo] = useState("detalhe"); // "detalhe" | "confirmarExclusao"
  const [form, setForm] = useState({
    tipo: transacao.tipo,
    contaId: transacao.contaId,
    valorCentavos: Math.round(transacao.valor * 100),
    categoriaId: transacao.categoriaId ?? "",
    descricao: transacao.descricao,
    dataCompra: paraISO(transacao.dataCompra),
    ehInvestimento: transacao.ehInvestimento,
    contaInvestimentoId: transacao.contaInvestimentoId ?? "",
    propagarParaRestantes: false,
  });
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  if (modo === "confirmarExclusao") {
    return (
      <ConfirmarExclusao
        transacao={transacao}
        ehParcela={ehParcela}
        ehLinhaBloqueada={ehLinhaBloqueada}
        onVoltar={() => setModo("detalhe")}
        onApagado={onApagado}
      />
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    const dados = ehLinhaBloqueada
      ? { valor: form.valorCentavos / 100, descricao: form.descricao, categoriaId: form.categoriaId }
      : {
          tipo: form.tipo,
          valor: form.valorCentavos / 100,
          descricao: form.descricao,
          categoriaId: form.categoriaId,
          contaId: form.contaId,
          dataCompra: form.dataCompra,
          ehInvestimento: form.ehInvestimento,
          contaInvestimentoId: form.ehInvestimento ? form.contaInvestimentoId : undefined,
        };

    const resultado = await editarTransacao(transacao.id, dados, {
      propagarParaRestantes: ehLinhaBloqueada ? form.propagarParaRestantes : false,
    });

    setCarregando(false);

    if (resultado?.error) {
      setErro(resultado.error);
      return;
    }

    onSalvo();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <p className={CLASSE_NOTA}>
        Data do lançamento: {formatarDataCurta(transacao.dataCompra)} · Mês de referência:{" "}
        {formatarMesReferencia(transacao.mesReferencia, transacao.anoReferencia)}
      </p>

      {ehParcela && (
        <p className={CLASSE_NOTA}>
          Parcela {transacao.numeroParcela} de {transacao.totalParcelas} — conta, data e tipo não
          são editáveis numa parcela.
        </p>
      )}

      {!ehLinhaBloqueada && <CamposCompletos form={form} setForm={setForm} contas={contas} />}

      <CampoValor
        id="edit-valor"
        label={ehParcela ? "Valor da parcela" : "Valor"}
        className="gap-1.5"
        classeCampo={CLASSE_CAMPO}
        classeRotulo={CLASSE_ROTULO}
        valorCentavos={form.valorCentavos}
        onChange={(valorCentavos) => setForm({ ...form, valorCentavos })}
      />

      {/* Aporte e resgate não têm categoria (Design §21.2) — o campo some em
          vez de aparecer vazio. Um select em branco convidaria a preencher o
          que a regra manda deixar nulo. */}
      {!form.ehInvestimento && (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-categoria" className={CLASSE_ROTULO}>Categoria</Label>
        <Select
          value={form.categoriaId}
          onValueChange={(categoriaId) => setForm({ ...form, categoriaId })}
        >
          <SelectTrigger id="edit-categoria" className={CLASSE_CAMPO}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {/* Ativas + a categoria atual desta transação, mesmo inativa: sem
                isso, editar só o valor de um lançamento antigo forçaria trocar
                a categoria junto (Design §18.3). */}
            {categorias
              .filter((c) => c.ativa || c.id === transacao.categoriaId)
              .map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                  {!c.ativa && <span className="ml-2 text-xs text-muted-foreground">(inativa)</span>}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-descricao" className={CLASSE_ROTULO}>Descrição</Label>
        <Input
          id="edit-descricao"
          className={CLASSE_CAMPO}
          required
          value={form.descricao}
          onChange={(e) => setForm({ ...form, descricao: e.target.value })}
        />
      </div>

      {podePropagar && (
        <div className="flex min-h-11 items-center gap-2.5">
          <Checkbox
            id="edit-propagar"
            checked={form.propagarParaRestantes}
            onCheckedChange={(v) => setForm({ ...form, propagarParaRestantes: v })}
          />
          <Label htmlFor="edit-propagar" className="text-[14px] font-normal leading-[1.4]">Aplicar às parcelas restantes desta compra</Label>
        </div>
      )}

      {erro && <p className={CLASSE_ERRO}>{erro}</p>}

      <div className="flex justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setModo("confirmarExclusao")}
          className={cn(
            "h-11 rounded-[10px] px-1 text-[14px] text-texto-alerta transition-colors hover:text-foreground",
            CLASSE_FOCO,
          )}
        >
          Apagar
        </button>
        <button type="submit" disabled={carregando} className={CLASSE_BOTAO_PRINCIPAL}>
          {carregando ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

// Preso à base no celular, centralizado no computador (Design §33.5). As
// classes de animação desfazem as do DialogContent, que partem do centro.
const CLASSE_JANELA = cn(
  "max-h-[90dvh] gap-3.5 overflow-y-auto border-borda-campo bg-card px-5 pt-4 leading-[1.4]",
  "rounded-b-none rounded-t-[24px] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-b-none sm:rounded-t-[24px]",
  "max-md:bottom-0 max-md:left-0 max-md:top-auto max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:border-x-0 max-md:border-b-0",
  "max-md:data-[state=open]:slide-in-from-left-0 max-md:data-[state=open]:slide-in-from-bottom-full max-md:data-[state=open]:zoom-in-100",
  "max-md:data-[state=closed]:slide-out-to-left-0 max-md:data-[state=closed]:slide-out-to-bottom-full max-md:data-[state=closed]:zoom-out-100",
  "md:max-w-[480px] md:rounded-[24px] md:px-6 md:pb-6",
);

export function DetalheTransacaoDialog({
  transacao,
  contas,
  categorias,
  open,
  onOpenChange,
  onFechar,
  abridorRef,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={CLASSE_JANELA}
        // Sem um Trigger do Radix, o foco se perderia ao fechar.
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          abridorRef.current?.focus();
        }}
      >
        <DialogTitle className="flex min-h-9 items-center text-[18px] leading-[1.4] tracking-normal">
          Detalhe da transação
        </DialogTitle>
        {transacao && (
          <DetalheTransacaoConteudo
            key={transacao.id}
            transacao={transacao}
            contas={contas}
            categorias={categorias}
            onSalvo={onFechar}
            onApagado={onFechar}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
