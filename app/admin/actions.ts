"use server";

import { generateText } from "ai";
import { revalidatePath } from "next/cache";
import { criarSessao, encerrarSessao, estaLogado, senhaCorreta } from "@/lib/adminAuth";
import {
  chaveValida,
  configPadrao,
  lerConfig,
  mascararChave,
  normalizarLimiteDiario,
  salvarConfig,
} from "@/lib/chatConfig";
import { montarInstrucoes } from "@/lib/chatPrompt";
import { OPENROUTER_URL, ehOpenRouter, modeloIA, modeloSemPrefixo } from "@/lib/provedorIA";
import {
  aplicarPropostas,
  conversarEditor,
  propostaDeTexto,
  type MensagemEditor,
  type Proposta,
} from "@/lib/editorSite";
import {
  SECOES_CURRICULO,
  normalizarColunasProfessores,
  type ColunasProfessores,
  type Professor,
  type SecaoCurriculo,
} from "@/content/site";
import { desfazerUltimo, githubConfigurado, PREFIXO_COMMIT, ultimoCommit } from "@/lib/github";
import { gravarLinksMenu, lerLinksMenu } from "@/lib/linkMenu";
import { registrarFalha, registrarSucesso, verificarBloqueio } from "@/lib/tentativasLogin";
import { validarLinksMenu, type LinksMenu } from "@/lib/linkMenuDados";
import {
  FOTO_PADRAO,
  LIMITES,
  apagarFoto,
  gerarId,
  lerCadastro,
  listarProfessores,
  salvarColunas,
  salvarFoto,
  salvarProfessores,
} from "@/lib/professores";

type Resultado<T = undefined> = { ok: true; dados?: T; msg?: string } | { ok: false; erro: string };

async function exigirLogin() {
  if (!(await estaLogado())) throw new Error("Sessão expirada. Entre de novo.");
}

function falha(e: unknown): { ok: false; erro: string } {
  return { ok: false, erro: e instanceof Error ? e.message : "Erro inesperado." };
}

