import "server-only";
import { gravarJson, lerJson } from "./armazenamento";

/**
 * Teto diário de mensagens do chat do site, para segurar o gasto com a OpenAI.
 *
 * O total do dia fica salvo no Blob. Para não gravar a cada mensagem, cada instância soma
 * localmente e descarrega no Blob a cada 10 mensagens ou 1 minuto. Por isso o teto é
 * aproximado (pode passar um pouco), mas vale entre todas as instâncias.
 */
const CAMINHO_BLOB = "config/uso-chat.json";
const NOME_LOCAL = "uso-chat.json";
const SINCRONIZAR_MS = 60_000;
const DESCARREGAR_A_CADA = 10;

/** Por pessoa (IP), por dia. Evita que um só visitante gaste o teto inteiro. */
export const MAX_POR_IP_DIA = 60;

type UsoSalvo = { dia: string; total: number };

const estado = {
  dia: "",
  /** Total salvo no Blob na última leitura. */
  salvo: 0,
  /** Mensagens desta instância ainda não gravadas. */
  pendente: 0,
  sincronizadoEm: 0,
  descarregadoEm: Date.now(),
  descarregando: false,
};
const porIp = new Map<string, { dia: string; total: number }>();

export function diaHoje() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}

async function lerSalvo(dia: string) {
  const uso = await lerJson<UsoSalvo>(CAMINHO_BLOB, NOME_LOCAL);
  return uso?.dia === dia ? Number(uso.total) || 0 : 0;
}

/** Total aproximado de mensagens respondidas hoje (para o painel). */
export async function lerUsoHoje() {
  const dia = diaHoje();
  const salvo = await lerSalvo(dia);
  return salvo + (estado.dia === dia ? estado.pendente : 0);
}

/**
 * Conta uma mensagem se ainda couber no teto. Devolve o motivo da recusa, ou null se pode responder.
 */
export async function reservarMensagem(ip: string, limiteDiario: number): Promise<"ip" | "dia" | null> {
  const dia = diaHoje();
  const agora = Date.now();

  if (estado.dia !== dia) {
    Object.assign(estado, { dia, salvo: 0, pendente: 0, sincronizadoEm: 0 });
  }
  if (agora - estado.sincronizadoEm > SINCRONIZAR_MS) {
    estado.salvo = await lerSalvo(dia);
    estado.sincronizadoEm = agora;
  }

  const doIp = porIp.get(ip);
  const totalIp = doIp?.dia === dia ? doIp.total : 0;
  if (totalIp >= MAX_POR_IP_DIA) return "ip";
  if (estado.salvo + estado.pendente >= limiteDiario) return "dia";

  if (porIp.size > 5000) porIp.clear();
  porIp.set(ip, { dia, total: totalIp + 1 });
  estado.pendente += 1;
  return null;
}

/** Grava as mensagens pendentes no Blob. Chame depois de responder (fora do caminho da resposta). */
export async function descarregarUso({ limiteDiario = Infinity } = {}) {
  const agora = Date.now();
  // Perto do teto grava na hora, para as outras instâncias pararem também.
  const devido =
    estado.pendente >= DESCARREGAR_A_CADA ||
    agora - estado.descarregadoEm > SINCRONIZAR_MS ||
    estado.salvo + estado.pendente >= limiteDiario - DESCARREGAR_A_CADA;
  if (!devido || estado.pendente === 0 || estado.descarregando) return;

  estado.descarregando = true;
  const dia = estado.dia;
  const enviando = estado.pendente;
  try {
    const total = (await lerSalvo(dia)) + enviando;
    await gravarJson(CAMINHO_BLOB, NOME_LOCAL, { dia, total } satisfies UsoSalvo);
    if (estado.dia === dia) {
      estado.pendente -= enviando;
      estado.salvo = total;
      estado.sincronizadoEm = Date.now();
    }
    estado.descarregadoEm = Date.now();
  } catch (e) {
    console.error("[uso-chat]", e);
  } finally {
    estado.descarregando = false;
  }
}
