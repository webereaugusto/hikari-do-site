import "server-only";

/** Únicos arquivos que o editor por chat pode alterar. */
export const ARQUIVOS_EDITAVEIS = [
  "content/site.ts",
  "components/Sections.tsx",
  "components/ModalidadesInterativas.tsx",
  "components/BeneficiosTabs.tsx",
  "components/QuizModalidade.tsx",
] as const;
export type ArquivoEditavel = (typeof ARQUIVOS_EDITAVEIS)[number];

/** Arquivos gravados pela aba "Professores" do painel. */
export const ARQUIVO_PROFESSORES = "content/professores.json";
export const PASTA_FOTOS_PROFESSORES = "public/img/professores/";

/** Arquivo gravado pela aba "Links do menu" do painel (sublinks do item "Links"). */
export const ARQUIVO_LINK_MENU = "content/link-menu.json";
/** Histórico das trocas de texto feitas pelo editor visual (para voltar versões). */
export const ARQUIVO_HISTORICO = "content/historico-editor.json";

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

function ehFotoProfessor(caminho: string) {
  return caminho.startsWith(PASTA_FOTOS_PROFESSORES) && /^[a-z0-9-]+\.(webp|svg)$/.test(caminho.slice(PASTA_FOTOS_PROFESSORES.length));
}

/** Tudo o que o painel pode gravar ou reverter no repositório. */
function ehPermitido(caminho: string) {
  return (
    ehEditavel(caminho) ||
    caminho === ARQUIVO_PROFESSORES ||
    caminho === ARQUIVO_LINK_MENU ||
    caminho === ARQUIVO_HISTORICO ||
    ehFotoProfessor(caminho)
  );
}

function exigirPermitido(caminho: string) {
  if (!ehPermitido(caminho)) throw new Error(`O painel não pode alterar ${caminho}.`);
}

class ErroGitHub extends Error {
  constructor(
    public status: number,
    detalhe: string,
  ) {
    super(`GitHub respondeu ${status}: ${detalhe.slice(0, 200)}`);
  }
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
  if (!res.ok) throw new ErroGitHub(res.status, await res.text().catch(() => ""));
  return res.json() as Promise<T>;
}

export type ArquivoRemoto = { conteudo: string; sha: string };

async function lerBruto(caminho: string, ref = branch()): Promise<{ dados: Buffer; sha: string } | null> {
  try {
    const r = await api<{ content: string; sha: string }>(`/contents/${caminho}?ref=${encodeURIComponent(ref)}`);
    return { dados: Buffer.from(r.content, "base64"), sha: r.sha };
  } catch (e) {
    if (e instanceof ErroGitHub && e.status === 404) return null;
    throw e;
  }
}

export async function lerArquivo(
  caminho: ArquivoEditavel | typeof ARQUIVO_PROFESSORES | typeof ARQUIVO_LINK_MENU,
  ref = branch(),
): Promise<ArquivoRemoto> {
  const arquivo = await lerBruto(caminho, ref);
  if (!arquivo) throw new Error(`Arquivo ${caminho} não encontrado no repositório.`);
  return { conteudo: arquivo.dados.toString("utf8"), sha: arquivo.sha };
}

/** Lê um arquivo que pode ainda não existir no repositório. */
export async function lerArquivoOpcional(caminho: typeof ARQUIVO_HISTORICO): Promise<ArquivoRemoto | null> {
  const arquivo = await lerBruto(caminho);
  return arquivo ? { conteudo: arquivo.dados.toString("utf8"), sha: arquivo.sha } : null;
}

/** Cria ou atualiza um arquivo. Sem `sha`, o arquivo precisa ser novo. */
export async function gravarArquivo(caminho: string, conteudo: string | Buffer, sha: string | undefined, mensagem: string) {
  exigirPermitido(caminho);
  const bytes = typeof conteudo === "string" ? Buffer.from(conteudo, "utf8") : conteudo;
  const dados = await api<{ commit: { sha: string; html_url: string } }>(`/contents/${caminho}`, {
    method: "PUT",
    body: JSON.stringify({
      message: mensagem,
      content: bytes.toString("base64"),
      ...(sha ? { sha } : {}),
      branch: branch(),
    }),
  });
  return dados.commit;
}

/** Apaga um arquivo do repositório. Não faz nada se ele já não existir. */
export async function apagarArquivo(caminho: string, mensagem: string) {
  exigirPermitido(caminho);
  const atual = await lerBruto(caminho);
  if (!atual) return null;
  const dados = await api<{ commit: { sha: string; html_url: string } }>(`/contents/${caminho}`, {
    method: "DELETE",
    body: JSON.stringify({ message: mensagem, sha: atual.sha, branch: branch() }),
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

  const arquivos = [...new Set(grupo.flatMap((c) => (c.files ?? []).map((f) => f.filename)))].filter(ehPermitido);
  if (arquivos.length === 0) throw new Error("Nada para desfazer.");

  const titulo = mensagem.split("\n")[0].slice(PREFIXO_COMMIT.length).trim();
  const mensagemDesfazer = `${PREFIXO_COMMIT} desfazer: ${titulo}`;
  let commit: { sha: string; html_url: string } | null = null;
  for (const arquivo of arquivos) {
    const anterior = await lerBruto(arquivo, pai);
    if (anterior) {
      const atual = await lerBruto(arquivo);
      commit = await gravarArquivo(arquivo, anterior.dados, atual?.sha, mensagemDesfazer);
    } else {
      commit = (await apagarArquivo(arquivo, mensagemDesfazer)) ?? commit;
    }
  }
  return commit;
}
