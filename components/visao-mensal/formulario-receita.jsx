"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CampoValor } from "@/components/campo-valor";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_CONTORNO,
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
  // Abre com o valor atual, e não zerado: aqui zero quer dizer "não recebi", e
  // só pode vir de quem o digitou.
  const [valorCentavos, setValorCentavos] = useState(
    Math.round((item.situacao === "naoRecebida" ? item.valorPadrao : item.valor) * 100),
  );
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

  function salvar() {
    if (valorCentavos === 0 && lancada) {
      const confirmado = window.confirm(
        `Salvar "${item.descricao}" com R$ 0,00 vai apagar o lançamento de ${formatarReais(
          item.valor,
        )}. Confirma?`,
      );
      if (!confirmado) return;
    }
    executar(ajustarReceitaPadrao, { valor: valorCentavos / 100 });
  }

  let nota = "Cria o lançamento deste mês. O valor padrão não muda.";
  if (lancada) nota = "Altera o lançamento deste mês.";
  if (valorCentavos === 0) nota = "Com R$ 0,00, a receita fica como não recebida, sem lançamento.";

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

      <p className={CLASSE_NOTA}>{nota}</p>
      {erro && (
        <p role="alert" className={CLASSE_ERRO}>
          {erro}
        </p>
      )}

      <div className={CLASSE_BOTOES}>
        {item.futuro && item.situacao !== "prevista" && (
          <button
            type="button"
            onClick={() => executar(desfazerReceitaPadrao)}
            disabled={carregando}
            className={CLASSE_BOTAO_CONTORNO}
          >
            Voltar à previsão ({formatarReais(item.valorPadrao)})
          </button>
        )}
        <button
          type="button"
          onClick={onFechar}
          disabled={carregando}
          className={cn(CLASSE_BOTAO_CANCELAR, "max-md:flex-1")}
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={salvar}
          disabled={carregando}
          className={cn(CLASSE_BOTAO_PRINCIPAL, "max-md:flex-1")}
        >
          {carregando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </div>
  );
}
