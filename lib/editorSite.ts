import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  ARQUIVO_HISTORICO,
  ARQUIVOS_EDITAVEIS,
  PREFIXO_COMMIT,
  type ArquivoEditavel,
  ehEditavel,
  githubConfigurado,
  gravarArquivo,
  lerArquivo,
  lerArquivoOpcional,
} from "./github";
import { problemaNoCodigo } from "./validarCodigo";

export type Proposta = {
  arquivo: ArquivoEditavel;
  trechoAtual: string;
  trechoNovo: string;
  resumo: string;
};

/** Sem GitHub (desenvolvimento local), o editor lê e grava direto nos arquivos do projeto. */
const caminhoLocal = (arquivo: string) => path.join(/* turbopackIgnore: true */ process.cwd(), ...arquivo.split("/"));

async function lerFonte(arquivo: ArquivoEditavel) {
  if (githubConfigurado()) return lerArquivo(arquivo);
  return { conteudo: await fs.readFile(caminhoLocal(arquivo), "utf8"), sha: "" };
}

function contar(texto: string, trecho: string) {
  if (!trecho) return 0;
  return texto.split(trecho).length - 1;
}

/** Uma troca de texto gravada: `de` e `para` são os trechos exatos do arquivo. */
export type Troca = { arquivo: ArquivoEditavel; de: string; para: string };
/** Uma publicação do editor, com data e hora. */
export type VersaoEditor = { id: string; data: string; descricao: string; trocas: Troca[] };

const MAX_VERSOES = 60;

async function lerHistorico(): Promise<{ lista: VersaoEditor[]; sha?: string }> {
  let bruto: string | null = null;
  let sha: string | undefined;
  if (githubConfigurado()) {
    const arq = await lerArquivoOpcional(ARQUIVO_HISTORICO);
    if (arq) [bruto, sha] = [arq.conteudo, arq.sha];
  } else {
    bruto = await fs.readFile(caminhoLocal(ARQUIVO_HISTORICO), "utf8").catch(() => null);
  }
  if (!bruto) return { lista: [], sha };
  try {
    const lista = JSON.parse(bruto);
    return { lista: Array.isArray(lista) ? lista : [], sha };
  } catch {
    return { lista: [], sha };
  }
}

/** Versões publicadas, da mais nova para a mais antiga (sem os trechos de código). */
export async function listarVersoes() {
  const { lista } = await lerHistorico();
  return lista
    .map((v) => ({ id: v.id, data: v.data, descricao: v.descricao, qtd: v.trocas.length }))
    .reverse();
}

/**
 * Aplica as trocas (na ordem) e grava tudo junto com uma nova entrada no histórico.
 * Com `tolerante`, troca que não acha o texto é pulada em vez de travar.
 */
async function gravarTrocas(trocas: Troca[], descricao: string, tolerante = false) {
  const textos = new Map<ArquivoEditavel, { original: string; texto: string; sha: string }>();
  const feitas: Troca[] = [];
  let puladas = 0;

  for (const t of trocas) {
    if (!ehEditavel(t.arquivo)) throw new Error(`Arquivo não permitido: ${t.arquivo}`);
    if (!textos.has(t.arquivo)) {
      const atual = await lerFonte(t.arquivo);
      textos.set(t.arquivo, { original: atual.conteudo, texto: atual.conteudo, sha: atual.sha });
    }
    const f = textos.get(t.arquivo)!;
    if (contar(f.texto, t.de) !== 1) {
      if (tolerante) {
        puladas++;
        continue;
      }
      throw new Error(`O arquivo ${t.arquivo} mudou desde a edição. Recarregue a prévia e edite de novo.`);
    }
    f.texto = f.texto.replace(t.de, () => t.para);
    feitas.push(t);
  }
  if (feitas.length === 0) throw new Error("Nenhum dos textos dessa versão foi encontrado no site atual.");

  for (const [arquivo, f] of textos) {
    const problema = problemaNoCodigo(arquivo, f.original, f.texto);
    if (problema) throw new Error(`Nada foi publicado: ${problema}.`);
  }

  const historico = await lerHistorico();
  const versao: VersaoEditor = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    data: new Date().toISOString(),
    descricao: descricao.slice(0, 200),
    trocas: feitas,
  };
  const lista = [...historico.lista, versao].slice(-MAX_VERSOES);
  const json = JSON.stringify(lista, null, 2) + "\n";

  const commits: { sha: string; html_url: string }[] = [];
  const mudados = [...textos].filter(([, f]) => f.texto !== f.original);
  if (!githubConfigurado()) {
    for (const [arquivo, f] of mudados) await fs.writeFile(caminhoLocal(arquivo), f.texto, "utf8");
    await fs.writeFile(caminhoLocal(ARQUIVO_HISTORICO), json, "utf8");
    return { commits, puladas, aplicadas: feitas.length };
  }
  // Mesma mensagem em todos os commits do lote.
  const mensagem = `${PREFIXO_COMMIT} ${versao.descricao.slice(0, 120)}`;
  for (const [arquivo, f] of mudados) commits.push(await gravarArquivo(arquivo, f.texto, f.sha, mensagem));
  commits.push(await gravarArquivo(ARQUIVO_HISTORICO, json, historico.sha, mensagem));
  return { commits, puladas, aplicadas: feitas.length };
}

