import { flushSync } from "react-dom";
import { CircleDollarSign, CreditCard, Plus, X } from "lucide-react";
import { CampoValor } from "@/components/campo-valor";
import { CampoSenha } from "@/components/painel-marca/campo-senha";
import {
  CLASSE_BOTAO,
  CLASSE_CAMPO,
  CLASSE_COM_ERRO,
  CLASSE_ROTULO,
} from "@/components/painel-marca/formulario";
import { Input } from "@/components/ui/input";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { LIMITE_GASTOS, meioSugerido, SUGESTOES_GASTO } from "@/lib/primeiro-acesso";
import { SENHA_MIN_CARACTERES } from "@/lib/senha";
import { cn } from "@/lib/utils";

const CLASSE_DICA = "text-[14px] leading-[1.4] text-texto-secundario";

const classeDoCampo = (id, erro) =>
  cn(CLASSE_CAMPO, "placeholder:font-normal", erro?.campos.includes(id) && CLASSE_COM_ERRO);

const acessibilidade = (id, erro) =>
  erro?.campos.includes(id) ? { "aria-invalid": true, "aria-describedby": "erro-etapa" } : {};

function Campo({ id, rotulo, erro, onMudar, ...props }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={CLASSE_ROTULO}>
        {rotulo}
      </label>
      <Input
        id={id}
        autoComplete="off"
        onChange={(e) => onMudar(e.target.value)}
        className={classeDoCampo(id, erro)}
        {...acessibilidade(id, erro)}
        {...props}
      />
    </div>
  );
}

const CampoDia = ({ onMudar, ...props }) => (
  <Campo
    inputMode="numeric"
    maxLength={2}
    onMudar={(valor) => onMudar(valor.replace(/\D/g, ""))}
    {...props}
  />
);

const PLANO = [
  "Criar a sua senha",
  "Cadastrar sua primeira conta bancária",
  "Cadastrar seu cartão de crédito, se usar",
  "Cadastrar seus rendimentos recorrentes",
  "Cadastrar seus gastos recorrentes",
];

export function Abertura({ completo }) {
  if (!completo) return <p className={CLASSE_DICA}>Falta só criar a sua senha.</p>;

  return (
    <>
      <p className={CLASSE_DICA}>Antes, cinco coisas rápidas:</p>
      <ol className="flex flex-col gap-0.5">
        {PLANO.map((item, i) => (
          <li key={item} className="flex min-h-11 items-center gap-3 leading-[1.4]">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 flex-none place-items-center rounded-full bg-realce text-[14px] font-semibold"
            >
              {i + 1}
            </span>
            {item}
          </li>
        ))}
      </ol>
    </>
  );
}

export function EtapaSenha({ email, senha, mudar, visivel, aoAlternar, erro }) {
  const campo = (id, rotulo, chave, extras) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={CLASSE_ROTULO}>
        {rotulo}
      </label>
      <CampoSenha
        id={id}
        autoComplete="new-password"
        visivel={visivel}
        value={senha[chave]}
        onChange={(e) => mudar({ [chave]: e.target.value })}
        className={classeDoCampo(id, erro)}
        {...acessibilidade(id, erro)}
        {...extras}
      />
    </div>
  );

  return (
    <>
      {/* Para o gerenciador de senhas guardar a nova junto do email certo. */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      {campo("senha-nova", "Nova senha", "nova", { aoAlternar })}
      {campo("senha-repetida", "Repita a senha", "repetida")}
      <p className={CLASSE_DICA}>Use pelo menos {SENHA_MIN_CARACTERES} caracteres.</p>
    </>
  );
}

export function EtapaConta({ dados: { conta }, mudar, erro }) {
  return (
    <Campo
      id="conta-nome"
      rotulo="Nome da conta"
      placeholder="Ex.: Banco do Brasil"
      value={conta.nome}
      onMudar={(nome) => mudar("conta", { nome })}
      erro={erro}
    />
  );
}

