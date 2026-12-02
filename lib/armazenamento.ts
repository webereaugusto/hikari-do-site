import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { get, put } from "@vercel/blob";

/**
 * JSON guardado no Vercel Blob privado (produção) ou em data/ (local, sem Blob).
 * `caminho` é o nome no Blob, ex.: "config/chat.json"; `nomeLocal` é o arquivo dentro de data/.
 */
export function usaBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

const caminhoLocal = (nomeLocal: string) => path.join(/* turbopackIgnore: true */ process.cwd(), "data", nomeLocal);

export async function lerJson<T>(caminho: string, nomeLocal: string): Promise<T | null> {
  try {
    if (usaBlob()) {
      const resultado = await get(caminho, { access: "private", useCache: false });
      if (!resultado || resultado.statusCode !== 200) return null;
      return JSON.parse(await new Response(resultado.stream).text()) as T;
    }
    return JSON.parse(await fs.readFile(caminhoLocal(nomeLocal), "utf8")) as T;
  } catch {
    return null;
  }
}

export async function gravarJson(caminho: string, nomeLocal: string, dados: unknown) {
  const json = JSON.stringify(dados, null, 2);
  if (usaBlob()) {
    await put(caminho, json, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
  } else {
    const arquivo = caminhoLocal(nomeLocal);
    await fs.mkdir(path.dirname(arquivo), { recursive: true });
    await fs.writeFile(arquivo, json, "utf8");
  }
}
