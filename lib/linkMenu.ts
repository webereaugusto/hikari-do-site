import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ARQUIVO_LINK_MENU, githubConfigurado, gravarArquivo, lerArquivo } from "./github";
import { interpretarLinksMenu, type LinksMenu } from "./linkMenuDados";

export type { LinkMenu, LinksMenu } from "./linkMenuDados";

const caminhoLocal = path.join(/* turbopackIgnore: true */ process.cwd(), ...ARQUIVO_LINK_MENU.split("/"));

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

/** Links do item "Links" do menu, na ordem de exibição.
 *  Nunca lança: se a leitura (GitHub/arquivo) falhar, o menu só fica sem os links extras,
 *  sem derrubar a página pública. */
export async function lerLinksMenu(): Promise<LinksMenu> {
  let bruto: string;
  try {
    bruto = await lerBruto();
  } catch (e) {
    console.warn("[linkMenu] leitura falhou, usando menu vazio:", e instanceof Error ? e.message : e);
    return [];
  }
  if (!bruto) return [];
  try {
    return interpretarLinksMenu(JSON.parse(bruto));
  } catch {
    return [];
  }
}

/** Grava a lista (já validada). Devolve o link do commit quando publica pelo GitHub. */
export async function gravarLinksMenu(links: LinksMenu, mensagem: string): Promise<string | undefined> {
  const json = `${JSON.stringify({ links: interpretarLinksMenu({ links }) }, null, 2)}\n`;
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
