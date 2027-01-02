import { ChevronRight, PiggyBank } from "lucide-react";
import { formatarReais } from "@/lib/moeda";
import { cn } from "@/lib/utils";
import { LinkNavegacao } from "@/components/navegacao/navegacao-imediata";
import { Bloco, CLASSE_FOCO, MensagemBloco } from "@/components/visao-mensal/bloco";
import { CLASSE_BOTAO_CANCELAR } from "@/components/visao-mensal/formulario";
import { Aportar } from "./movimentar-conta";
import { RegistrarAtivo } from "./registrar-ativo";
import { MenuDaConta } from "./menu-da-conta";

const CLASSE_ACAO = cn(
  CLASSE_BOTAO_CANCELAR,
  "flex-1 whitespace-nowrap px-2.5 md:flex-none md:px-4",
);

function Saldo({ rotulo, valor, className }) {
  return (
    <div className="md:text-right">
      <div className="text-[13px] text-texto-secundario">{rotulo}</div>
      <div className={cn("whitespace-nowrap text-[15px] font-medium tabular-nums", className)}>
        {formatarReais(valor)}
      </div>
    </div>
  );
}

// As ações são por conta, e não por grupo da Carteira: um botão de registro
// dentro de um grupo sugeriria que o ativo herda aquela estratégia (Requisitos
// §3.13.4).
export function ContasDeInvestimento({ contas, contasCorrentes }) {
  return (
    <Bloco
      titulo="Contas de investimento"
      Icone={PiggyBank}
      corIcone="text-investimento"
      resumo={contas.length === 1 ? "1 conta" : `${contas.length} contas`}
    >
      {contas.length === 0 && (
        <>
          <MensagemBloco>Nenhuma conta de investimento cadastrada.</MensagemBloco>
          <LinkNavegacao
            href="/contas?nova=investimento"
            className={cn(
              "-mt-2 mb-1 flex min-h-11 w-fit items-center gap-1.5 rounded-[10px] font-semibold underline underline-offset-4 transition-colors hover:text-primary-hover",
              CLASSE_FOCO,
            )}
          >
            Cadastrar conta de investimento
            <ChevronRight className="h-4 w-4 flex-none" aria-hidden="true" />
          </LinkNavegacao>
        </>
      )}
      {contas.map((conta, i) => (
        <div
          key={conta.id}
          className={cn(
            "grid gap-3 py-3.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-8 min-[1001px]:grid-cols-[minmax(90px,1fr)_auto_auto]",
            i > 0 && "border-t",
          )}
        >
          <h3 className="min-w-0 text-[16px] font-medium [overflow-wrap:anywhere]">{conta.nome}</h3>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-[120px_120px] md:gap-4">
            <Saldo rotulo="Investido" valor={conta.investido} />
            <Saldo rotulo="Parado" valor={conta.emConta} className="text-entrada" />
          </div>
          <div className="flex gap-2 md:col-span-2 md:justify-end min-[1001px]:col-span-1">
            <Aportar conta={conta} contasCorrentes={contasCorrentes} className={CLASSE_ACAO} />
            <RegistrarAtivo conta={conta} className={CLASSE_ACAO} />
            <MenuDaConta conta={conta} contasCorrentes={contasCorrentes} />
          </div>
        </div>
      ))}
    </Bloco>
  );
}