export async function entrar(_: unknown, form: FormData): Promise<{ erro?: string }> {
  const senha = String(form.get("senha") ?? "");
  const { ip, bloqueio } = await verificarBloqueio();
  if (bloqueio) return { erro: bloqueio };
  if (!senhaCorreta(senha)) {
    await registrarFalha(ip).catch((e) => console.error("[login]", e));
    await new Promise((r) => setTimeout(r, 800));
    return { erro: "Senha incorreta." };
  }
  await registrarSucesso(ip).catch((e) => console.error("[login]", e));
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
  limiteDiario: number;
}): Promise<Resultado<string>> {
  try {
    await exigirLogin();
    const chaveNova = dados.chave.trim();
    if (chaveNova && !chaveValida(chaveNova)) {
      return { ok: false, erro: 'Essa não parece uma chave da OpenAI ou do OpenRouter (deve começar com "sk-"). Nada foi salvo.' };
    }
    const atual = await lerConfig({ semCache: true });
    const openaiApiKey = chaveNova || atual.openaiApiKey;
    await salvarConfig({
      openaiApiKey,
      modelo: dados.modelo.trim() || atual.modelo,
      baseConhecimento: dados.baseConhecimento.slice(0, 60_000),
      instrucoesExtras: dados.instrucoesExtras.slice(0, 4_000),
      limiteDiario: normalizarLimiteDiario(dados.limiteDiario),
      atualizadoEm: new Date().toISOString(),
    });
    return {
      ok: true,
      dados: mascararChave(openaiApiKey),
      msg: openaiApiKey
        ? "Configuração salva. O chat do site usa a nova versão em até 1 minuto."
        : "Configuração salva, mas ainda falta informar a chave da OpenAI ou do OpenRouter.",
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
    if (!chave) return { ok: false, erro: "Informe a chave da OpenAI ou do OpenRouter para buscar os modelos." };
    const openRouter = ehOpenRouter(chave);
    const res = await fetch(openRouter ? `${OPENROUTER_URL}/models` : "https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${chave}` },
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, erro: `${openRouter ? "O OpenRouter" : "A OpenAI"} recusou a chave (${res.status}).` };
    const { data } = (await res.json()) as { data: { id: string }[] };
    // No OpenRouter, só os modelos da OpenAI ("openai/gpt-..."), que são os testados com este painel.
    const ids = data
      .map((m) => m.id)
      .filter((id) => (!openRouter || id.startsWith("openai/")) && /^(gpt-|o\d)/.test(modeloSemPrefixo(id)) && !FORA_DO_CHAT.test(id))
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
    if (!config.openaiApiKey) return { ok: false, erro: "Salve a chave da OpenAI ou do OpenRouter antes de testar." };
    const ia = modeloIA(config.openaiApiKey, config.modelo);
    const { text } = await generateText({
      model: ia.model,
      instructions: montarInstrucoes(config),
      messages: [{ role: "user", content: pergunta.slice(0, 1200) }],
      maxOutputTokens: 1200,
      ...ia.extras,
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
      msg: githubConfigurado()
        ? "Alteração enviada. O site atualiza em 1 a 2 minutos."
        : "Salvo nos arquivos locais do projeto.",
    };
  } catch (e) {
    return falha(e);
  }
}

/** Edição feita direto na prévia (duplo clique no texto). Devolve a proposta, sem gravar. */
export async function editarTextoDireto(antigo: string, novo: string): Promise<Resultado<Proposta>> {
  try {
    await exigirLogin();
    return { ok: true, dados: await propostaDeTexto(String(antigo ?? "").slice(0, 2000), String(novo ?? "").slice(0, 2000)) };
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

export type DadosProfessor = {
  nome: string;
  titulo: string;
  curriculo: string;
  fotoNova?: string;
  bio?: string;
} & Partial<Record<SecaoCurriculo, string[]>>;
export type ListaProfessores = { lista: Professor[]; colunas: ColunasProfessores; link?: string };

const PUBLICADO = githubConfigurado()
  ? "Salvo. O site atualiza em 1 a 2 minutos."
  : "Salvo no arquivo local content/professores.json.";

/** Hora no título deixa cada alteração com mensagem própria, para o "Desfazer" não juntar duas. */
function mensagemCommit(acao: string) {
  const hora = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return `${PREFIXO_COMMIT} ${acao} (${hora})`;
}

function limparDados(dados: DadosProfessor) {
  const nome = String(dados.nome ?? "").trim().slice(0, LIMITES.nome);
  const titulo = String(dados.titulo ?? "").trim().slice(0, LIMITES.titulo);
  const curriculo = String(dados.curriculo ?? "").trim().slice(0, LIMITES.curriculo);
  if (!nome) throw new Error("Informe o nome do professor.");
  if (!curriculo) throw new Error("Escreva o mini currículo.");
  const bio = String(dados.bio ?? "").trim().slice(0, LIMITES.bio);
  // Campos vazios saem do JSON (undefined) para o cadastro continuar enxuto.
  const completo: Pick<Professor, "bio" | SecaoCurriculo> = { bio: bio || undefined };
  for (const { chave } of SECOES_CURRICULO) {
    const itens = (Array.isArray(dados[chave]) ? dados[chave] : [])
      .map((t) => String(t ?? "").trim().slice(0, LIMITES.item))
      .filter(Boolean)
      .slice(0, LIMITES.itens);
    completo[chave] = itens.length ? itens : undefined;
  }
  return { nome, titulo, curriculo, ...completo };
}

async function respostaLista(lista: Professor[], link?: string): Promise<ListaProfessores> {
  return { lista, colunas: (await lerCadastro()).colunas, link };
}

export async function listarProfessoresAdmin(): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const cadastro = await lerCadastro();
    return { ok: true, dados: { lista: cadastro.itens, colunas: cadastro.colunas } };
  } catch (e) {
    return falha(e);
  }
}

export async function salvarColunasProfessores(colunas: number): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const valor = normalizarColunasProfessores(colunas);
    const link = await salvarColunas(valor, mensagemCommit(`grade professores: ${valor} colunas`));
    const cadastro = await lerCadastro();
    revalidatePath("/");
    return { ok: true, dados: { lista: cadastro.itens, colunas: cadastro.colunas, link }, msg: PUBLICADO };
  } catch (e) {
    return falha(e);
  }
}

