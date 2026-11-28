import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { resumoEmTexto } from "@/content/site";

export type ChatConfig = {
  openaiApiKey: string;
  modelo: string;
  baseConhecimento: string;
  instrucoesExtras: string;
  atualizadoEm: string;
};

export const MODELO_PADRAO = "gpt-5-mini";

const CAMINHO_BLOB = "config/chat.json";
const CAMINHO_LOCAL = path.join(process.cwd(), "data", "chat-config.json");
const CACHE_MS = 60_000;

let cache: { config: ChatConfig; expira: number } | null = null;

function usaBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function configPadrao(): ChatConfig {
  return {
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    modelo: process.env.OPENAI_MODEL || MODELO_PADRAO,
    baseConhecimento: resumoEmTexto(),
    instrucoesExtras: "",
    atualizadoEm: "",
  };
}

async function lerSalvo(): Promise<Partial<ChatConfig> | null> {
  try {
    if (usaBlob()) {
      const resultado = await get(CAMINHO_BLOB, { access: "private", useCache: false });
      if (!resultado || resultado.statusCode !== 200) return null;
      return JSON.parse(await new Response(resultado.stream).text());
    }
    return JSON.parse(await fs.readFile(CAMINHO_LOCAL, "utf8"));
  } catch {
    return null;
  }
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
    atualizadoEm: salvo?.atualizadoEm ?? "",
  };

  cache = { config, expira: Date.now() + CACHE_MS };
  return config;
}

export async function salvarConfig(config: ChatConfig) {
  const json = JSON.stringify(config, null, 2);
  if (usaBlob()) {
    await put(CAMINHO_BLOB, json, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
  } else {
    await fs.mkdir(path.dirname(CAMINHO_LOCAL), { recursive: true });
    await fs.writeFile(CAMINHO_LOCAL, json, "utf8");
  }
  cache = null;
}

/** Chaves da OpenAI começam com "sk-". Barra, por exemplo, uma senha preenchida pelo navegador. */
export function chaveValida(chave: string) {
  return /^sk-[A-Za-z0-9_-]{20,}$/.test(chave.trim());
}

export function mascararChave(chave: string) {
  if (!chave) return "";
  return `${chave.slice(0, 3)}...${chave.slice(-4)}`;
}