export function EtapaCartao({ dados: { cartao }, mudar, erro }) {
  const mudarCampo = (campo) => (valor) => mudar("cartao", { [campo]: valor });

  return (
    <>
      <Campo
        id="cartao-nome"
        rotulo="Nome do cartão"
        placeholder="Ex.: Nubank"
        value={cartao.nome}
        onMudar={mudarCampo("nome")}
        erro={erro}
      />
      <div className="grid grid-cols-2 gap-3">
        <CampoDia
          id="cartao-fechamento"
          rotulo="Fecha no dia"
          value={cartao.fechamento}
          onMudar={mudarCampo("fechamento")}
          erro={erro}
        />
        <CampoDia
          id="cartao-vencimento"
          rotulo="Vence no dia"
          value={cartao.vencimento}
          onMudar={mudarCampo("vencimento")}
          erro={erro}
        />
      </div>
    </>
  );
}

export function EtapaReceita({ dados: { receita }, mudar, erro }) {
  const mudarCampo = (campo) => (valor) => mudar("receita", { [campo]: valor });

  return (
    <>
      <Campo
        id="receita-descricao"
        rotulo="O que é"
        value={receita.descricao}
        onMudar={mudarCampo("descricao")}
        erro={erro}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-3">
        <CampoValor
          id="receita-valor"
          label="Valor"
          valorCentavos={receita.valor}
          onChange={mudarCampo("valor")}
          className="min-w-0 gap-1.5"
          classeRotulo={CLASSE_ROTULO}
          classeCampo={classeDoCampo("receita-valor", erro)}
        />
        <CampoDia
          id="receita-dia"
          rotulo="Cai no dia"
          value={receita.dia}
          onMudar={mudarCampo("dia")}
          erro={erro}
        />
      </div>
    </>
  );
}

const MEIOS = [
  { valor: "DEBITO", rotulo: "Débito", Icone: CircleDollarSign },
  { valor: "CREDITO", rotulo: "Crédito", Icone: CreditCard },
];

function EscolhaMeio({ rotulo, valor, onMudar }) {
  return (
    <div
      role="group"
      aria-label={rotulo}
      className="grid h-[52px] min-w-0 grid-cols-[auto_auto] rounded-[14px] border border-borda-campo bg-background p-[3px] min-[360px]:grid-cols-2"
    >
      {MEIOS.map((meio) => (
        <button
          key={meio.valor}
          type="button"
          aria-pressed={valor === meio.valor}
          onClick={() => onMudar(meio.valor)}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1 rounded-[10px] text-[14px] transition-colors min-[360px]:gap-1.5",
            CLASSE_FOCO,
            valor === meio.valor
              ? "bg-realce-hover font-semibold text-foreground"
              : "font-medium text-texto-secundario hover:text-foreground",
          )}
        >
          <meio.Icone className="h-4 w-4 flex-none" strokeWidth={1.8} aria-hidden="true" />
          {meio.rotulo}
        </button>
      ))}
    </div>
  );
}

