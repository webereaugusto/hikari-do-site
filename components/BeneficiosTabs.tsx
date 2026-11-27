"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { site } from "@/content/site";
import Reveal from "./Reveal";

export default function BeneficiosTabs() {
  const [ativo, setAtivo] = useState(0);
  const abas = useRef<(HTMLButtonElement | null)[]>([]);
  const atual = site.beneficios[ativo];
  const total = site.beneficios.length;

  function selecionar(i: number) {
    setAtivo(i);
    abas.current[i]?.focus();
  }

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    const destino =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (ativo + 1) % total
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (ativo - 1 + total) % total
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? total - 1
              : null;
    if (destino === null) return;
    e.preventDefault();
    selecionar(destino);
  }

  return (
    <section
      id="beneficios"
      className="section-paper py-16 md:py-24"
      aria-labelledby="beneficios-titulo"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <Reveal>
          <p className="font-display text-sm font-extrabold tracking-[0.14em] text-poster-orange uppercase italic">
            Benefícios
          </p>
          <h2
            id="beneficios-titulo"
            className="font-display mt-2 text-[clamp(2.3rem,5.6vw,4.6rem)] leading-[0.9] font-black tracking-[-0.01em] text-charcoal uppercase italic"
          >
            O que as artes marciais fazem por você e pelos seus{" "}
            <span className="text-poster-orange">filhos.</span>
          </h2>
          <p className="mt-4 text-lg font-semibold text-charcoal/85">
            Escolha o perfil e veja o que muda fora do tatame.
          </p>

          <div
            role="tablist"
            aria-label="Perfil"
            onKeyDown={aoTeclar}
            className="mt-7 grid grid-cols-3 sm:inline-grid sm:grid-cols-[repeat(3,auto)]"
          >
            {site.beneficios.map((b, i) => (
              <button
                key={b.id}
                ref={(el) => {
                  abas.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`aba-${b.id}`}
                aria-selected={ativo === i}
                aria-controls="beneficios-painel"
                tabIndex={ativo === i ? 0 : -1}
                onClick={() => setAtivo(i)}
                className="beneficio-tab"
              >
                {b.publico}
              </button>
            ))}
          </div>
        </Reveal>

        <div
          role="tabpanel"
          id="beneficios-painel"
          aria-labelledby={`aba-${atual.id}`}
          className="mt-10 grid gap-10 lg:mt-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-12"
        >
          <figure key={`${atual.id}-foto`} className="beneficio-foto relative">
            <span className="beneficio-foto-detalhe" aria-hidden />
            <img
              src={atual.imagem}
              alt={`Aula de artes marciais: ${atual.publico.toLowerCase()}`}
              width={1000}
              height={750}
              loading="lazy"
              className="relative block aspect-[4/3] w-full object-cover"
            />
            <figcaption className="relative bg-charcoal px-4 py-2.5 text-xs font-extrabold tracking-[0.08em] text-hero-cream uppercase sm:text-sm">
              {atual.badge}
            </figcaption>
          </figure>

          <div key={`${atual.id}-texto`} className="beneficio-texto">
            <p className="font-display text-base font-extrabold tracking-[0.06em] text-poster-orange uppercase italic">
              {atual.publico}
            </p>
            <h3 className="font-display mt-1 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[0.95] font-extrabold text-balance text-charcoal italic">
              {atual.destaque}
            </h3>
            <ul className="mt-7 grid gap-x-8 sm:grid-cols-2">
              {atual.itens.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 border-charcoal/25 py-4 text-base leading-snug font-semibold text-charcoal not-last:border-b sm:nth-[-n+2]:border-b sm:nth-[n+3]:border-b-0"
                >
                  <span className="beneficio-traco" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