/** Publica as edições feitas na prévia. */
export async function aplicarPropostas(propostas: Proposta[]) {
  if (propostas.length === 0) throw new Error("Nenhuma alteração para aplicar.");
  const descricao = propostas.map((p) => `“${p.trechoNovo.slice(0, 60)}”`).join(", ");
  const r = await gravarTrocas(
    propostas.map((p) => ({ arquivo: p.arquivo, de: p.trechoAtual, para: p.trechoNovo })),
    descricao,
  );
  return r.commits;
}

/**
 * Volta o site para como estava logo depois da versão `id` (ou antes de todas, com null),
 * desfazendo só as trocas de texto feitas depois dela. O resto do código não é tocado.
 */
export async function voltarParaVersao(id: string | null) {
  const { lista } = await lerHistorico();
  const indice = id === null ? -1 : lista.findIndex((v) => v.id === id);
  if (id !== null && indice < 0) throw new Error("Versão não encontrada. Recarregue a página.");
  const depois = lista.slice(indice + 1);
  if (depois.length === 0) throw new Error("O site já está nessa versão.");

  // Desfaz da mais nova para a mais antiga, cada troca ao contrário.
  const inversas = depois
    .slice()
    .reverse()
    .flatMap((v) => v.trocas.slice().reverse().map((t) => ({ arquivo: t.arquivo, de: t.para, para: t.de })));
  const alvo = id === null ? "a versão inicial" : `a versão de ${quando(lista[indice].data)}`;
  return gravarTrocas(inversas, `Voltou para ${alvo}`, true);
}

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Escapa o texto para regex, aceitando qualquer quebra de linha ou espaço entre as palavras (JSX quebra linhas). */
function padraoFlexivel(texto: string) {
  const partes = texto.trim().split(/\s+/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(partes.join("\\s+"), "g");
}

/** Aspas retas quebrariam as strings de content/site.ts: vira aspas curvas. */
function aspasCurvas(texto: string) {
  return texto.replace(/"([^"]*)"/g, "\u201c$1\u201d").replace(/"/g, "\u201d");
}

/**
 * Edição direta feita na prévia: acha o texto antigo nos arquivos editáveis e monta a proposta.
 * Não grava nada; a publicação passa pelo mesmo Confirmar das propostas do chat.
 */
export async function propostaDeTexto(antigo: string, novo: string): Promise<Proposta> {
  const de = antigo.replace(/\s+/g, " ").trim();
  // Apagar uma palavra no fim da frase deixa "texto ." — tira o espaço antes da pontuação.
  const para = aspasCurvas(novo.replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim());
  if (!de || !para) throw new Error("O texto não pode ficar vazio.");
  if (de === para) throw new Error("O texto não mudou.");

  const achados: { arquivo: ArquivoEditavel; trecho: string; conteudo: string }[] = [];
  for (const arquivo of ARQUIVOS_EDITAVEIS) {
    const conteudo = (await lerFonte(arquivo)).conteudo;
    for (const m of conteudo.matchAll(padraoFlexivel(de))) achados.push({ arquivo, trecho: m[0], conteudo });
  }
  if (achados.length === 0) {
    throw new Error(
      "Não achei esse texto pronto no código (ele pode ser montado em partes ou vir do cadastro de professores). Peça a mudança pelo chat.",
    );
  }
  if (achados.length > 1) {
    throw new Error("Esse texto aparece em mais de um lugar do código. Peça a mudança pelo chat, dizendo qual deles.");
  }
  const { arquivo, trecho, conteudo } = achados[0];
  const depois = conteudo.replace(trecho, () => para);
  const problema = problemaNoCodigo(arquivo, conteudo, depois);
  if (problema) throw new Error(`Não dá para gravar assim: ${problema}. Tente sem símbolos como { } < >.`);
  const curto = (t: string) => (t.length > 50 ? `${t.slice(0, 47)}...` : t);
  return { arquivo, trechoAtual: trecho, trechoNovo: para, resumo: `Troca "${curto(de)}" por "${curto(para)}"` };
}
