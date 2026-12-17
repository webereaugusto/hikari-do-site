import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { aceitaRaciocinio } from "./chatPrompt";

/**
 * O painel aceita chave da OpenAI (sk-...) ou do OpenRouter (sk-or-...).
 * O OpenRouter fala o mesmo formato da OpenAI, só muda o endereço e o nome do modelo ("openai/gpt-5-mini").
 */
export const OPENROUTER_URL = "https://openrouter.ai/api/v1";

export function ehOpenRouter(chave: string) {
  return chave.trim().startsWith("sk-or-");
}

/** Nome do modelo sem o prefixo do provedor, ex.: "openai/gpt-5-mini" → "gpt-5-mini". */
export function modeloSemPrefixo(modelo: string) {
  return modelo.replace(/^openai\//, "");
}

/** Modelo pronto para generateText/streamText, mais as opções que esse provedor aceita. */
export function modeloIA(chave: string, modelo: string) {
  if (ehOpenRouter(chave)) {
    const provedor = createOpenAI({ apiKey: chave, baseURL: OPENROUTER_URL });
    // OpenRouter usa a API de chat completions; o raciocínio fica no padrão do modelo.
    return { model: provedor.chat(modelo.includes("/") ? modelo : `openai/${modelo}`), extras: {} };
  }
  const provedor = createOpenAI({ apiKey: chave });
  const nome = modeloSemPrefixo(modelo);
  return {
    model: provedor(nome),
    extras: aceitaRaciocinio(nome) ? { reasoning: "low" as const } : {},
  };
}
