import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, isStepCount, tool } from "ai";
import { z } from "zod";
import { lerConfig } from "./chatConfig";
import { aceitaRaciocinio } from "./chatPrompt";
import {
  ARQUIVOS_EDITAVEIS,
  PREFIXO_COMMIT,
  type ArquivoEditavel,
  ehEditavel,
  gravarArquivo,
  lerArquivo,
} from "./github";
import { problemaNoCodigo } from "./validarCodigo";

export type Proposta = {
  arquivo: ArquivoEditavel;
  trechoAtual: string;
  trechoNovo: string;
  resumo: string;
};

export type MensagemEditor = {
  role: "user" | "assistant";
  content: string;
  /** Data URLs (JPEG/PNG/WebP). Só a última mensagem do usuário deve trazê-las. */
  imagens?: string[];
};

const instrucoes = `Você é o assistente de edição do site da escola Hikari Do. O dono da escola pede mudanças simples de conteúdo em português.

O que você pode fazer:
- Trocar textos (títulos, frases, perguntas frequentes, depoimentos, descrições).
- Trocar o número do WhatsApp. Ele aparece em content/site.ts em dois lugares: a constante whatsappNumero (só dígitos, com 55 e DDD, ex.: "5519999999999") e whatsapp.exibicao (formato "(19) 99999-9999"). Altere os dois.
- Ocultar ou mostrar seções: em content/site.ts, no bloco "secoes", troque true por false (ocultar) ou false por true (mostrar).

Arquivos permitidos: ${ARQUIVOS_EDITAVEIS.join(", ")}. A maioria dos textos está em content/site.ts; alguns títulos de seção estão escritos direto em components/Sections.tsx.

Como trabalhar:
1. Se houver print anexado, use-o para identificar a seção e o texto visível na tela. Leia esse texto no print e procure o mesmo texto no arquivo com lerArquivo antes de propor. Se não achar, diga o texto que leu na imagem e pergunte.
2. Use lerArquivo para ver o conteúdo atual antes de propor qualquer coisa. Nunca adivinhe o texto.
3. Use proporAlteracao com um trechoAtual copiado exatamente do arquivo (mesmos espaços, aspas e acentos), curto mas único no arquivo, e o trechoNovo correspondente.
4. Mude só o texto pedido. Preserve aspas, vírgulas, chaves, tags e classes CSS; o arquivo precisa continuar sendo código válido. Dentro de strings com aspas duplas, não use aspas duplas no texto novo.
5. Se o pedido envolver layout, cores, troca de fotos do site, código novo ou algo fora dessa lista, explique com educação que o painel só faz mudanças de conteúdo. O print anexo é só referência da área a editar, não um arquivo novo para publicar.
6. Professores (nomes, currículos e fotos) não são editados por aqui: oriente o usuário a usar a aba "Professores" do painel. O cabeçalho da seção fica em professoresTexto, em content/site.ts, e esse você pode editar.
7. Se o pedido estiver ambíguo, pergunte antes de propor.
8. Depois de propor, responda em uma ou duas frases dizendo o que vai mudar e peça para o usuário conferir e clicar em Confirmar. Você não grava nada: só o usuário confirma.

Responda sempre em português do Brasil, curto e sem markdown.`;

function contar(texto: string, trecho: string) {
  if (!trecho) return 0;
  return texto.split(trecho).length - 1;
}

