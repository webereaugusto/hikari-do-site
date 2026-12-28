"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { linkWhatsApp, site, type MensagemWhatsApp } from "@/content/site";
import { CHAT_EVENT } from "./ChatButton";
import { WhatsAppIcon } from "./icons";

type Mensagem = { role: "user" | "assistant"; content: string };

const SAUDACAO = `Olá! Sou a assistente virtual do ${site.nome}. Posso explicar como funcionam as aulas, a aula experimental e como chegar. O que você quer saber?`;
const SEM_RESPOSTA = "Não consegui responder por aqui agora. Fale direto com a equipe: [WHATSAPP:geral]";
const SUGESTOES = ["Como funciona a aula experimental?", "Onde fica a escola?", "Quais são os dias de aula?"];

const CELULAR = "(max-width: 639px)";

const MARCADOR = /\[WHATSAPP(?::(experimental|visita|geral|inclusao))?\]/g;
const ROTULOS: Record<MensagemWhatsApp, string> = {
  experimental: "Agendar aula experimental",
  visita: "Agendar uma visita",
  geral: "Falar no WhatsApp",
  inclusao: "Falar sobre inclusão no WhatsApp",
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

function ChatBubbleIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M4.5 4.75A2.75 2.75 0 0 1 7.25 2h9.5A2.75 2.75 0 0 1 19.5 4.75v8.5A2.75 2.75 0 0 1 16.75 16H10.6l-3.86 3.22a.9.9 0 0 1-1.49-.68V16H7.25A2.75 2.75 0 0 1 4.5 13.25v-8.5Z" />
    </svg>
  );
}

function CtaAgendamento({ tipo }: { tipo: MensagemWhatsApp }) {
  const primario = tipo === "visita" ? "visita" : "experimental";
  const rotulo = tipo === "visita" ? ROTULOS.visita : ROTULOS.experimental;

  return (
    <div className="chat-cta">
      <p className="chat-cta-titulo">
        <span className="chat-cta-linha" aria-hidden />
        <span>Seu primeiro passo no tatame</span>
        <span className="chat-cta-linha" aria-hidden />
      </p>
      <a
        href={linkWhatsApp(primario)}
        target="_blank"
        rel="noopener"
        className="chat-cta-btn"
      >
        <WhatsAppIcon className="h-4 w-4" />
        <span>{rotulo}</span>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
      <a href={linkWhatsApp("geral")} target="_blank" rel="noopener" className="chat-cta-link">
        Falar no WhatsApp
      </a>
    </div>
  );
}

