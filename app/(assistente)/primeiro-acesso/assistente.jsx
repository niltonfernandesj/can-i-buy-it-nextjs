"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CLASSE_ERRO, CLASSE_FORMULARIO } from "@/components/painel-marca/formulario";
import { PainelMarca } from "@/components/painel-marca/painel-marca";
import { concluirAssistente, criarSenha, salvarRascunho } from "@/lib/actions/primeiro-acesso";
import { limparRascunho, validarEtapa } from "@/lib/primeiro-acesso";
import { ERRO_SENHA_CURTA, SENHA_MIN_CARACTERES } from "@/lib/senha";
import {
  Abertura,
  Botoes,
  EtapaCartao,
  EtapaConta,
  EtapaGastos,
  EtapaReceita,
  EtapaSenha,
} from "./etapas";

const DURACAO_DO_FIM = 1700;
const SENHA_VAZIA = { nova: "", repetida: "" };

// O que cada botão grava na etapa. Continuar depois de ter pulado a faz valer.
const AO_CONTINUAR = {
  cartao: { usa: true },
  receita: { pulada: false },
  gastos: { pulados: false },
};
const AO_PULAR = { cartao: { usa: false }, receita: { pulada: true }, gastos: { pulados: true } };

// A ação que não chega ao servidor também precisa de uma resposta na tela.
async function executar(acao) {
  try {
    return await acao();
  } catch {
    return { error: "Não deu para salvar. Confira a conexão e tente de novo." };
  }
}

function validarSenha({ nova, repetida }) {
  if (nova.length < SENHA_MIN_CARACTERES) {
    return { mensagem: ERRO_SENHA_CURTA, campos: ["senha-nova"] };
  }
  if (nova !== repetida) {
    return { mensagem: "As duas senhas não são iguais.", campos: ["senha-repetida"] };
  }
  return null;
}

