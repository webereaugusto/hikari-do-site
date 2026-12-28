import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  LIMITES_PROFESSOR,
  lerCadastroProfessores,
  normalizarColunasProfessores,
  type CadastroProfessores,
  type ColunasProfessores,
  type Professor,
} from "@/content/site";
import professoresBundle from "@/content/professores.json";
import {
  ARQUIVO_PROFESSORES,
  PASTA_FOTOS_PROFESSORES,
  apagarArquivo,
  githubConfigurado,
  gravarArquivo,
  lerArquivo,
} from "./github";

export const FOTO_PADRAO = "/img/professores/placeholder.svg";
export const LIMITES = LIMITES_PROFESSOR;
/** Em base64 precisa caber no limite do corpo das server actions (bodySizeLimit em next.config.ts). */
const MAX_BYTES_FOTO = 600 * 1024;
const DATA_URL_FOTO = /^data:image\/webp;base64,/;

/** Só usado sem GitHub (desenvolvimento local); na Vercel o disco é somente leitura. */
const caminhoLocal = (relativo: string) => path.join(/* turbopackIgnore: true */ process.cwd(), ...relativo.split("/"));

/** URL pública (/img/...) para caminho no repositório (public/img/...). */
const noRepo = (foto: string) => `public${foto}`;

async function lerBruto(): Promise<string> {
  return githubConfigurado()
    ? (await lerArquivo(ARQUIVO_PROFESSORES)).conteudo
    : await fs.readFile(caminhoLocal(ARQUIVO_PROFESSORES), "utf8");
}

export async function lerCadastro(): Promise<CadastroProfessores> {
  // Se a leitura ao vivo (GitHub/arquivo) falhar, cai para a lista embutida no build,
  // para a seção de professores e a home não quebrarem por causa de credencial/rede.
  try {
    return lerCadastroProfessores(JSON.parse(await lerBruto()));
  } catch (e) {
    console.warn("[professores] leitura falhou, usando lista do build:", e instanceof Error ? e.message : e);
    return lerCadastroProfessores(professoresBundle);
  }
}

export async function listarProfessores(): Promise<Professor[]> {
  return (await lerCadastro()).itens;
}

/** Grava o cadastro completo. Devolve o link do commit quando publica pelo GitHub. */
export async function salvarCadastro(cadastro: CadastroProfessores, mensagem: string): Promise<string | undefined> {
  const dados: CadastroProfessores = {
    colunas: normalizarColunasProfessores(cadastro.colunas),
    itens: cadastro.itens,
  };
  const json = `${JSON.stringify(dados, null, 2)}\n`;
  if (!githubConfigurado()) {
    await fs.writeFile(caminhoLocal(ARQUIVO_PROFESSORES), json, "utf8");
    return undefined;
  }
  const atual = await lerArquivo(ARQUIVO_PROFESSORES);
  return (await gravarArquivo(ARQUIVO_PROFESSORES, json, atual.sha, mensagem)).html_url;
}

/** Mantém as colunas atuais e grava só a lista. */
export async function salvarProfessores(lista: Professor[], mensagem: string): Promise<string | undefined> {
  const atual = await lerCadastro();
  return salvarCadastro({ ...atual, itens: lista }, mensagem);
}

export async function salvarColunas(colunas: ColunasProfessores, mensagem: string): Promise<string | undefined> {
  const atual = await lerCadastro();
  return salvarCadastro({ ...atual, colunas: normalizarColunasProfessores(colunas) }, mensagem);
}

/** Recebe a foto já convertida para WebP no navegador e devolve a URL pública. */
export async function salvarFoto(id: string, dataUrl: string, mensagem: string): Promise<string> {
  if (!DATA_URL_FOTO.test(dataUrl)) throw new Error("Foto inválida. Envie uma imagem PNG, JPEG ou WebP.");
  const bytes = Buffer.from(dataUrl.split(",", 2)[1] ?? "", "base64");
  if (bytes.length === 0 || bytes.length > MAX_BYTES_FOTO) throw new Error("A foto ficou grande demais. Tente outra imagem.");

  const foto = `/img/professores/${id}-${Date.now().toString(36)}.webp`;
  if (githubConfigurado()) {
    await gravarArquivo(noRepo(foto), bytes, undefined, mensagem);
  } else {
    await fs.mkdir(caminhoLocal(PASTA_FOTOS_PROFESSORES), { recursive: true });
    await fs.writeFile(caminhoLocal(noRepo(foto)), bytes);
  }
  return foto;
}

/** Remove uma foto enviada pelo painel. A foto padrão nunca é apagada. */
export async function apagarFoto(foto: string, mensagem: string) {
  if (!foto || foto === FOTO_PADRAO || !foto.startsWith("/img/professores/")) return;
  if (githubConfigurado()) {
    await apagarArquivo(noRepo(foto), mensagem);
  } else {
    await fs.rm(caminhoLocal(noRepo(foto)), { force: true });
  }
}

export function gerarId(nome: string, existentes: string[]) {
  const base =
    nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "professor";
  let id = base;
  for (let n = 2; existentes.includes(id); n++) id = `${base}-${n}`;
  return id;
}
