"use client";

import { TriangleAlert } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { formatarDataCurta } from "@/lib/datas";
import { ROTULO_PRODUTO, rotuloEncerramento, rotuloIndexador } from "@/lib/ativos";
import { Janela } from "@/components/janela";
import { Dialog } from "@/components/ui/dialog";
import {
  CLASSE_BOTAO_CANCELAR,
  CLASSE_BOTAO_PRINCIPAL,
} from "@/components/visao-mensal/formulario";
import { cn } from "@/lib/utils";
import { FormularioEncerrar } from "./encerrar-posicao";
import { EtiquetaVencido, avisoDeIndice, brutoDe, liquidoDe } from "./posicao";

function Fatos({ ativo, vencida }) {
  const fatos = [
    ["Líquido", formatarReais(liquidoDe(ativo))],
    ["Bruto", formatarReais(brutoDe(ativo))],
    // A base, e não o valor da compra: depois de um resgate parcial, só o que
    // continua aplicado se compara com o bruto.
    ["Aplicado", formatarReais(ativo.base)],
    ["Taxa", rotuloIndexador(ativo.indexador, ativo.taxa)],
    ["Compra", formatarDataCurta(ativo.dataAquisicao)],
    ["Vencimento", formatarDataCurta(ativo.vencimento), vencida && "text-saida-credito"],
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-3.5">
      {fatos.map(([rotulo, valor, className]) => (
        <div key={rotulo}>
          <dt className="text-[13px] text-texto-secundario">{rotulo}</dt>
          <dd className={cn("text-[16px] font-medium tabular-nums", className)}>{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

// Detalhe da posição e, na mesma janela, o formulário que a encerra (Design
// §36.5).
export function DetalhePosicao({
  ativo,
  vencida,
  aberto,
  encerrando,
  onEncerrando,
  onAbertoMudou,
  aoDevolverFoco,
}) {
  if (!ativo) return null;

  const { acao } = rotuloEncerramento(vencida);
  const aviso = avisoDeIndice(ativo);
  const fechar = () => onAbertoMudou(false);

  return (
    <Dialog open={aberto} onOpenChange={onAbertoMudou}>
      <Janela
        titulo={encerrando ? `${acao} ${ativo.emissor}` : ativo.emissor}
        etiqueta={vencida && <EtiquetaVencido />}
        subtitulo={`${ROTULO_PRODUTO[ativo.produto]} · ${ativo.conta.nome}`}
        aoDevolverFoco={aoDevolverFoco}
      >
        {encerrando ? (
          <FormularioEncerrar
            ativo={ativo}
            vencido={vencida}
            rotuloVoltar="Voltar"
            onVoltar={() => onEncerrando(false)}
            onFechar={fechar}
          />
        ) : (
          <>
            <Fatos ativo={ativo} vencida={vencida} />
            {aviso && (
              <p className="flex gap-2 text-[13px] text-texto-secundario">
                <TriangleAlert
                  aria-hidden="true"
                  strokeWidth={1.8}
                  className="mt-0.5 h-[15px] w-[15px] flex-none text-atencao"
                />
                {aviso}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={fechar} className={CLASSE_BOTAO_CANCELAR}>
                Fechar
              </button>
              <button
                type="button"
                onClick={() => onEncerrando(true)}
                className={CLASSE_BOTAO_PRINCIPAL}
              >
                {acao} posição
              </button>
            </div>
          </>
        )}
      </Janela>
    </Dialog>
  );
}