/** Primeiro acesso (Requisitos §3.36, Design §43). `etapas` diz o que falta. */
export function Assistente({ nome, email, familia, etapas, inicio, comSenha, rascunho }) {
  const router = useRouter();
  const completo = etapas.includes("conta");
  const [etapa, setEtapa] = useState(inicio);
  const [dados, setDados] = useState(rascunho);
  const [senhaCriada, setSenhaCriada] = useState(comSenha);
  const [senha, setSenha] = useState(SENHA_VAZIA);
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [erro, setErro] = useState(null); // { mensagem, campos }
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (etapa !== "fim") return;
    const relogio = setTimeout(() => {
      router.replace("/visao-mensal");
      router.refresh();
    }, DURACAO_DO_FIM);
    return () => clearTimeout(relogio);
  }, [etapa, router]);

  function recusar(novoErro) {
    setErro(novoErro);
    document.getElementById(novoErro.campos[0])?.focus();
  }

  function mudar(parte, valores) {
    setErro(null);
    setDados((atuais) => ({ ...atuais, [parte]: { ...atuais[parte], ...valores } }));
  }

  function mudarSenha(valores) {
    setErro(null);
    setSenha((atual) => ({ ...atual, ...valores }));
  }

  function irPara(destino, novos = dados) {
    setErro(null);
    setSenha(SENHA_VAZIA);
    setSenhaVisivel(false);
    setDados(novos);
    setEtapa(destino);
    // Sem esperar nem avisar: o que vale é o envio do fim, que leva tudo.
    if (completo) salvarRascunho({ ...novos, etapa: destino }).catch(() => {});
  }

  async function avancar(novos = dados) {
    const proxima = etapas[etapas.indexOf(etapa) + 1];
    if (proxima) return irPara(proxima, novos);

    // Só a senha: o assistente já tinha sido concluído.
    if (etapas.length > 1) {
      setEnviando(true);
      const { error } = await executar(() => concluirAssistente(novos));
      setEnviando(false);
      if (error) return setErro({ mensagem: error, campos: [] });
    }
    setErro(null);
    setEtapa("fim");
  }

  async function enviarSenha() {
    if (senhaCriada && !senha.nova && !senha.repetida) return avancar();

    const invalida = validarSenha(senha);
    if (invalida) return recusar(invalida);

    setEnviando(true);
    const { error } = await executar(() => criarSenha({ nova: senha.nova }));
    setEnviando(false);
    if (error) return recusar({ mensagem: error, campos: ["senha-nova"] });

    // Depois de avançar: antes, o título mudaria no meio do envio.
    await avancar();
    setSenhaCriada(true);
    setSenha(SENHA_VAZIA);
  }

  const comEscolha = (escolhas) => ({ ...dados, [etapa]: { ...dados[etapa], ...escolhas[etapa] } });

  function aoEnviar(e) {
    e.preventDefault();
    if (etapa === "senha") return enviarSenha();

    const novos = comEscolha(AO_CONTINUAR);
    const invalida = validarEtapa(etapa, novos);
    if (invalida) return recusar(invalida);
    return avancar(novos);
  }

  // limparRascunho: sem cartão, passa para débito os gastos no crédito.
  const pular = () => avancar(limparRascunho(comEscolha(AO_PULAR)));

  if (etapa === "fim") {
    return (
      <PainelMarca
        chave={etapa}
        formato="fim"
        titulo="Tudo pronto!"
        frase={
          etapas.length > 1 && !completo ? "Vou abrir o mês da família." : "Vou abrir o seu mês."
        }
        pulando
      />
    );
  }

  const props = { dados, mudar, erro };
  const posicao = etapas.indexOf(etapa);
  const ultima = posicao === etapas.length - 1;

  const TELAS = {
    abertura: {
      titulo: `Oi, ${nome}!`,
      frase: completo
        ? "Eu te ajudo a saber quanto ainda dá para gastar no mês."
        : `A família ${familia} já usa o app. Aqui, todos veem e lançam tudo juntos.`,
      conteudo: <Abertura completo={completo} />,
      botao: "Vamos lá",
    },
    senha: {
      titulo: senhaCriada ? "A sua senha está criada" : "Crie a sua senha",
      frase: senhaCriada
        ? "Preencha de novo só se quiser trocar."
        : etapas.length > 1
          ? "A que você recebeu era só para o primeiro acesso."
          : "A que você recebeu é provisória.",
      conteudo: (
        <EtapaSenha
          email={email}
          senha={senha}
          mudar={mudarSenha}
          visivel={senhaVisivel}
          aoAlternar={() => setSenhaVisivel((visivel) => !visivel)}
          erro={erro}
        />
      ),
      botao: ultima ? "Entrar no app" : "Continuar",
    },
    conta: {
      titulo: "Onde cai o seu dinheiro?",
      // A posição do campo depende da largura, que o servidor não conhece.
      frase: (
        <>
          Cadastre aqui <span className="md:hidden">embaixo</span>
          <span className="max-md:hidden">ao lado</span> a conta corrente que você usa no seu dia a
          dia.
        </>
      ),
      conteudo: <EtapaConta {...props} />,
      botao: "Continuar",
      rodape: "Dá pra mudar e criar outras depois, em Contas.",
    },
    cartao: {
      titulo: "Você usa cartão de crédito?",
      frase: "O fechamento define em que fatura cai cada compra.",
      conteudo: <EtapaCartao {...props} />,
      botao: "Continuar",
      rodape: "Dá pra alterar esse cartão e cadastrar outros depois, em Contas.",
      aoPular: pular,
      rotuloPular: "Não uso cartão",
    },
    receita: {
      titulo: "Você tem alguma receita recorrente?",
      frase: "Qualquer tipo de pagamento que caia todo mês, com previsibilidade.",
      conteudo: <EtapaReceita {...props} />,
      botao: "Continuar",
      nota: "Você pode alterar ou cadastrar outras receitas recorrentes depois.",
      aoPular: pular,
    },
    gastos: {
      titulo: "Você tem gastos recorrentes?",
      frase: dados.cartao.usa
        ? "Os de todo mês, no débito ou no crédito."
        : "Os de todo mês, no débito, Pix ou dinheiro.",
      conteudo: <EtapaGastos {...props} />,
      botao: "Concluir",
      nota: "Você pode alterar ou cadastrar outros gastos recorrentes depois.",
      aoPular: pular,
    },
  };
  const tela = TELAS[etapa];

  return (
    <PainelMarca
      chave={etapa}
      formato={etapa === "abertura" ? "abertura" : "etapa"}
      titulo={tela.titulo}
      frase={tela.frase}
      progresso={completo && posicao > 0 ? { etapa: posicao, total: etapas.length - 1 } : null}
      aoVoltar={posicao > 0 && !enviando ? () => irPara(etapas[posicao - 1]) : null}
      senhaVisivel={senhaVisivel}
    >
      {/* `key`: sem ela, o React reaproveitaria o campo de uma etapa na outra. */}
      <form key={etapa} noValidate onSubmit={aoEnviar} className={CLASSE_FORMULARIO}>
        {tela.conteudo}
        {erro && (
          <p id="erro-etapa" role="alert" className={CLASSE_ERRO}>
            {erro.mensagem}
          </p>
        )}
        <Botoes
          nota={tela.nota}
          rodape={tela.rodape}
          rotulo={enviando ? "Salvando..." : tela.botao}
          enviando={enviando}
          aoPular={tela.aoPular}
          rotuloPular={tela.rotuloPular}
        />
      </form>
    </PainelMarca>
  );
}