// Com cartão, cada gasto tem duas linhas: a escolha não cabe ao lado do valor.
function LinhaGasto({ gasto, i, usaCartao, onMudar, onRemover, erro }) {
  const nome = gasto.nome.trim() || "gasto";

  const valor = (
    <CampoValor
      id={`gasto-valor-${i}`}
      ariaLabel={`Valor de ${nome}`}
      valorCentavos={gasto.valor}
      onChange={(novo) => onMudar({ valor: novo })}
      className="min-w-0"
      classeCampo={classeDoCampo(`gasto-valor-${i}`, erro)}
    />
  );

  return (
    <div
      role="group"
      aria-label={nome}
      className={cn(
        "grid items-center gap-2",
        usaCartao
          ? "grid-cols-[minmax(0,1fr)_40px] border-b pb-3.5"
          : "-mb-1 grid-cols-[minmax(0,1fr)_122px_40px]",
      )}
    >
      <Input
        id={`gasto-nome-${i}`}
        aria-label="Nome do gasto"
        placeholder="Nome"
        autoComplete="off"
        value={gasto.nome}
        onChange={(e) => onMudar({ nome: e.target.value })}
        className={classeDoCampo(`gasto-nome-${i}`, erro)}
        {...acessibilidade(`gasto-nome-${i}`, erro)}
      />
      {!usaCartao && valor}
      <button
        type="button"
        aria-label={`Remover ${nome}`}
        onClick={onRemover}
        className={cn(
          "grid h-11 place-items-center rounded-[11px] text-texto-secundario transition-colors hover:text-foreground",
          CLASSE_FOCO,
        )}
      >
        <X className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {usaCartao && (
        <div className="col-span-2 grid grid-cols-[122px_minmax(0,1fr)] gap-2">
          {valor}
          <EscolhaMeio
            rotulo={`Como você paga ${nome}`}
            valor={gasto.meio}
            onMudar={(meio) => onMudar({ meio })}
          />
        </div>
      )}
    </div>
  );
}

export function EtapaGastos({ dados: { cartao, gastos }, mudar, erro }) {
  const { lista } = gastos;
  const mudarLista = (nova) => mudar("gastos", { lista: nova });
  const mudarGasto = (i, valores) =>
    mudarLista(lista.map((gasto, k) => (k === i ? { ...gasto, ...valores } : gasto)));

  // flushSync: no iPhone, o teclado só abre se o foco for dado dentro do toque.
  function adicionar(nome) {
    flushSync(() =>
      mudarLista([...lista, { nome, valor: 0, meio: meioSugerido(nome, cartao.usa) }]),
    );
    document.getElementById(`gasto-${nome ? "valor" : "nome"}-${lista.length}`)?.focus();
  }

  const sugestoes = SUGESTOES_GASTO.filter((nome) => !lista.some((gasto) => gasto.nome === nome));

  return (
    <>
      {lista.map((gasto, i) => (
        <LinhaGasto
          key={i}
          gasto={gasto}
          i={i}
          usaCartao={cartao.usa}
          onMudar={(valores) => mudarGasto(i, valores)}
          onRemover={() => mudarLista(lista.filter((_, k) => k !== i))}
          erro={erro}
        />
      ))}
      {lista.length < LIMITE_GASTOS && (
        <>
          <p className={CLASSE_DICA}>Toque para adicionar:</p>
          <div className="-mt-1 flex flex-wrap gap-2">
            {[...sugestoes, "Outro"].map((nome) => (
              <button
                key={nome}
                type="button"
                onClick={() => adicionar(nome === "Outro" ? "" : nome)}
                className={cn(
                  "flex h-11 items-center gap-1.5 rounded-full bg-realce pl-[11px] pr-3.5 text-[14px] font-medium transition-colors hover:bg-realce-hover",
                  CLASSE_FOCO,
                )}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {nome}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function Botoes({ nota, rodape, rotulo, enviando, aoPular, rotuloPular = "Fazer depois" }) {
  return (
    <>
      {nota && (
        <p className="rounded-[14px] bg-muted px-3.5 py-3 text-[14px] leading-[1.4] text-texto-secundario">
          {nota}
        </p>
      )}
      <button type="submit" disabled={enviando} className={CLASSE_BOTAO}>
        {rotulo}
      </button>
      {aoPular && (
        <button
          type="button"
          disabled={enviando}
          onClick={aoPular}
          className={cn(
            "-mt-1.5 h-[52px] rounded-[14px] font-medium text-texto-secundario transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
            CLASSE_FOCO,
          )}
        >
          {rotuloPular}
        </button>
      )}
      {rodape && <p className={cn(CLASSE_DICA, "text-center")}>{rodape}</p>}
    </>
  );
}
