import "server-only";
import { gravarJson, lerJson } from "./armazenamento";
import { resumoEmTexto } from "@/content/site";

export type ChatConfig = {
  openaiApiKey: string;
  modelo: string;
  baseConhecimento: string;
  instrucoesExtras: string;
  /** Máximo de mensagens respondidas por dia no chat do site (todas as pessoas somadas). */
  limiteDiario: number;
  atualizadoEm: string;
};

export const MODELO_PADRAO = "gpt-5-mini";
export const LIMITE_DIARIO_PADRAO = 300;
export const LIMITE_DIARIO_MAXIMO = 5000;

export function normalizarLimiteDiario(valor: unknown) {
  const n = Math.round(Number(valor));
  if (!Number.isFinite(n) || n < 1) return LIMITE_DIARIO_PADRAO;
  return Math.min(n, LIMITE_DIARIO_MAXIMO);
}

const CAMINHO_BLOB = "config/chat.json";
const NOME_LOCAL = "chat-config.json";
const CACHE_MS = 60_000;

let cache: { config: ChatConfig; expira: number } | null = null;

export function configPadrao(): ChatConfig {
  return {
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    modelo: process.env.OPENAI_MODEL || MODELO_PADRAO,
    baseConhecimento: resumoEmTexto(),
    instrucoesExtras: "",
    limiteDiario: LIMITE_DIARIO_PADRAO,
    atualizadoEm: "",
  };
}

function lerSalvo() {
  return lerJson<Partial<ChatConfig>>(CAMINHO_BLOB, NOME_LOCAL);
}

/** Config salva no painel, completada com o padrão do site e do env. */
export async function lerConfig({ semCache = false } = {}): Promise<ChatConfig> {
  if (!semCache && cache && cache.expira > Date.now()) return cache.config;

  const padrao = configPadrao();
  const salvo = await lerSalvo();
  const chaveSalva = salvo?.openaiApiKey && chaveValida(salvo.openaiApiKey) ? salvo.openaiApiKey : "";
  const config: ChatConfig = {
    openaiApiKey: chaveSalva || padrao.openaiApiKey,
    modelo: salvo?.modelo || padrao.modelo,
    baseConhecimento: salvo?.baseConhecimento?.trim() ? salvo.baseConhecimento : padrao.baseConhecimento,
    instrucoesExtras: salvo?.instrucoesExtras ?? "",
    limiteDiario: normalizarLimiteDiario(salvo?.limiteDiario ?? padrao.limiteDiario),
    atualizadoEm: salvo?.atualizadoEm ?? "",
  };

  cache = { config, expira: Date.now() + CACHE_MS };
  return config;
}

export async function salvarConfig(config: ChatConfig) {
  await gravarJson(CAMINHO_BLOB, NOME_LOCAL, config);
  cache = null;
}

/** Chaves da OpenAI começam com "sk-" e as do OpenRouter com "sk-or-". Barra, por exemplo, uma senha preenchida pelo navegador. */
export function chaveValida(chave: string) {
  return /^sk-[A-Za-z0-9_-]{20,}$/.test(chave.trim());
}

export function mascararChave(chave: string) {
  if (!chave) return "";
  return `${chave.slice(0, 3)}...${chave.slice(-4)}`;
}
