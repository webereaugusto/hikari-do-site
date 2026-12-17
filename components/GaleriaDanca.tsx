"use client";

import { useEffect, useRef, useState } from "react";

export type FotoGaleria = { src: string; alt: string; largura: number; altura: number };

/**
 * Grade de miniaturas no estilo perfil de rede social. Clicar abre o visualizador,
 * com setas, teclado (← → Esc) e arraste no celular.
 */
export default function GaleriaDanca({
  fotos,
  titulo,
  legenda,
}: {
  fotos: FotoGaleria[];
  titulo: string;
  legenda?: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const toqueX = useRef<number | null>(null);
  const [atual, setAtual] = useState(0);

  const total = fotos.length;
  const ir = (i: number) => setAtual((i + total) % total);

  function abrir(i: number) {
    setAtual(i);
    dialogo.current?.showModal();
  }

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    const teclas = (e: KeyboardEvent) => {
      if (!d.open) return;
      if (e.key === "ArrowRight") setAtual((i) => (i + 1) % total);
      if (e.key === "ArrowLeft") setAtual((i) => (i - 1 + total) % total);
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  }, [total]);

  const foto = fotos[atual];

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="galeria-avatar" aria-hidden>
          <img src="/img/simbolo.webp" alt="" width={64} height={64} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-lg font-black text-charcoal uppercase italic">{titulo}</p>
          {legenda && <p className="text-sm text-stone-600">{legenda}</p>}
        </div>
      </div>

      <ul className="galeria-grade">
        {fotos.map((f, i) => (
          <li key={f.src}>
            <button type="button" onClick={() => abrir(i)} aria-label={`Abrir foto ${i + 1} de ${total}: ${f.alt}`}>
              <img src={f.src} alt="" width={f.largura} height={f.altura} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogo}
        className="galeria-visor"
        aria-label={titulo}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <figure
          className="galeria-post"
          onTouchStart={(e) => (toqueX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (toqueX.current === null) return;
            const dx = e.changedTouches[0].clientX - toqueX.current;
            if (Math.abs(dx) > 40) ir(atual + (dx < 0 ? 1 : -1));
            toqueX.current = null;
          }}
        >
          <div className="galeria-post-foto">
            <img key={foto.src} src={foto.src} alt={foto.alt} width={foto.largura} height={foto.altura} />
            {total > 1 && (
              <>
                <button type="button" className="galeria-nav esquerda" onClick={() => ir(atual - 1)} aria-label="Foto anterior">
                  ‹
                </button>
                <button type="button" className="galeria-nav direita" onClick={() => ir(atual + 1)} aria-label="Próxima foto">
                  ›
                </button>
                <div className="galeria-pontos" aria-hidden>
                  {fotos.map((f, i) => (
                    <span key={f.src} className={i === atual ? "ativo" : undefined} />
                  ))}
                </div>
              </>
            )}
          </div>
          <figcaption className="galeria-post-legenda">
            <span className="galeria-avatar pequeno" aria-hidden>
              <img src="/img/simbolo.webp" alt="" width={64} height={64} />
            </span>
            <p className="min-w-0 flex-1 text-sm text-stone-700">
              <strong className="mr-1.5 text-charcoal">Hikari Do</strong>
              {foto.alt}
            </p>
            <span className="shrink-0 text-xs font-bold text-stone-500" aria-live="polite">
              {atual + 1}/{total}
            </span>
          </figcaption>
        </figure>
        <form method="dialog">
          <button className="galeria-fechar" aria-label="Fechar">
            ×
          </button>
        </form>
      </dialog>
    </div>
  );
}
