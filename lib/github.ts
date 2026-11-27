import "server-only";

/** Únicos arquivos que o editor por chat pode alterar. */
export const ARQUIVOS_EDITAVEIS = ["content/site.ts", "components/Sections.tsx"] as const;
export type ArquivoEditavel = (typeof ARQUIVOS_EDITAVEIS)[number];

export const PREFIXO_COMMIT = "admin:";

export function githubConfigurado() {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
}

function branch() {
  return process.env.GITHUB_BRANCH || "main";
}

export function ehEditavel(caminho: string): caminho is ArquivoEditavel {
  return (ARQUIVOS_EDITAVEIS as readonly string[]).includes(caminho);
}

async function api<T>(caminho: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPO}${caminho}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const detalhe = await res.text().catch(() => "");
    throw new Error(`GitHub respondeu ${res.status}: ${detalhe.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

export type ArquivoRemoto = { conteudo: string; sha: string };

export async function lerArquivo(caminho: ArquivoEditavel, ref = branch()): Promise<ArquivoRemoto> {
  const dados = await api<{ content: string; sha: string }>(
    `/contents/${caminho}?ref=${encodeURIComponent(ref)}`,
  );
  return { conteudo: Buffer.from(dados.content, "base64").toString("utf8"), sha: dados.sha };
}

export async function gravarArquivo(caminho: ArquivoEditavel, conteudo: string, sha: string, mensagem: string) {
  const dados = await api<{ commit: { sha: string; html_url: string } }>(`/contents/${caminho}`, {
    method: "PUT",
    body: JSON.stringify({
      message: mensagem,
      content: Buffer.from(conteudo, "utf8").toString("base64"),
      sha,
      branch: branch(),
    }),
  });
  return dados.commit;
}

type Commit = { sha: string; html_url: string; commit: { message: string; author: { date: string } } };

export async function ultimoCommit() {
  const [c] = await api<Commit[]>(`/commits?sha=${encodeURIComponent(branch())}&per_page=1`);
  if (!c) return null;
  return { sha: c.sha, url: c.html_url, mensagem: c.commit.message, data: c.commit.author.date };
}

type CommitDetalhe = Commit & { parents: { sha: string }[]; files?: { filename: string }[] };

/**
 * Desfaz a última alteração feita pelo painel. Uma alteração pode ter gerado
 * commits seguidos com a mesma mensagem (um por arquivo); todos são revertidos.
 */
export async function desfazerUltimo() {
  const recentes = await api<Commit[]>(`/commits?sha=${encodeURIComponent(branch())}&per_page=5`);
  const mensagem = recentes[0]?.commit.message;
  if (!mensagem?.startsWith(PREFIXO_COMMIT)) {
    throw new Error("A última alteração do repositório não foi feita pelo painel, então não dá para desfazer por aqui.");
  }

  const grupo: CommitDetalhe[] = [];
  for (const c of recentes) {
    if (c.commit.message !== mensagem) break;
    grupo.push(await api<CommitDetalhe>(`/commits/${c.sha}`));
  }
  const pai = grupo[grupo.length - 1].parents[0]?.sha;
  if (!pai) throw new Error("Commit sem versão anterior.");

  const arquivos = [...new Set(grupo.flatMap((c) => (c.files ?? []).map((f) => f.filename)))].filter(ehEditavel);
  if (arquivos.length === 0) throw new Error("Nada para desfazer.");

  const titulo = mensagem.split("\n")[0].slice(PREFIXO_COMMIT.length).trim();
  let commit: { sha: string; html_url: string } | null = null;
  for (const arquivo of arquivos) {
    const anterior = await lerArquivo(arquivo, pai);
    const atual = await lerArquivo(arquivo);
    commit = await gravarArquivo(arquivo, anterior.conteudo, atual.sha, `${PREFIXO_COMMIT} desfazer: ${titulo}`);
  }
  return commit;
}
