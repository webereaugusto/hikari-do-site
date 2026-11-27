"use client";

import { useState } from "react";
import { linkWhatsApp, linkWhatsAppModalidade, site } from "@/content/site";
import Reveal from "./Reveal";
import { WhatsAppIcon } from "./icons";

export default function ModalidadesInterativas() {
  const [ativo, setAtivo] = useState(0);

  return (
    <section
      id="modalidades"
      className="section-charcoal relative overflow-hidden py-20 md:py-28"
      aria-labelledby="modalidades-titulo"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <Reveal>
          <p className="font-display text-base font-black tracking-[0.08em] text-poster-orange uppercase italic">
            Modalidades
          </p>
          <h2
            id="modalidades-titulo"
            className="font-display mt-1 text-[clamp(2.6rem,6.5vw,4.75rem)] leading-[0.9] font-black tracking-tight text-poster-cream uppercase italic"
          >
            Escolha sua <span className="text-poster-orange">modalidade.</span>
          </h2>
          <p className="mt-4 text-base text-poster-cream/85 md:text-lg">
            Treine de {site.dias.toLowerCase()} e peça a grade pelo WhatsApp.
          </p>
        </Reveal>

        <div className="mt-10 flex flex-col gap-3 lg:h-[32rem] lg:flex-row lg:gap-3.5">
          {site.modalidades.map((m, i) => {
            const aberto = ativo === i;
            const idDetalhes = `modalidade-${i}`;
            return (
              <article key={m.nome} className={`poster-panel ${aberto ? "is-active" : ""}`}>
                <div className="poster-panel-inner">
                  {m.imagem && (
                    <img
                      src={m.imagem}
                      alt={`Aula de ${m.nome} no Hikari Do`}
                      width={800}
                      height={1066}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <div className="poster-panel-shade" aria-hidden />

                  <button
                    type="button"
                    aria-expanded={aberto}
                    aria-controls={idDetalhes}
                    aria-label={`Ver detalhes de ${m.nome}`}
                    onClick={() => setAtivo(i)}
                    className="poster-panel-toggle"
                  >
                    {!aberto && (
                      <span aria-hidden className="flex w-full items-end justify-between gap-3">
                        <span className="font-display text-[2.1rem] leading-none font-black tracking-tight text-poster-cream uppercase italic">
                          {m.nome}
                        </span>
                        <span aria-hidden className="text-3xl leading-none font-light text-poster-cream">
                          +
                        </span>
                      </span>
                    )}
                  </button>

                  {aberto && (
                    <div id={idDetalhes} className="poster-panel-details">
                      <h3 className="font-display text-[clamp(2.6rem,4.4vw,3.4rem)] leading-none font-black tracking-tight text-poster-cream uppercase italic">
                        {m.nome}
                      </h3>
                      {m.foco && <p className="mt-2 text-sm font-semibold text-poster-cream">{m.foco}</p>}
                      <p className="mt-2 text-sm leading-relaxed text-poster-cream/75">{m.descricao}</p>
                      {m.tags && (
                        <p className="mt-3 text-[0.7rem] font-extrabold tracking-[0.12em] text-poster-cream uppercase">
                          {m.tags.join("  /  ")}
                        </p>
                      )}
                      <a
                        href={linkWhatsAppModalidade(m.nome)}
                        target="_blank"
                        rel="noopener"
                        className="btn btn-primary mt-5 !min-h-11 !rounded-md !bg-poster-orange !px-7 !text-sm hover:!bg-brand-dark"
                      >
                        Quero experimentar
                      </a>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <Reveal className="mt-8" delay={120}>
          <a
            href={linkWhatsApp("geral")}
            target="_blank"
            rel="noopener"
            className="btn btn-primary !rounded-md !bg-poster-orange hover:!bg-brand-dark"
          >
            <WhatsAppIcon />
            Pedir a grade de horários
          </a>
        </Reveal>
      </div>
    </section>
  );
}
