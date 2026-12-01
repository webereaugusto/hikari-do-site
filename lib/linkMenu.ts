import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ARQUIVO_LINK_MENU, githubConfigurado, gravarArquivo, lerArquivo } from "./github";
import { LINK_MENU_VAZIO, linkMenuAtivo, type LinkMenu } from "./linkMenuDados";

export type { LinkMenu } from "./linkMenuDados";
export { linkMenuAtivo } from "./linkMenuDados";

const caminhoLocal = path.join(/* turbopackIgnore: true */ process.cwd(), ...ARQUIVO_LINK_MENU.split("/"));

function interpretar(bruto: string): LinkMenu {
  try {
    const dados = JSON.parse(bruto) as { texto?: unknown; url?: unknown };
    const texto = typeof dados.texto === "string" ? dados.texto.trim() : "";
    const url = typeof dados.url === "string" ? dados.url.trim() : "";
    if (!linkMenuAtivo({ texto, url })) return { ...LINK_MENU_VAZIO };
    return { texto, url };
  } catch {
    return { ...LINK_MENU_VAZIO };
  }
}

async function lerBruto(): Promise<string> {
  if (!githubConfigurado()) {
    try {
      return await fs.readFile(caminhoLocal, "utf8");
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return "";
      throw e;
    }
  }
  try {
    return (await lerArquivo(ARQUIVO_LINK_MENU)).conteudo;
  } catch (e) {
    if (e instanceof Error && e.message.includes("não encontrado")) return "";
    throw e;
  }
}

export async function lerLinkMenu(): Promise<LinkMenu> {
  const bruto = await lerBruto();
  return bruto ? interpretar(bruto) : { ...LINK_MENU_VAZIO };
}

/** Grava o link do menu. Devolve o link do commit quando publica pelo GitHub. */
export async function gravarLinkMenu(link: LinkMenu, mensagem: string): Promise<string | undefined> {
  const dados: LinkMenu = linkMenuAtivo(link)
    ? { texto: link.texto.trim(), url: link.url.trim() }
    : { ...LINK_MENU_VAZIO };
  const json = `${JSON.stringify(dados, null, 2)}\n`;
  if (!githubConfigurado()) {
    await fs.writeFile(caminhoLocal, json, "utf8");
    return undefined;
  }
  let sha: string | undefined;
  try {
    sha = (await lerArquivo(ARQUIVO_LINK_MENU)).sha;
  } catch (e) {
    if (!(e instanceof Error) || !e.message.includes("não encontrado")) throw e;
  }
  return (await gravarArquivo(ARQUIVO_LINK_MENU, json, sha, mensagem)).html_url;
}
