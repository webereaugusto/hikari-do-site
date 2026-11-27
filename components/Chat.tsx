"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { linkWhatsApp, site, type MensagemWhatsApp } from "@/content/site";
import { CHAT_EVENT } from "./ChatButton";
import { SparkIcon, WhatsAppIcon } from "./icons";

type Mensagem = { role: "user" | "assistant"; content: string };

const SAUDACAO = `Olá! Sou a assistente virtual do ${site.nome}. Posso explicar como funcionam as aulas, a aula experimental e como chegar. O que você quer saber?`;
const SEM_RESPOSTA = "Não consegui responder por aqui agora. Fale direto com a equipe: [WHATSAPP:geral]";
const SUGESTOES = ["Como funciona a aula experimental?", "Onde fica a escola?", "Quais são os dias de aula?"];

const MARCADOR = /\[WHATSAPP(?::(experimental|visita|geral))?\]/g;
const ROTULOS: Record<MensagemWhatsApp, string> = {
  experimental: "Agendar aula experimental",
  visita: "Agendar uma visita",
  geral: "Falar no WhatsApp",
};

/** Separa o texto da resposta do marcador que vira botão de WhatsApp. */
function separar(conteudo: string) {
  let tipo: MensagemWhatsApp | null = null;
  const texto = conteudo
    .replace(MARCADOR, (_, t) => {
      tipo = (t as MensagemWhatsApp) || "geral";
      return "";
    })
    // Esconde um marcador ainda incompleto enquanto a resposta chega.
    .replace(/\[W[A-Z:a-z]*$/, "")
    .trim();
  return { texto, tipo: tipo as MensagemWhatsApp | null };
}

export default function Chat() {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener(CHAT_EVENT, abrir);
    return () => window.removeEventListener(CHAT_EVENT, abrir);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    campo.current?.focus({ preventScroll: true });
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aberto]);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensagens, aberto]);

  const enviar = useCallback(
    async (pergunta: string) => {
      const conteudo = pergunta.trim();
      if (!conteudo || carregando) return;

      const historico: Mensagem[] = [...mensagens, { role: "user", content: conteudo }];
      setMensagens([...historico, { role: "assistant", content: "" }]);
      setTexto("");
      setCarregando(true);

      const responder = (resposta: string) =>
        setMensagens([...historico, { role: "assistant", content: resposta }]);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: historico }),
        });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

        const leitor = res.body.getReader();
        const decodificador = new TextDecoder();
        let resposta = "";
        for (;;) {
          const { done, value } = await leitor.read();
          if (done) break;
          resposta += decodificador.decode(value, { stream: true });
          responder(resposta);
        }
        if (!resposta.trim()) responder(SEM_RESPOSTA);
      } catch {
        responder(SEM_RESPOSTA);
      } finally {
        setCarregando(false);
      }
    },
    [mensagens, carregando],
  );

  const visiveis: Mensagem[] = [{ role: "assistant", content: SAUDACAO }, ...mensagens];

  return (
    <div className="chat-dock fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {aberto && (
        <section
          role="dialog"
          aria-label={`Chat com a assistente virtual do ${site.nome}`}
          className="chat-panel flex h-[min(34rem,calc(100svh-7rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl sm:w-[23.5rem]"
        >
          <header className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <div className="flex items-center gap-3">
              <img src="/img/simbolo.webp" alt="" width={44} height={36} className="h-9 w-11 object-contain" />
              <div>
                <p className="text-sm font-extrabold">Assistente {site.nome}</p>
                <p className="text-xs text-stone-500">Inteligência artificial · 24 horas</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Fechar chat"
              className="grid h-9 w-9 place-items-center rounded-full text-xl text-stone-500 hover:bg-stone-100"
            >
              ×
            </button>
          </header>

          <div ref={lista} className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
            {visiveis.map((m, i) => {
              const { texto: corpo, tipo } = separar(m.content);
              const esperando = m.role === "assistant" && !corpo && !tipo;
              return (
                <div key={i} className="flex flex-col gap-2">
                  <div className={`chat-bubble ${m.role}`}>
                    {esperando ? (
                      <span className="typing" aria-label="Digitando">
                        <span />
                        <span />
                        <span />
                      </span>
                    ) : (
                      corpo
                    )}
                  </div>
                  {tipo && (
                    <a
                      href={linkWhatsApp(tipo)}
                      target="_blank"
                      rel="noopener"
                      className="btn btn-primary !min-h-11 self-start !px-5 !py-2 !text-sm"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      {ROTULOS[tipo]}
                    </a>
                  )}
                </div>
              );
            })}

            {mensagens.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGESTOES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => enviar(s)}
                    className="rounded-full border border-stone-300 px-3 py-1.5 text-left text-xs font-semibold text-stone-700 hover:border-brand"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-stone-200 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
          >
            <input
              ref={campo}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={600}
              placeholder="Escreva sua pergunta"
              aria-label="Sua pergunta"
              className="h-11 min-w-0 flex-1 rounded-full bg-stone-100 px-4 text-sm text-stone-900 placeholder:text-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
            <button
              type="submit"
              disabled={carregando || !texto.trim()}
              aria-label="Enviar"
              className="grid h-11 w-11 flex-none place-items-center rounded-full bg-brand text-white disabled:opacity-40"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <div className="flex items-center gap-3">
        <a
          href={linkWhatsApp("geral")}
          target="_blank"
          rel="noopener"
          aria-label="Falar no WhatsApp"
          className="wa-pulse grid h-13 w-13 place-items-center rounded-full bg-[#25d366] text-white shadow-lg shadow-black/30 transition-transform hover:-translate-y-0.5"
        >
          <WhatsAppIcon className="h-6 w-6" />
        </a>
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          className="btn btn-primary !min-h-13 !rounded-full shadow-lg shadow-black/30"
        >
          <SparkIcon className="h-4 w-4" />
          <span>{aberto ? "Fechar" : "Fale com a IA"}</span>
        </button>
      </div>
    </div>
  );
}
