"use client";

import { useEffect, useId, useRef, useState } from "react";

type Sublink = { href: string; texto: string };

/**
 * Item do menu do computador sem link próprio: abre uma lista de links (sempre em nova aba).
 * Abre ao passar o mouse, ao clicar ou pelo teclado (Enter/espaço); fecha com Esc ou clicando fora.
 */
export default function MenuLinks({ titulo, links }: { titulo: string; links: Sublink[] }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const fecharDepois = useRef<number | undefined>(undefined);
  /** Aberto pelo mouse: o clique seguinte no botão mantém aberto em vez de fechar. */
  const abertoPorHover = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botao.current?.focus();
      }
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  useEffect(() => () => window.clearTimeout(fecharDepois.current), []);

  function entrar(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(fecharDepois.current);
    if (!aberto) abertoPorHover.current = true;
    setAberto(true);
  }

  function sair(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(fecharDepois.current);
    fecharDepois.current = window.setTimeout(() => {
      abertoPorHover.current = false;
      setAberto(false);
    }, 180);
  }

  function clicar() {
    if (abertoPorHover.current) {
      abertoPorHover.current = false;
      setAberto(true);
      return;
    }
    setAberto((v) => !v);
  }

  return (
    <div
      ref={raiz}
      className={`menu-links ${aberto ? "is-open" : ""}`}
      onPointerEnter={entrar}
      onPointerLeave={sair}
      onBlur={(e) => {
        if (!raiz.current?.contains(e.relatedTarget as Node)) setAberto(false);
      }}
    >
      <button
        ref={botao}
        type="button"
        className="menu-links-botao"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={clicar}
      >
        {titulo}
        <svg viewBox="0 0 12 12" aria-hidden className="menu-links-seta">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <ul id={id} className="menu-links-lista" hidden={!aberto}>
        {links.map((l) => (
          <li key={`${l.href}-${l.texto}`}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" onClick={() => setAberto(false)}>
              {l.texto}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
