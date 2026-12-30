"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { classeAnimacaoSwipe, useSwipeMes } from "@/components/deslize-mes";
import { SeletorPeriodo, deslocarMes } from "@/components/visao-mensal/seletor-periodo";
import { EsqueletoBlocos, EsqueletoDisponivel } from "@/components/visao-mensal/esqueleto";
import { BlocoPrincipal } from "@/components/visao-mensal/bloco-principal";
import { PrimeirosPassos } from "@/components/visao-mensal/primeiros-passos";
import { SaidasDebito } from "@/components/visao-mensal/saidas-debito";
import { Faturas } from "@/components/visao-mensal/faturas";
import { Entradas } from "@/components/visao-mensal/entradas";
import { Investimentos } from "@/components/visao-mensal/investimentos";

const ESPERA_ESQUELETO_MS = 150;

// Um mês guardado pelo Next chega em instantes, e o esqueleto só piscaria.
function useDemorou(pendente) {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    if (!pendente) return;
    const espera = setTimeout(() => setDemorou(true), ESPERA_ESQUELETO_MS);
    return () => {
      clearTimeout(espera);
      setDemorou(false);
    };
  }, [pendente]);
  return demorou;
}

export function VisaoMensalClient({
  mes,
  ano,
  entradas,
  saidasDebito,
  faturas,
  investimentos,
  itensReceitaPadrao,
  itensDespesaPadraoDebito,
  mesEncerrado,
  contasCorrentes,
  categorias,
  composicaoEntradas,
  composicaoDebito,
  composicaoCredito,
  totalInvestimentos,
  disponivel,
  primeirosPassos,
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  // O mês pedido por último. Vale na tela desde o toque; os dados chegam depois
  // (Design §41), e cada toque parte dele, não do mês que ainda está carregado.
  const [alvo, setAlvo] = useState({ mes, ano, direcao: null });
  const exibido = pendente ? alvo : { mes, ano };
  const demorou = useDemorou(pendente);
  const carregando = pendente && demorou;

  function irPara(novoMes, novoAno, direcao = null) {
    if (novoMes === exibido.mes && novoAno === exibido.ano) return;
    setAlvo({ mes: novoMes, ano: novoAno, direcao });
    // O Next faria isto só na chegada dos dados, num salto.
    window.scrollTo(0, 0);
    iniciar(() => router.push(`/visao-mensal?mes=${novoMes}&ano=${novoAno}`));
  }

  // A chave do bloco principal muda só quando o mês chega por arrasto; pelas
  // setas fica igual, e a barra anima em vez de ser recriada (Design §32.5).
  // Depois do esqueleto, que já deslizou, o conteúdo entra parado.
  const [transicao, setTransicao] = useState({ mes, ano, chave: 0, direcao: null });
  if (transicao.mes !== mes || transicao.ano !== ano) {
    const direcao = demorou ? null : alvo.direcao;
    setTransicao({ mes, ano, chave: transicao.chave + (direcao ? 1 : 0), direcao });
  }
  const classeDeslize = classeAnimacaoSwipe(transicao.direcao);

  function arrastar(direcao, n) {
    const vizinho = deslocarMes(exibido.mes, exibido.ano, n);
    irPara(vizinho.mes, vizinho.ano, direcao);
  }
  const { onTouchStart, onTouchEnd } = useSwipeMes(
    () => arrastar("anterior", -1),
    () => arrastar("proxima", 1),
  );

  // Pedir outro mês durante o carregamento recria o esqueleto, e ele desliza de novo.
  const chaveEsqueleto = `${alvo.mes}-${alvo.ano}`;
  const classeEsqueleto = classeAnimacaoSwipe(alvo.direcao);

  return (
    <div
      aria-busy={pendente}
      className="flex flex-col gap-5"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <BlocoPrincipal
        seletor={
          <SeletorPeriodo mes={exibido.mes} ano={exibido.ano} onIrPara={irPara} ehTitulo />
        }
        esqueleto={
          carregando && <EsqueletoDisponivel key={chaveEsqueleto} className={classeEsqueleto} />
        }
        entradas={composicaoEntradas.total}
        composicaoDebito={composicaoDebito}
        composicaoCredito={composicaoCredito}
        totalInvestimentos={totalInvestimentos}
        disponivel={disponivel}
        faltaReceita={
          primeirosPassos && !primeirosPassos.receita && composicaoEntradas.total === 0
        }
        chaveDeslize={transicao.chave}
        classeDeslize={classeDeslize}
      />

      {/* Daqui para baixo a chave por mês permanece: é ela que fecha um
          formulário aberto ao trocar de mês. */}
      {carregando ? (
        <EsqueletoBlocos key={chaveEsqueleto} className={classeEsqueleto} />
      ) : (
        <div key={`${mes}-${ano}`} className={cn("flex flex-col gap-5", classeDeslize)}>
          {primeirosPassos && <PrimeirosPassos feitos={primeirosPassos} />}
          <SaidasDebito
            mes={mes}
            ano={ano}
            total={composicaoDebito.real}
            itens={itensDespesaPadraoDebito}
            outrasSaidas={saidasDebito}
            mesEncerrado={mesEncerrado}
            contasCorrentes={contasCorrentes}
            categorias={categorias}
          />
          <Faturas faturas={faturas} composicaoCredito={composicaoCredito} />
          <Entradas
            mes={mes}
            ano={ano}
            total={composicaoEntradas.total}
            receitas={itensReceitaPadrao}
            outrasEntradas={entradas}
          />
          <Investimentos total={totalInvestimentos} aportes={investimentos} />
        </div>
      )}
    </div>
  );
}
