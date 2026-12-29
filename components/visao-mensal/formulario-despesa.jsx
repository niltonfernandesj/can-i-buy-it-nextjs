"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { contaInicialDespesa } from "@/lib/contas";
import { formatarReais } from "@/lib/moeda";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  consolidarDespesaPadrao,
  removerConsolidacaoDespesaPadrao,
} from "@/lib/actions/valores-padrao";
import { cn } from "@/lib/utils";

// O iPhone escreve a data por extenso ("29 de dez. de 2026"), que não cabe em
// meia largura de celular.
const CLASSE_LINHA_NO_CELULAR = "max-md:col-span-2";

// Com o `flex` do Input, o ícone do calendário não encosta à direita e sai
// cortado em campo estreito.
const CLASSE_CAMPO_DATA = cn(CLASSE_CAMPO, "block");
// Nome longo termina em reticências em vez de ser cortado rente à seta.
const CLASSE_CAMPO_SELECAO = cn(CLASSE_CAMPO, "gap-2 [&>span]:block [&>span]:truncate [&>svg]:flex-none");

function dataParaISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Pré-preenchimento da data no formulário de consolidação (Design §13.6):
// hoje quando o mês exibido é o corrente, senão o dia 1 do mês exibido.
function dataInicialConsolidacao(mes, ano) {
  const hoje = new Date();
  const ehMesAtual = hoje.getMonth() + 1 === mes && hoje.getFullYear() === ano;
  return ehMesAtual
    ? dataParaISO(hoje)
    : dataParaISO(new Date(ano, mes - 1, 1));
}

function Campo({ id, rotulo, className, children }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className={CLASSE_ROTULO}>
        {rotulo}
      </Label>
      {children}
    </div>
  );
}

// Pagamento de uma despesa padrão no mês (spec-01 §3.9, Design §13.6). Montado
// só enquanto está aberto, então sempre começa dos valores do item.
export function FormularioDespesa({
  item,
  mes,
  ano,
  contasCorrentes,
  categorias,
  onFechar,
}) {
  const router = useRouter();
  const resolvido = item.consolidado;

  const valorInicialCentavos = Math.round(
    (resolvido && !item.resolvidoSemPagar ? item.valor : item.valorPadrao) *
      100,
  );

  const [valorCentavos, setValorCentavos] = useState(valorInicialCentavos);
  const [data, setData] = useState(
    item.data
      ? dataParaISO(new Date(item.data))
      : dataInicialConsolidacao(mes, ano),
  );
  const [contaId, setContaId] = useState(contaInicialDespesa(item, contasCorrentes));
  const [categoriaId, setCategoriaId] = useState(
    item.categoriaId ?? categorias.find((c) => c.nome === "Outros")?.id ?? categorias[0]?.id ?? ""
  );
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Mexer num campo depois do primeiro toque em "Apagar" mostra que a intenção
  // era corrigir: a confirmação e o erro anterior deixam de valer.
  function aoMudar(definir) {
    return (valor) => {
      definir(valor);
      setErro("");
      setConfirmando(false);
    };
  }

  async function salvar() {
    if (valorCentavos === 0 && resolvido && !item.resolvidoSemPagar) {
      const confirmado = window.confirm(
        `Salvar "${item.descricao}" com R$ 0,00 vai apagar o lançamento de ${formatarReais(
          item.valor,
        )}. Confirma?`,
      );
      if (!confirmado) return;
    }

    setErro("");
    setConfirmando(false);
    setCarregando(true);
    const resultado = await consolidarDespesaPadrao({
      valorPadraoId: item.id,
      mesReferencia: mes,
      anoReferencia: ano,
      valor: valorCentavos / 100,
      data,
      contaId,
      categoriaId,
    });
    setCarregando(false);

    if (resultado?.error) {
      setErro(resultado.error);
      return;
    }
    onFechar();
    router.refresh();
  }

  async function apagarOuDesfazer() {
    if (!confirmando) {
      setConfirmando(true);
      return;
    }

    setCarregando(true);
    await removerConsolidacaoDespesaPadrao({
      valorPadraoId: item.id,
      mesReferencia: mes,
      anoReferencia: ano,
    });
    setCarregando(false);
    onFechar();
    router.refresh();
  }

  const idDe = (campo) => `despesa-padrao-${campo}-${item.id}`;

  return (
    <div className={CLASSE_FORMULARIO}>
      <div className={CLASSE_GRADE}>
        <CampoValor
          id={idDe("valor")}
          label="Valor"
          className={cn("min-w-0 gap-1.5", CLASSE_LINHA_NO_CELULAR)}
          classeCampo={CLASSE_CAMPO}
          classeRotulo={CLASSE_ROTULO}
          valorCentavos={valorCentavos}
          onChange={aoMudar(setValorCentavos)}
        />
        <Campo id={idDe("data")} rotulo="Data" className={CLASSE_LINHA_NO_CELULAR}>
          <Input
            id={idDe("data")}
            type="date"
            value={data}
            onChange={(e) => aoMudar(setData)(e.target.value)}
            className={CLASSE_CAMPO_DATA}
          />
        </Campo>
        <Campo id={idDe("conta")} rotulo="Conta">
          <Select value={contaId} onValueChange={aoMudar(setContaId)}>
            <SelectTrigger id={idDe("conta")} className={CLASSE_CAMPO_SELECAO}>
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {contasCorrentes.map((conta) => (
                <SelectItem key={conta.id} value={conta.id}>
                  {conta.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Campo>
        <Campo id={idDe("categoria")} rotulo="Categoria">
          <Select value={categoriaId} onValueChange={aoMudar(setCategoriaId)}>
            <SelectTrigger id={idDe("categoria")} className={CLASSE_CAMPO_SELECAO}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categorias.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Campo>
      </div>

      {valorCentavos === 0 && (
        <p className={CLASSE_NOTA}>
          Com R$ 0,00, a conta fica resolvida sem criar lançamento.
        </p>
      )}
      {erro && (
        <p role="alert" className={CLASSE_ERRO}>
          {erro}
        </p>
      )}

      <div className={CLASSE_BOTOES}>
        {resolvido && (
          <button
            type="button"
            onClick={apagarOuDesfazer}
            disabled={carregando}
            className={cn(CLASSE_BOTAO_ESQUERDA, "text-texto-alerta")}
          >
            {confirmando
              ? "Confirmar: voltar a pendente"
              : item.resolvidoSemPagar
                ? "Desfazer"
                : "Apagar lançamento"}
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
          onClick={salvar}
          disabled={carregando}
          className={CLASSE_BOTAO_PRINCIPAL}
        >
          {carregando ? "Salvando…" : resolvido ? "Salvar" : "Marcar como paga"}
        </button>
      </div>
    </div>
  );
}