export async function conversarEditor(mensagens: MensagemEditor[]) {
  const config = await lerConfig();
  if (!config.openaiApiKey) throw new Error("Cadastre a chave da OpenAI na aba Chatbot primeiro.");

  const propostas: Proposta[] = [];
  const arquivos = new Map<ArquivoEditavel, string>();

  async function conteudo(arquivo: ArquivoEditavel) {
    if (!arquivos.has(arquivo)) arquivos.set(arquivo, (await lerArquivo(arquivo)).conteudo);
    return arquivos.get(arquivo)!;
  }

  const caminho = z.enum(ARQUIVOS_EDITAVEIS);
  const openai = createOpenAI({ apiKey: config.openaiApiKey });
  const ultimaUser = [...mensagens].reverse().findIndex((m) => m.role === "user");
  const indiceUltimaUser = ultimaUser === -1 ? -1 : mensagens.length - 1 - ultimaUser;

  const mensagensModelo = mensagens.map((m, i) => {
    const imagens = i === indiceUltimaUser ? m.imagens?.filter(Boolean) ?? [] : [];
    if (m.role === "user" && imagens.length > 0) {
      return {
        role: "user" as const,
        content: [
          { type: "text" as const, text: m.content },
          ...imagens.map((image) => ({ type: "image" as const, image })),
        ],
      };
    }
    return { role: m.role, content: m.content };
  });

  try {
    const resultado = await generateText({
      model: openai(config.modelo),
      instructions: instrucoes,
      messages: mensagensModelo,
      ...(aceitaRaciocinio(config.modelo) ? { reasoning: "low" as const } : {}),
      stopWhen: isStepCount(8),
      tools: {
        lerArquivo: tool({
          description: "Lê o conteúdo atual de um arquivo do site no GitHub.",
          inputSchema: z.object({ arquivo: caminho }),
          execute: async ({ arquivo }) => ({ arquivo, conteudo: await conteudo(arquivo) }),
        }),
        proporAlteracao: tool({
          description:
            "Propõe trocar um trecho exato de um arquivo por um novo trecho. Não grava nada: o usuário confirma depois.",
          inputSchema: z.object({
            arquivo: caminho,
            trechoAtual: z.string().min(1).describe("Trecho copiado exatamente do arquivo, único nele."),
            trechoNovo: z.string().describe("Como o trecho deve ficar."),
            resumo: z.string().describe("Resumo curto da mudança, ex.: Troca o número do WhatsApp."),
          }),
          execute: async ({ arquivo, trechoAtual, trechoNovo, resumo }) => {
            if (trechoAtual === trechoNovo) return { ok: false, erro: "O trecho novo é igual ao atual." };
            const atual = await conteudo(arquivo);
            const vezes = contar(atual, trechoAtual);
            if (vezes === 0) return { ok: false, erro: "Trecho não encontrado. Leia o arquivo e copie o trecho exato." };
            if (vezes > 1) return { ok: false, erro: `Trecho aparece ${vezes} vezes. Use um trecho maior e único.` };
            // Confere junto com as propostas anteriores do mesmo arquivo, como vai ser publicado.
            let depois = atual;
            for (const p of propostas) if (p.arquivo === arquivo) depois = depois.replace(p.trechoAtual, () => p.trechoNovo);
            depois = depois.replace(trechoAtual, () => trechoNovo);
            const problema = problemaNoCodigo(arquivo, atual, depois);
            if (problema) {
              return { ok: false, erro: `Proposta recusada: ${problema}. Mude só o texto e preserve aspas, chaves e tags.` };
            }
            propostas.push({ arquivo, trechoAtual, trechoNovo, resumo });
            return { ok: true };
          },
        }),
      },
    });

    return { texto: resultado.text, propostas };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/image|vision|modalit|unsupported|not support/i.test(msg) && mensagensModelo.some((m) => Array.isArray(m.content))) {
      throw new Error(
        "O modelo selecionado não lê imagens; escolha um gpt-5, gpt-4.1 ou gpt-4o na aba Chatbot.",
      );
    }
    throw e;
  }
}

/** Aplica as propostas confirmadas, um commit por arquivo. */
export async function aplicarPropostas(propostas: Proposta[]) {
  if (propostas.length === 0) throw new Error("Nenhuma alteração para aplicar.");

  const porArquivo = new Map<ArquivoEditavel, Proposta[]>();
  for (const p of propostas) {
    if (!ehEditavel(p.arquivo)) throw new Error(`Arquivo não permitido: ${p.arquivo}`);
    porArquivo.set(p.arquivo, [...(porArquivo.get(p.arquivo) ?? []), p]);
  }

  const novos: { arquivo: ArquivoEditavel; texto: string; sha: string }[] = [];
  for (const [arquivo, lista] of porArquivo) {
    const atual = await lerArquivo(arquivo);
    let texto = atual.conteudo;
    for (const p of lista) {
      if (contar(texto, p.trechoAtual) !== 1) {
        throw new Error(`O arquivo ${arquivo} mudou desde a proposta. Peça a alteração de novo.`);
      }
      texto = texto.replace(p.trechoAtual, () => p.trechoNovo);
    }
    const problema = problemaNoCodigo(arquivo, atual.conteudo, texto);
    if (problema) throw new Error(`Nada foi publicado: ${problema}. Peça a alteração de novo com outras palavras.`);
    novos.push({ arquivo, texto, sha: atual.sha });
  }

  // Mesma mensagem em todos os commits do lote: o Desfazer reverte o grupo inteiro.
  const resumo = [...new Set(propostas.map((p) => p.resumo))].join("; ").slice(0, 120);
  const commits: { sha: string; html_url: string }[] = [];
  for (const n of novos) {
    commits.push(await gravarArquivo(n.arquivo, n.texto, n.sha, `${PREFIXO_COMMIT} ${resumo}`));
  }
  return commits;
}
