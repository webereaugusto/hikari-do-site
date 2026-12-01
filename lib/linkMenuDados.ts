export const LIMITE_TEXTO_LINK = 32;
export const LIMITE_URL_LINK = 500;

export type LinkMenu = {
  texto: string;
  url: string;
};

export const LINK_MENU_VAZIO: LinkMenu = { texto: "", url: "" };

export function urlHttp(valor: string) {
  try {
    const url = new URL(valor);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** O item só entra no menu quando texto e endereço http(s) estão preenchidos. */
export function linkMenuAtivo(link: LinkMenu) {
  return link.texto.trim().length > 0 && urlHttp(link.url.trim());
}

export function validarLinkMenu(dados: { texto?: string; url?: string }): LinkMenu {
  const texto = String(dados.texto ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!texto) throw new Error("Informe o texto que aparece no menu.");
  if (texto.length > LIMITE_TEXTO_LINK) {
    throw new Error(`O texto do menu pode ter no máximo ${LIMITE_TEXTO_LINK} caracteres.`);
  }

  const bruto = String(dados.url ?? "").trim();
  if (!bruto) throw new Error("Informe o endereço do link.");
  if (bruto.length > LIMITE_URL_LINK) throw new Error("Esse endereço é longo demais.");
  const comProtocolo = /^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`;
  let url: URL;
  try {
    url = new URL(comProtocolo);
  } catch {
    throw new Error("Esse endereço não é válido. Exemplo: https://instagram.com/fagianibjj");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("O link precisa usar http:// ou https://.");
  }
  return { texto, url: url.toString() };
}
