import "server-only";
import { transform } from "sucrase";

/** Tags JSX/HTML na ordem em que aparecem, ex.: ["<section", "<h2", "</h2", ...]. */
function tags(codigo: string) {
  return codigo.match(/<\/?[A-Za-z][\w.]*/g) ?? [];
}

/**
 * Confere se a edição deixa o arquivo como código válido antes de publicar.
 * Devolve a mensagem de erro, ou null se está tudo certo.
 *
 * 1. O arquivo precisa ser TypeScript/TSX que compila (pega aspas, chaves e parênteses quebrados).
 * 2. Em .tsx, a sequência de tags não pode mudar: o editor só troca texto, nunca estrutura.
 */
export function problemaNoCodigo(arquivo: string, antes: string, depois: string): string | null {
  const tsx = arquivo.endsWith(".tsx");
  try {
    transform(depois, { transforms: tsx ? ["typescript", "jsx"] : ["typescript"], filePath: arquivo });
  } catch (e) {
    const detalhe = e instanceof Error ? e.message.replace(/^Error transforming [^:]*: /, "") : String(e);
    return `a alteração deixaria ${arquivo} com erro de código (${detalhe})`;
  }
  if (tsx) {
    const a = tags(antes);
    const d = tags(depois);
    if (a.length !== d.length || a.some((t, i) => t !== d[i])) {
      return `a alteração mexeria nas tags de ${arquivo}; o editor só pode trocar texto`;
    }
  }
  return null;
}
