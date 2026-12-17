"use client";

import { useRef } from "react";
import { SECOES_CURRICULO, SEPARADOR_DETALHE, type Professor } from "@/content/site";

/** Separa "Principal — detalhe" para mostrar o detalhe em tom mais claro. */
function Item({ texto }: { texto: string }) {
  const i = texto.indexOf(SEPARADOR_DETALHE);
  if (i < 0) return <span className="text-hero-cream">{texto}</span>;
  return (
    <>
      <span className="font-semibold text-hero-cream">{texto.slice(0, i)}</span>
      <span className="block text-hero-cream/60">{texto.slice(i + SEPARADOR_DETALHE.length)}</span>
    </>
  );
}

/** Botão "Ver currículo" e o popup com o currículo completo do professor. */
export default function CurriculoPopup({
  professor: p,
  rotulo = "Ver currículo completo →",
  classeBotao = "mt-auto inline-flex items-center gap-2 self-start pt-5 text-sm font-extrabold text-hero-cream underline decoration-poster-orange decoration-2 underline-offset-4 hover:text-poster-orange",
}: {
  professor: Professor;
  rotulo?: string;
  /** O painel usa outro estilo de botão (fundo claro). */
  classeBotao?: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloId = `curriculo-${p.id}-titulo`;
  const secoes = SECOES_CURRICULO.filter((s) => (p[s.chave]?.length ?? 0) > 0);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className={classeBotao}
        aria-haspopup="dialog"
      >
        {rotulo}
      </button>

      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        className="curriculo-dialog"
        onClick={(e) => {
          // Clique no fundo escuro (fora do cartão) fecha o popup.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="curriculo-cartao">
          <header className="curriculo-topo">
            <img src={p.foto} alt="" width={160} height={160} loading="lazy" className="curriculo-foto" />
            <div className="min-w-0">
              <h2
                id={tituloId}
                className="font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-[0.95] font-black text-hero-cream uppercase italic"
              >
                {p.nome}
              </h2>
              {p.titulo && (
                <p className="mt-1.5 text-sm font-extrabold tracking-[0.04em] text-poster-orange uppercase">
                  {p.titulo}
                </p>
              )}
            </div>
            <form method="dialog" className="curriculo-fechar-x">
              <button aria-label="Fechar currículo">×</button>
            </form>
          </header>

          <div className="curriculo-conteudo">
            {p.bio && <p className="text-[0.95rem] leading-relaxed text-hero-cream/85">{p.bio}</p>}

            {secoes.map((s) => (
              <section key={s.chave} className="curriculo-secao">
                <h3>{s.titulo}</h3>
                <ul>
                  {p[s.chave]!.map((item, i) => (
                    <li key={`${i}-${item}`}>
                      <Item texto={item} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
