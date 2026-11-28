"use server";

import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { revalidatePath } from "next/cache";
import { criarSessao, encerrarSessao, estaLogado, senhaCorreta } from "@/lib/adminAuth";
import { chaveValida, configPadrao, lerConfig, mascararChave, salvarConfig } from "@/lib/chatConfig";
import { aceitaRaciocinio, montarInstrucoes } from "@/lib/chatPrompt";
import {
  aplicarPropostas,
  conversarEditor,
  type MensagemEditor,
  type Proposta,
} from "@/lib/editorSite";
import { desfazerUltimo, githubConfigurado, ultimoCommit } from "@/lib/github";

type Resultado<T = undefined> = { ok: true; dados?: T; msg?: string } | { ok: false; erro: string };

async function exigirLogin() {
  if (!(await estaLogado())) throw new Error("Sessão expirada. Entre de novo.");
}

function falha(e: unknown): { ok: false; erro: string } {
  return { ok: false, erro: e instanceof Error ? e.message : "Erro inesperado." };
}

export async function entrar(_: unknown, form: FormData): Promise<{ erro?: string }> {
  const senha = String(form.get("senha") ?? "");
  if (!senhaCorreta(senha)) {
    await new Promise((r) => setTimeout(r, 800));
    return { erro: "Senha incorreta." };
  }
  await criarSessao();
  revalidatePath("/admin");
  return {};
}

export async function sair() {
  await encerrarSessao();
  revalidatePath("/admin");
}

export async function salvarChatbot(dados: {
  chave: string;
  modelo: string;
  baseConhecimento: string;
  instrucoesExtras: string;
}): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    const chaveNova = dados.chave.trim();
    if (chaveNova && !chaveValida(chaveNova)) {
      return { ok: false, erro: 'Essa não parece uma chave da OpenAI (deve começar com "sk-"). Nada foi salvo.' };
    }
    const atual = await lerConfig({ semCache: true });
    const openaiApiKey = chaveNova || atual.openaiApiKey;
    await salvarConfig({
      openaiApiKey,
      modelo: dados.modelo.trim() || atual.modelo,
      baseConhecimento: dados.baseConhecimento.slice(0, 60_000),
      instrucoesExtras: dados.instrucoesExtras.slice(0, 4_000),
      atualizadoEm: new Date().toISOString(),
    });
    return {
      ok: true,
      dados: mascararChave(openaiApiKey),
      msg: openaiApiKey
        ? "Configuração salva. O chat do site usa a nova versão em até 1 minuto."
        : "Configuração salva, mas ainda falta informar a chave da OpenAI.",
    };
  } catch (e) {
    return falha(e);
  }
}

export async function basePadrao(): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    return { ok: true, dados: configPadrao().baseConhecimento };
  } catch (e) {
    return falha(e);
  }
}

const FORA_DO_CHAT = /(audio|realtime|tts|transcribe|image|search|embedding|moderation|dall-e|whisper|codex|instruct)/;

export async function listarModelos(chaveNova: string): Promise<Resultado<string[]>> {
  try {
    await exigirLogin();
    const chave = chaveNova.trim() || (await lerConfig({ semCache: true })).openaiApiKey;
    if (!chave) return { ok: false, erro: "Informe a chave da OpenAI para buscar os modelos." };
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${chave}` },
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, erro: `A OpenAI recusou a chave (${res.status}).` };
    const { data } = (await res.json()) as { data: { id: string }[] };
    const ids = data
      .map((m) => m.id)
      .filter((id) => /^(gpt-|o\d)/.test(id) && !FORA_DO_CHAT.test(id))
      .sort();
    return { ok: true, dados: ids };
  } catch (e) {
    return falha(e);
  }
}

export async function testarChatbot(pergunta: string): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    const config = await lerConfig({ semCache: true });
    if (!config.openaiApiKey) return { ok: false, erro: "Salve a chave da OpenAI antes de testar." };
    const openai = createOpenAI({ apiKey: config.openaiApiKey });
    const { text } = await generateText({
      model: openai(config.modelo),
      instructions: montarInstrucoes(config),
      messages: [{ role: "user", content: pergunta.slice(0, 1200) }],
      maxOutputTokens: 1200,
      ...(aceitaRaciocinio(config.modelo) ? { reasoning: "low" as const } : {}),
    });
    return { ok: true, dados: text };
  } catch (e) {
    return falha(e);
  }
}

const DATA_URL_IMAGEM = /^data:image\/(png|jpeg|jpg|webp);base64,/i;
const MAX_IMAGENS = 2;
const MAX_BYTES_IMAGEM = 1.5 * 1024 * 1024;

function limparImagens(imagens: unknown, permitir: boolean): string[] | undefined {
  if (!permitir || !Array.isArray(imagens) || imagens.length === 0) return undefined;
  const limpas: string[] = [];
  for (const img of imagens.slice(0, MAX_IMAGENS)) {
    if (typeof img !== "string" || !DATA_URL_IMAGEM.test(img)) {
      throw new Error("Imagem inválida. Use PNG, JPEG ou WebP.");
    }
    const base64 = img.split(",", 2)[1] ?? "";
    const bytes = Math.ceil((base64.length * 3) / 4);
    if (bytes > MAX_BYTES_IMAGEM) throw new Error("Cada print pode ter no máximo cerca de 1,5 MB.");
    limpas.push(img);
  }
  return limpas.length ? limpas : undefined;
}

export async function falarComEditor(
  mensagens: MensagemEditor[],
): Promise<Resultado<{ texto: string; propostas: Proposta[] }>> {
  try {
    await exigirLogin();
    if (!githubConfigurado()) return { ok: false, erro: "Configure GITHUB_TOKEN e GITHUB_REPO na Vercel." };
    const filtradas = mensagens
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12);
    const indiceUltimaUser = filtradas.map((m) => m.role).lastIndexOf("user");
    const limpas: MensagemEditor[] = filtradas.map((m, i) => ({
      role: m.role,
      content: m.content.slice(0, 2000),
      imagens: limparImagens(m.imagens, i === indiceUltimaUser),
    }));
    if (limpas.length === 0 || limpas[limpas.length - 1].role !== "user") {
      return { ok: false, erro: "Envie um pedido válido." };
    }
    return { ok: true, dados: await conversarEditor(limpas) };
  } catch (e) {
    return falha(e);
  }
}

export async function confirmarPropostas(propostas: Proposta[]): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    const commits = await aplicarPropostas(propostas);
    return {
      ok: true,
      dados: commits[commits.length - 1]?.html_url,
      msg: "Alteração enviada. O site atualiza em 1 a 2 minutos.",
    };
  } catch (e) {
    return falha(e);
  }
}

export async function desfazer(): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    const commit = await desfazerUltimo();
    return { ok: true, dados: commit?.html_url, msg: "Última alteração desfeita. O site volta em 1 a 2 minutos." };
  } catch (e) {
    return falha(e);
  }
}

export async function statusRepositorio(): Promise<Resultado<{ mensagem: string; data: string; url: string } | null>> {
  try {
    await exigirLogin();
    if (!githubConfigurado()) return { ok: true, dados: null };
    return { ok: true, dados: await ultimoCommit() };
  } catch (e) {
    return falha(e);
  }
}