export default function Chat() {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const painel = useRef<HTMLElement>(null);

  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener(CHAT_EVENT, abrir);
    return () => window.removeEventListener(CHAT_EVENT, abrir);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    // No celular o teclado só sobe quando a pessoa toca no campo, como nos apps de chat.
    if (!window.matchMedia(CELULAR).matches) campo.current?.focus({ preventScroll: true });
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aberto]);

  // Celular: o chat ocupa a tela toda e acompanha a área visível quando o teclado abre.
  useEffect(() => {
    if (!aberto || !window.matchMedia(CELULAR).matches) return;
    const vv = window.visualViewport;
    const raiz = document.documentElement;
    const ajustar = () => {
      const el = painel.current;
      if (!el) return;
      el.style.setProperty("--chat-h", `${vv?.height ?? window.innerHeight}px`);
      el.style.setProperty("--chat-top", `${vv?.offsetTop ?? 0}px`);
      lista.current?.scrollTo({ top: lista.current.scrollHeight });
    };
    ajustar();
    vv?.addEventListener("resize", ajustar);
    vv?.addEventListener("scroll", ajustar);
    raiz.classList.add("chat-aberto");
    return () => {
      vv?.removeEventListener("resize", ajustar);
      vv?.removeEventListener("scroll", ajustar);
      raiz.classList.remove("chat-aberto");
    };
  }, [aberto]);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensagens, aberto]);

  // O campo cresce com o texto, até um limite.
  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + el.offsetHeight - el.clientHeight, 140)}px`;
  }, [texto, aberto]);

  const enviar = useCallback(
    async (pergunta: string) => {
      const conteudo = pergunta.trim();
      if (!conteudo || carregando) return;

      const historico: Mensagem[] = [...mensagens, { role: "user", content: conteudo }];
      setMensagens([...historico, { role: "assistant", content: "" }]);
      setTexto("");
      setCarregando(true);
      // Celular: o teclado abaixa ao enviar e a conversa ocupa a tela. No computador o foco fica no campo.
      if (window.matchMedia(CELULAR).matches) campo.current?.blur();
      else campo.current?.focus({ preventScroll: true });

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
          ref={painel}
          role="dialog"
          aria-label={`Chat com a assistente virtual do ${site.nome}`}
          className="chat-panel flex flex-col overflow-hidden sm:h-[min(36rem,calc(100svh-6.5rem))] sm:w-[25.5rem]"
        >
          <header className="chat-header">
            <div className="chat-header-main">
              <img src="/img/simbolo.webp" alt="" width={56} height={45} className="chat-logo" />
              <div className="chat-header-texto min-w-0">
                <p className="chat-eyebrow">Assistente virtual</p>
                <p className="chat-brand">HIKARI DO</p>
                <p className="chat-sub">Inteligência artificial · 24 horas</p>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar chat"
                className="chat-fechar"
              >
                ×
              </button>
            </div>
            <img
              src="/img/chat/ramo.webp"
              alt=""
              width={140}
              height={70}
              className="chat-ramo"
              aria-hidden
            />
            <span className="chat-selo" aria-hidden />
            <div className="chat-divisor" aria-hidden />
          </header>

          <div ref={lista} className="chat-lista min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
            {visiveis.map((m, i) => {
              const { texto: corpo, tipo } = separar(m.content);
              const esperando = m.role === "assistant" && !corpo && !tipo;
              const agendamento = tipo === "experimental" || tipo === "visita";
              return (
                <div key={i} className={`chat-msg chat-msg-${m.role}`}>
                  <div className={`chat-bubble ${m.role}`}>
                    {m.role === "assistant" && !esperando && (
                      <span className="chat-remetente">HIKARI DO</span>
                    )}
                    {esperando ? (
                      <span className="typing" aria-label="Digitando">
                        <span />
                        <span />
                        <span />
                      </span>
                    ) : (
                      <span className="chat-texto">{corpo}</span>
                    )}
                  </div>
                  {agendamento && <CtaAgendamento tipo={tipo} />}
                  {tipo === "geral" && (
                    <a
                      href={linkWhatsApp("geral")}
                      target="_blank"
                      rel="noopener"
                      className="chat-cta-link chat-cta-link-solto"
                    >
                      {ROTULOS.geral}
                    </a>
                  )}
                </div>
              );
            })}

            {mensagens.length === 0 && (
              <div className="chat-sugestoes">
                {SUGESTOES.map((s) => (
                  <button key={s} type="button" onClick={() => enviar(s)} className="chat-chip">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="chat-paisagem" aria-hidden>
            <img src="/img/chat/paisagem.webp" alt="" width={900} height={286} />
          </div>

          <form
            className="chat-form flex flex-none items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
          >
            <textarea
              ref={campo}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  enviar(texto);
                }
              }}
              rows={1}
              maxLength={600}
              enterKeyHint="send"
              placeholder="Escreva sua pergunta..."
              aria-label="Sua pergunta"
              className="chat-campo min-w-0 flex-1 resize-none"
            />
            <button
              type="submit"
              disabled={carregando || !texto.trim()}
              aria-label="Enviar mensagem"
              className="chat-enviar"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="chat-enviar-detalhe" aria-hidden />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-label={aberto ? "Fechar chat" : "Abrir assistente virtual"}
        className={`chat-fab ${aberto ? "" : "wa-pulse"}`}
      >
        {aberto ? <span className="text-3xl leading-none">×</span> : <ChatBubbleIcon />}
      </button>
    </div>
  );
}
