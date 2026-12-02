/** Nome do item do menu que agrupa os links (não é clicável; os links aparecem abaixo dele). */
export const TITULO_LINKS_MENU = "Links";

export const LIMITE_TEXTO_LINK = 32;
export const LIMITE_URL_LINK = 500;
export const MAX_LINKS_MENU = 12;

export type LinkMenu = {
  texto: string;
  url: string;
};

/** Os links na ordem em que aparecem no menu. */
export type LinksMenu = LinkMenu[];

export function urlHttp(valor: string) {
  try {
    const url = new URL(valor);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Um link só aparece no menu quando texto e endereço http(s) estão preenchidos. */
export function linkMenuAtivo(link: LinkMenu) {
  return link.texto.trim().length > 0 && urlHttp(link.url.trim());
}

/**
 * Lê o conteúdo de content/link-menu.json. Aceita o formato atual ({ links: [...] })
 * e o antigo, de um link só ({ texto, url }). Ignora links incompletos.
 */
export function interpretarLinksMenu(dados: unknown): LinksMenu {
  if (!dados || typeof dados !== "object") return [];
  const bruto = dados as { links?: unknown; texto?: unknown; url?: unknown };
  const lista: unknown[] = Array.isArray(bruto.links) ? bruto.links : [bruto];
  const links: LinksMenu = [];
  for (const item of lista) {
    if (!item || typeof item !== "object") continue;
    const { texto, url } = item as { texto?: unknown; url?: unknown };
    const link = {
      texto: typeof texto === "string" ? texto.trim() : "",
      url: typeof url === "string" ? url.trim() : "",
    };
    if (linkMenuAtivo(link)) links.push(link);
  }
  return links.slice(0, MAX_LINKS_MENU);
}

/** Valida um link digitado no painel. `posicao` (a partir de 1) entra nas mensagens de erro. */
export function validarLinkMenu(dados: { texto?: string; url?: string }, posicao?: number): LinkMenu {
  const onde = posicao ? ` (link ${posicao})` : "";
  const texto = String(dados.texto ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!texto) throw new Error(`Informe o texto do link${onde}.`);
  if (texto.length > LIMITE_TEXTO_LINK) {
    throw new Error(`O texto pode ter no máximo ${LIMITE_TEXTO_LINK} caracteres${onde}.`);
  }

  const bruto = String(dados.url ?? "").trim();
  if (!bruto) throw new Error(`Informe o endereço${onde}.`);
  if (bruto.length > LIMITE_URL_LINK) throw new Error(`Esse endereço é longo demais${onde}.`);
  const comProtocolo = /^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`;
  let url: URL;
  try {
    url = new URL(comProtocolo);
  } catch {
    throw new Error(`Esse endereço não é válido${onde}. Exemplo: https://instagram.com/fagianibjj`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`O link precisa usar http:// ou https://${onde}.`);
  }
  return { texto, url: url.toString() };
}

/** Valida a lista inteira, mantendo a ordem. */
export function validarLinksMenu(lista: unknown): LinksMenu {
  if (!Array.isArray(lista)) throw new Error("Lista de links inválida.");
  if (lista.length > MAX_LINKS_MENU) throw new Error(`O menu aceita no máximo ${MAX_LINKS_MENU} links.`);
  return lista.map((item, i) => validarLinkMenu((item ?? {}) as { texto?: string; url?: string }, i + 1));
}
