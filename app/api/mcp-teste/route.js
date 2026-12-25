import { createHash, timingSafeEqual } from "node:crypto";

// TEMPORÁRIO — teste de conexão do Claude com um servidor MCP remoto. Responde
// se o token fixo no cabeçalho funciona nos planos pessoais, inclusive no
// celular. Remover depois do teste, junto com as exceções do middleware.
//
// Não importa lib/db de propósito: nada aqui alcança dado real.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VERSOES = ["2025-11-25", "2025-06-18", "2025-03-26"];

const FERRAMENTA = {
  name: "testar_conexao",
  description:
    "Confirma que o Claude alcança o app de finanças. Não lê nem grava dado algum.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
};

const resumo = (texto) => createHash("sha256").update(texto).digest();

function autorizado(request) {
  const esperado = process.env.MCP_TESTE_TOKEN;
  // Sem token configurado, fecha — nunca abre.
  if (!esperado) return false;
  const recebido = request.headers.get("authorization") ?? "";
  // Comparar os resumos iguala o tamanho, que timingSafeEqual exige.
  return timingSafeEqual(resumo(recebido), resumo(`Bearer ${esperado}`));
}

const resultado = (id, result) => Response.json({ jsonrpc: "2.0", id, result });
const falha = (id, code, message, status = 200) =>
  Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status });

export async function POST(request) {
  if (!autorizado(request)) {
    return new Response(null, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }

  let mensagem;
  try {
    mensagem = await request.json();
  } catch {
    return falha(null, -32700, "JSON inválido", 400);
  }

  if (mensagem?.jsonrpc !== "2.0" || typeof mensagem.method !== "string") {
    return falha(null, -32600, "Requisição inválida", 400);
  }

  const { id, method, params } = mensagem;

  // Notificação não tem id e não recebe corpo de resposta.
  if (id === undefined) return new Response(null, { status: 202 });

  switch (method) {
    case "initialize":
      return resultado(id, {
        protocolVersion: VERSOES.includes(params?.protocolVersion)
          ? params.protocolVersion
          : VERSOES[0],
        capabilities: { tools: {} },
        serverInfo: { name: "pode-compra-teste", version: "0.0.1" },
      });
    case "ping":
      return resultado(id, {});
    case "tools/list":
      return resultado(id, { tools: [FERRAMENTA] });
    case "tools/call":
      if (params?.name !== FERRAMENTA.name) {
        return falha(id, -32602, "Ferramenta desconhecida");
      }
      return resultado(id, {
        content: [{ type: "text", text: "Conexão com o Pode Comprá? funcionando." }],
      });
    default:
      return falha(id, -32601, "Método não suportado");
  }
}
