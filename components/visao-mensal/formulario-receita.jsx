"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CampoValor } from "@/components/campo-valor";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_ESQUERDA,
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_BOTOES,
  CLASSE_CAMPO,
  CLASSE_ERRO,
  CLASSE_FORMULARIO,
  CLASSE_GRADE,
  CLASSE_NOTA,
  CLASSE_ROTULO,
} from "@/components/visao-mensal/formulario";
import { ajustarReceitaPadrao, desfazerReceitaPadrao } from "@/lib/actions/valores-padrao";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";

// Ajuste de uma receita padrão só no mês exibido (spec-01 §3.31.4, Design §32.11
// e §38.5): altera o lançamento do mês, ou o cria se ainda não existe.
export function FormularioReceita({ item, mes, ano, onFechar }) {
  const router = useRouter();
  const lancada = item.situacao === "lancada";
  // Começa zerado, e não com o valor atual: o CampoValor acumula dígitos sobre
  // o que já está lá, e seria preciso apagar tudo antes de digitar o novo.
  const [valorCentavos, setValorCentavos] = useState(0);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function executar(acao, dados) {
    setErro("");
    setCarregando(true);
    const resultado = await acao({
      valorPadraoId: item.id,
      mes,
      ano,
      ...dados,
    });
    setCarregando(false);

    if (resultado?.error) {
      setErro(resultado.error);
      return;
    }
    onFechar();
    router.refresh();
  }

  return (
    <div className={CLASSE_FORMULARIO}>
      <div className={CLASSE_GRADE}>
        <CampoValor
          id={`receita-padrao-valor-${item.id}`}
          label="Valor neste mês"
          className="min-w-0 gap-1.5"
          classeCampo={CLASSE_CAMPO}
          classeRotulo={CLASSE_ROTULO}
          valorCentavos={valorCentavos}
          onChange={setValorCentavos}
        />
      </div>

      <p className={CLASSE_NOTA}>
        {lancada
          ? "Altera o lançamento deste mês."
          : "Cria o lançamento deste mês. O valor padrão não muda."}
      </p>
      {erro && (
        <p role="alert" className={CLASSE_ERRO}>
          {erro}
        </p>
      )}

      <div className={CLASSE_BOTOES}>
        {lancada && (
          <button
            type="button"
            onClick={() => executar(desfazerReceitaPadrao)}
            disabled={carregando}
            className={cn(CLASSE_BOTAO_ESQUERDA, "text-texto-secundario")}
          >
            {item.futuro
              ? `Voltar à previsão (${formatarReais(item.valorPadrao)})`
              : "Não recebi neste mês"}
          </button>
        )}
        <button
          type="button"
          onClick={onFechar}
          disabled={carregando}
          className={CLASSE_BOTAO_CANCELAR}
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => executar(ajustarReceitaPadrao, { valor: valorCentavos / 100 })}
          disabled={carregando || valorCentavos === 0}
          className={CLASSE_BOTAO_PRINCIPAL}
        >
          {carregando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </div>
  );
}
