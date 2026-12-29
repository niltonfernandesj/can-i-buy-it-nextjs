"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import {
  Bloco,
  CLASSE_LINHA,
  LinhaRecolhivel,
  MensagemBloco,
} from "@/components/visao-mensal/bloco";
import { FormularioDespesa } from "@/components/visao-mensal/formulario-despesa";
import { LinhaLancamento } from "@/components/visao-mensal/linha-lancamento";
import { TIPO_CONTA_ICONES } from "@/lib/contas";
import { formatarDiaMes } from "@/lib/datas";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

function somar(lista, valorDe) {
  return lista.reduce((total, item) => total + (valorDe(item) ?? 0), 0);
}

function plural(n, singular, varios) {
  return `${n} ${n === 1 ? singular : varios}`;
}

// A linha inteira é o alvo do toque, e continua visível com o formulário
// aberto logo abaixo dela.
function LinhaConta({ item, mesEncerrado, aberta, onAlternar, children }) {
  const resolvida = item.consolidado;

  return (
    <div>
      <button
        type="button"
        aria-expanded={aberta}
        aria-label={resolvida ? `Editar ${item.descricao}` : undefined}
        onClick={onAlternar}
        className={cn(CLASSE_LINHA, "leading-[1.4]", resolvida ? "text-[14px]" : "text-[16px]")}
      >
        {resolvida ? (
          <span className="grid h-[22px] w-[22px] flex-none place-items-center rounded-full bg-barra-livre text-background">
            <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
          </span>
        ) : (
          <span className="h-[22px] w-[22px] flex-none rounded-full border-2 border-circulo-pendente" />
        )}
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          {item.descricao}
          {resolvida && (
            <span className="text-[13px] text-muted-foreground">
              {" "}
              {item.resolvidoSemPagar ? "sem pagamento" : formatarDiaMes(item.data)}
            </span>
          )}
        </span>
        {/* Em mês encerrado a pendente não entra no total (Design §13.6), e um
            número fora da conta confundiria. */}
        {!resolvida && mesEncerrado ? (
          <span className="text-[14px] text-texto-secundario">não registrado</span>
        ) : (
          <span className="whitespace-nowrap tabular-nums">
            {formatarReais(resolvida ? (item.valor ?? 0) : item.valorPadrao)}
          </span>
        )}
      </button>
      {aberta && children}
    </div>
  );
}

// Tudo o que sai no débito (spec-01 §3.25.3, Design §32.6): contas a pagar
// abertas ao carregar, resolvidas e outras saídas recolhidas, nunca misturadas. O total é só
// o que já saiu, como em Faturas: os dois somam o "Já gasto" do mês.
export function SaidasDebito({
  mes,
  ano,
  total,
  itens,
  outrasSaidas,
  mesEncerrado,
  contasCorrentes,
  categorias,
}) {
  const [formularioId, setFormularioId] = useState(null);
  const [verPendentes, setVerPendentes] = useState(true);
  const [verResolvidas, setVerResolvidas] = useState(false);
  const [verOutras, setVerOutras] = useState(false);

  const pendentes = itens.filter((i) => !i.consolidado);
  const resolvidas = itens.filter((i) => i.consolidado);

  // Recolher não pode deixar um formulário aberto escondido, que reapareceria
  // ao abrir a lista de novo.
  function fecharFormularioDe(lista) {
    if (lista.some((i) => i.id === formularioId)) setFormularioId(null);
  }

  const linha = (item) => (
    <LinhaConta
      key={item.id}
      item={item}
      mesEncerrado={mesEncerrado}
      aberta={formularioId === item.id}
      onAlternar={() => setFormularioId((atual) => (atual === item.id ? null : item.id))}
    >
      <FormularioDespesa
        item={item}
        mes={mes}
        ano={ano}
        contasCorrentes={contasCorrentes}
        categorias={categorias}
        onFechar={() => setFormularioId(null)}
      />
    </LinhaConta>
  );

  return (
    <Bloco titulo="Saídas no débito" Icone={TIPO_CONTA_ICONES.CONTA_CORRENTE} corIcone="text-barra-gasto" total={total}>
      {pendentes.length > 0 && (
        <LinhaRecolhivel
          rotulo={
            mesEncerrado
              ? plural(pendentes.length, "não registrada", "não registradas")
              : `${pendentes.length} a pagar · ${formatarReais(somar(pendentes, (i) => i.valorPadrao))}`
          }
          primeira
          aberta={verPendentes}
          onAlternar={() => {
            if (verPendentes) fecharFormularioDe(pendentes);
            setVerPendentes(!verPendentes);
          }}
        >
          {pendentes.map(linha)}
        </LinhaRecolhivel>
      )}

      {itens.length > 0 && pendentes.length === 0 && (
        <MensagemBloco>Tudo resolvido neste mês.</MensagemBloco>
      )}
      {itens.length === 0 && outrasSaidas.length === 0 && (
        <MensagemBloco>Nenhuma saída no débito neste mês.</MensagemBloco>
      )}

      {resolvidas.length > 0 && (
        <LinhaRecolhivel
          rotulo={`${plural(resolvidas.length, "resolvida", "resolvidas")} · ${formatarReais(
            somar(resolvidas, (i) => i.valor),
          )}`}
          aberta={verResolvidas}
          onAlternar={() => {
            if (verResolvidas) fecharFormularioDe(resolvidas);
            setVerResolvidas(!verResolvidas);
          }}
          className="pb-2"
        >
          {resolvidas.map(linha)}
        </LinhaRecolhivel>
      )}

      {outrasSaidas.length > 0 && (
        <LinhaRecolhivel
          rotulo={`${plural(outrasSaidas.length, "outra saída", "outras saídas")} · ${formatarReais(
            somar(outrasSaidas, (t) => t.valor),
          )}`}
          primeira={itens.length === 0}
          aberta={verOutras}
          onAlternar={() => setVerOutras(!verOutras)}
          className="pb-3"
        >
          {outrasSaidas.map((t) => (
            <LinhaLancamento
              key={t.id}
              cor={t.categoria?.cor}
              descricao={t.descricao}
              detalhe={formatarDiaMes(t.dataCompra)}
              valor={t.valor}
            />
          ))}
        </LinhaRecolhivel>
      )}
    </Bloco>
  );
}
