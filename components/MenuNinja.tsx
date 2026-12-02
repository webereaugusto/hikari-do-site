"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WhatsAppIcon } from "./icons";

/** Item do menu: link para uma seção, ou grupo sem link próprio com sublinks externos (abrem em nova aba). */
export type ItemMenu =
  | { href: string; texto: string; filhos?: undefined }
  | { href?: undefined; texto: string; filhos: { href: string; texto: string }[] };

const KANJI_NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function Shuriken({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M50 0 L60 40 L100 50 L60 60 L50 100 L40 60 L0 50 L40 40 Z"
      />
      <circle cx="50" cy="50" r="7" fill="#121212" />
    </svg>
  );
}

/** Menu mobile em tela cheia: corte de katana, bomba de fumaça e entrada ninja dos links. */
export default function MenuNinja({ links, whatsapp }: { links: ItemMenu[]; whatsapp: string }) {
  const [aberto, setAberto] = useState(false);
  const [montado, setMontado] = useState(false);
  const primeiroLink = useRef<HTMLAnchorElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("ninja-aberto", aberto);
    if (!aberto) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botao.current?.focus();
      }
    };
    const onResize = () => window.innerWidth >= 1024 && setAberto(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    const foco = window.setTimeout(() => primeiroLink.current?.focus({ preventScroll: true }), 450);
    return () => {
      html.classList.remove("ninja-aberto");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(foco);
    };
  }, [aberto]);

  const fechar = () => setAberto(false);

  return (
    <>
      <button
        ref={botao}
        type="button"
        className={`ninja-burger lg:hidden ${aberto ? "is-open" : ""}`}
        aria-label={aberto ? "Fechar menu" : "Abrir menu"}
        aria-expanded={aberto}
        aria-controls="menu-ninja"
        onClick={() => setAberto((v) => !v)}
      >
        <span className="ninja-burger-linha" />
        <span className="ninja-burger-linha" />
        <span className="ninja-burger-linha" />
      </button>

      {montado &&
        createPortal(
          <div
            id="menu-ninja"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className={`ninja-menu lg:hidden ${aberto ? "is-open" : ""}`}
            inert={!aberto}
          >
            <span className="ninja-corte" aria-hidden />
            <div className="ninja-fumaca" aria-hidden>
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="ninja-painel">
              <span className="ninja-sol" aria-hidden />
              <span className="ninja-kanji" aria-hidden>
                光道
              </span>
              <Shuriken className="ninja-shuriken" />

              <nav className="ninja-nav" aria-label="Seções">
                <p className="ninja-titulo">
                  <span aria-hidden>道</span> O caminho
                </p>
                <ul>
                  {links.map((l, i) => (
                    <li key={l.href ?? l.texto} style={{ "--i": i } as React.CSSProperties}>
                      {l.filhos ? (
                        <>
                          <span className="ninja-grupo" id={`ninja-grupo-${i}`}>
                            <span className="ninja-num" aria-hidden>
                              {KANJI_NUM[i] ?? i + 1}
                            </span>
                            <span className="ninja-texto">{l.texto}</span>
                          </span>
                          <ul className="ninja-sublinks" aria-labelledby={`ninja-grupo-${i}`}>
                            {l.filhos.map((f) => (
                              <li key={`${f.href}-${f.texto}`}>
                                <a href={f.href} target="_blank" rel="noopener noreferrer" onClick={fechar}>
                                  {f.texto}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <a href={l.href} ref={i === 0 ? primeiroLink : undefined} onClick={fechar}>
                          <span className="ninja-num" aria-hidden>
                            {KANJI_NUM[i] ?? i + 1}
                          </span>
                          <span className="ninja-texto">{l.texto}</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="ninja-rodape" style={{ "--i": links.length } as React.CSSProperties}>
                <a href={whatsapp} target="_blank" rel="noopener" className="btn btn-primary ninja-cta" onClick={fechar}>
                  <WhatsAppIcon />
                  Agendar aula experimental
                </a>
                <span className="ninja-hanko" aria-hidden>
                  光
                </span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
