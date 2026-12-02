import "server-only";
import { headers } from "next/headers";
import { gravarJson, lerJson } from "./armazenamento";

/**
 * Freio contra adivinhação da senha do painel.
 * - Por IP: 5 senhas erradas em 15 minutos bloqueiam aquele IP por 15 minutos.
 * - Geral: 20 senhas erradas em 15 minutos (somando todos os IPs) bloqueiam o login por 15 minutos.
 * Fica salvo no Blob (vale entre instâncias) e também em memória (segura rajadas na mesma instância).
 * Durante o bloqueio a senha nem é conferida, então acertar nesse período não adianta.
 */
const JANELA_MS = 15 * 60 * 1000;
const MAX_POR_IP = 5;
const MAX_GERAL = 20;

const CAMINHO_BLOB = "config/login-tentativas.json";
const NOME_LOCAL = "login-tentativas.json";

type Registro = {
  /** Horários (ms) das senhas erradas por IP, só dentro da janela. */
  ips: Record<string, number[]>;
  /** Horários (ms) de todas as senhas erradas, só dentro da janela. */
  geral: number[];
  bloqueioGeralAte: number;
};

const vazio = (): Registro => ({ ips: {}, geral: [], bloqueioGeralAte: 0 });

/** Tentativas em andamento ou recentes nesta instância, contadas antes de conferir a senha. */
const memoria = new Map<string, number[]>();

async function ipAtual() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";
}

function recentes(lista: number[] | undefined, agora: number) {
  return (lista ?? []).filter((t) => t > agora - JANELA_MS);
}

function limpar(r: Registro, agora: number): Registro {
  const ips: Record<string, number[]> = {};
  for (const [ip, lista] of Object.entries(r.ips ?? {})) {
    const l = recentes(lista, agora);
    if (l.length) ips[ip] = l;
  }
  return { ips, geral: recentes(r.geral, agora), bloqueioGeralAte: r.bloqueioGeralAte ?? 0 };
}

async function ler(agora: number) {
  return limpar((await lerJson<Registro>(CAMINHO_BLOB, NOME_LOCAL)) ?? vazio(), agora);
}

function minutos(ms: number) {
  return Math.max(1, Math.ceil(ms / 60_000));
}

/**
 * Chame antes de conferir a senha. Devolve uma mensagem de bloqueio, ou null se pode tentar.
 * Também devolve o IP para usar em `registrarFalha`/`registrarSucesso`.
 */
export async function verificarBloqueio(): Promise<{ ip: string; bloqueio: string | null }> {
  const agora = Date.now();
  const ip = await ipAtual();

  const locais = [...recentes(memoria.get(ip), agora), agora];
  memoria.set(ip, locais);
  if (memoria.size > 2000) memoria.clear();
  if (locais.length > MAX_POR_IP) {
    return { ip, bloqueio: `Muitas tentativas. Espere ${minutos(locais[0] + JANELA_MS - agora)} minutos.` };
  }

  const r = await ler(agora);
  if (r.bloqueioGeralAte > agora) {
    return {
      ip,
      bloqueio: `Login bloqueado por excesso de senhas erradas. Tente de novo em ${minutos(r.bloqueioGeralAte - agora)} minutos.`,
    };
  }
  const doIp = r.ips[ip] ?? [];
  if (doIp.length >= MAX_POR_IP) {
    return { ip, bloqueio: `Muitas tentativas. Espere ${minutos(doIp[0] + JANELA_MS - agora)} minutos.` };
  }
  return { ip, bloqueio: null };
}

export async function registrarFalha(ip: string) {
  const agora = Date.now();
  const r = await ler(agora);
  r.ips[ip] = [...(r.ips[ip] ?? []), agora];
  r.geral.push(agora);
  if (r.geral.length >= MAX_GERAL) r.bloqueioGeralAte = agora + JANELA_MS;
  await gravarJson(CAMINHO_BLOB, NOME_LOCAL, r);
}

export async function registrarSucesso(ip: string) {
  memoria.delete(ip);
  const agora = Date.now();
  const r = await ler(agora);
  if (!r.ips[ip]) return;
  delete r.ips[ip];
  await gravarJson(CAMINHO_BLOB, NOME_LOCAL, r);
}
