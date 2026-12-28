import { streamText } from "ai";
import { after } from "next/server";
import { lerConfig } from "@/lib/chatConfig";
import { montarInstrucoes } from "@/lib/chatPrompt";
import { modeloIA } from "@/lib/provedorIA";
import { descarregarUso, reservarMensagem } from "@/lib/usoChat";

export const runtime = "nodejs";
export const maxDuration = 30;

// Limites para segurar o custo mensal da IA.
const MAX_MENSAGENS = 12;
const MAX_CARACTERES = 1200;
const MAX_POR_JANELA = 20;
const JANELA_MS = 10 * 60 * 1000;

// Contador por IP em memória. Em hospedagem serverless vale por instância, o que já barra abuso simples.
const acessos = new Map<string, { total: number; expira: number }>();

function passouDoLimite(ip: string) {
  const agora = Date.now();
  const atual = acessos.get(ip);
  if (!atual || atual.expira < agora) {
    if (acessos.size > 5000) acessos.clear();
    acessos.set(ip, { total: 1, expira: agora + JANELA_MS });
    return false;
  }
  atual.total += 1;
  return atual.total > MAX_POR_JANELA;
}

type Mensagem = { role: "user" | "assistant"; content: string };

function limparMensagens(entrada: unknown): Mensagem[] | null {
  if (!Array.isArray(entrada)) return null;
  const mensagens: Mensagem[] = [];
  for (const item of entrada.slice(-MAX_MENSAGENS)) {
    if (!item || typeof item !== "object") return null;
    const { role, content } = item as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const texto = content.trim().slice(0, MAX_CARACTERES);
    if (texto) mensagens.push({ role, content: texto });
  }
  if (mensagens.length === 0 || mensagens[mensagens.length - 1].role !== "user") return null;
  return mensagens;
}

export async function POST(req: Request) {
  const config = await lerConfig();
  if (!config.openaiApiKey) {
    return Response.json({ erro: "Chat não configurado." }, { status: 503 });
  }

  const ip =
    req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";
  if (passouDoLimite(ip)) {
    return Response.json({ erro: "Muitas mensagens em pouco tempo." }, { status: 429 });
  }

  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return Response.json({ erro: "Requisição inválida." }, { status: 400 });
  }

  const mensagens = limparMensagens((corpo as { messages?: unknown } | null)?.messages);
  if (!mensagens) {
    return Response.json({ erro: "Requisição inválida." }, { status: 400 });
  }

  // Só conta no teto diário depois de validar o pedido.
  const recusa = await reservarMensagem(ip, config.limiteDiario);
  after(() => descarregarUso({ limiteDiario: config.limiteDiario }));
  if (recusa) {
    if (recusa === "dia") console.warn("[chat] teto diário atingido:", config.limiteDiario);
    return Response.json({ erro: "Limite de mensagens atingido por hoje." }, { status: 429 });
  }

  const ia = modeloIA(config.openaiApiKey, config.modelo);
  const resultado = streamText({
    model: ia.model,
    instructions: montarInstrucoes(config),
    messages: mensagens,
    // Folga para modelos de raciocínio: com pouco limite eles gastam tudo "pensando" e devolvem vazio.
    maxOutputTokens: 2500,
    ...ia.extras,
    onError: ({ error }) => console.error("[chat]", error),
  });

  return resultado.toTextStreamResponse();
}
