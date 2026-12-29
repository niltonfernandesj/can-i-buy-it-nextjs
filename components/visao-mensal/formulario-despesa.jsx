"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatarReais } from "@/lib/moeda";
import { Button } from "@/components/ui/button";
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
  consolidarDespesaPadrao,
  removerConsolidacaoDespesaPadrao,
} from "@/lib/actions/valores-padrao";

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
  const [contaId, setContaId] = useState(item.contaId ?? "");
  const [categoriaId, setCategoriaId] = useState(
    item.categoriaId ?? categorias.find((c) => c.nome === "Outros")?.id ?? categorias[0]?.id ?? ""
  );
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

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
    const mensagem = item.resolvidoSemPagar
      ? `Desfazer "${item.descricao}"? Volta a pendente.`
      : `Apagar o lançamento de "${item.descricao}" (${formatarReais(item.valor)})? Volta a pendente.`;
    if (!window.confirm(mensagem)) return;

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

  return (
    <div className="flex flex-col gap-3 pb-4 pt-1.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <CampoValor
          id={`despesa-padrao-valor-${item.id}`}
          label="Valor"
          className="sm:w-32"
          valorCentavos={valorCentavos}
          onChange={setValorCentavos}
        />
        <div className="flex flex-col gap-2 sm:w-40">
          <Label htmlFor={`despesa-padrao-data-${item.id}`}>Data</Label>
          <Input
            id={`despesa-padrao-data-${item.id}`}
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </div>
        <div className="flex flex-1 flex-col gap-2 sm:min-w-[10rem]">
          <Label htmlFor={`despesa-padrao-conta-${item.id}`}>Conta</Label>
          <Select value={contaId} onValueChange={setContaId}>
            <SelectTrigger id={`despesa-padrao-conta-${item.id}`}>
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
        </div>
        <div className="flex flex-1 flex-col gap-2 sm:min-w-[9rem]">
          <Label htmlFor={`despesa-padrao-categoria-${item.id}`}>
            Categoria
          </Label>
          <Select value={categoriaId} onValueChange={setCategoriaId}>
            <SelectTrigger id={`despesa-padrao-categoria-${item.id}`}>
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
        </div>
      </div>

      {erro && <p className="text-sm text-texto-alerta">{erro}</p>}

      <div className="flex items-center justify-between gap-2">
        {resolvido ? (
          <button
            type="button"
            onClick={apagarOuDesfazer}
            disabled={carregando}
            className="text-xs text-texto-alerta underline underline-offset-2 hover:text-foreground"
          >
            {item.resolvidoSemPagar ? "Desfazer" : "Apagar lançamento"}
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFechar}
            disabled={carregando}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={salvar}
            disabled={carregando}
          >
            {carregando ? "Salvando..." : resolvido ? "Salvar" : "Consolidar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