export async function criarProfessor(dados: DadosProfessor): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const campos = limparDados(dados);
    const lista = await listarProfessores();
    const id = gerarId(campos.nome, lista.map((p) => p.id));
    const msg = mensagemCommit(`adicionar professor ${campos.nome}`);
    const foto = dados.fotoNova ? await salvarFoto(id, dados.fotoNova, msg) : FOTO_PADRAO;
    const nova = [...lista, { id, ...campos, foto }];
    const link = await salvarProfessores(nova, msg);
    revalidatePath("/");
    return { ok: true, dados: await respostaLista(nova, link), msg: PUBLICADO };
  } catch (e) {
    return falha(e);
  }
}

export async function editarProfessor(id: string, dados: DadosProfessor): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const campos = limparDados(dados);
    const lista = await listarProfessores();
    const atual = lista.find((p) => p.id === id);
    if (!atual) return { ok: false, erro: "Professor não encontrado. Recarregue a página." };
    const msg = mensagemCommit(`editar professor ${campos.nome}`);
    const foto = dados.fotoNova ? await salvarFoto(id, dados.fotoNova, msg) : atual.foto;
    const nova = lista.map((p) => (p.id === id ? { ...p, ...campos, foto } : p));
    const link = await salvarProfessores(nova, msg);
    if (foto !== atual.foto) await apagarFoto(atual.foto, msg);
    revalidatePath("/");
    return { ok: true, dados: await respostaLista(nova, link), msg: PUBLICADO };
  } catch (e) {
    return falha(e);
  }
}

export async function excluirProfessor(id: string): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const lista = await listarProfessores();
    const alvo = lista.find((p) => p.id === id);
    if (!alvo) return { ok: false, erro: "Professor não encontrado. Recarregue a página." };
    const msg = mensagemCommit(`excluir professor ${alvo.nome}`);
    const nova = lista.filter((p) => p.id !== id);
    const link = await salvarProfessores(nova, msg);
    await apagarFoto(alvo.foto, msg);
    revalidatePath("/");
    return { ok: true, dados: await respostaLista(nova, link), msg: PUBLICADO };
  } catch (e) {
    return falha(e);
  }
}

export async function moverProfessor(id: string, direcao: -1 | 1): Promise<Resultado<ListaProfessores>> {
  try {
    await exigirLogin();
    const lista = await listarProfessores();
    const de = lista.findIndex((p) => p.id === id);
    const para = de + direcao;
    if (de < 0 || para < 0 || para >= lista.length) {
      return { ok: true, dados: await respostaLista(lista) };
    }
    const nova = [...lista];
    [nova[de], nova[para]] = [nova[para], nova[de]];
    const link = await salvarProfessores(nova, mensagemCommit(`reordenar professores`));
    revalidatePath("/");
    return { ok: true, dados: await respostaLista(nova, link), msg: PUBLICADO };
  } catch (e) {
    return falha(e);
  }
}

const PUBLICADO_LINK = githubConfigurado()
  ? "Salvo. O site atualiza em 1 a 2 minutos."
  : "Salvo no arquivo local content/link-menu.json.";

export type LinksMenuSalvos = { links: LinksMenu; commit?: string };

export async function obterLinksMenu(): Promise<Resultado<LinksMenu>> {
  try {
    await exigirLogin();
    return { ok: true, dados: await lerLinksMenu() };
  } catch (e) {
    return falha(e);
  }
}

/** Grava a lista inteira de links do menu, na ordem recebida. Lista vazia tira o item "Links" do menu. */
export async function salvarLinksMenu(lista: { texto: string; url: string }[]): Promise<Resultado<LinksMenuSalvos>> {
  try {
    await exigirLogin();
    const links = validarLinksMenu(lista);
    const resumo = links.length ? `${links.length} link${links.length > 1 ? "s" : ""}` : "sem links";
    const commit = await gravarLinksMenu(links, mensagemCommit(`links do menu: ${resumo}`));
    revalidatePath("/");
    return { ok: true, dados: { links, commit }, msg: PUBLICADO_LINK };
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
