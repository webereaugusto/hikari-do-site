"use client";

import { useMemo, useState } from "react";
import { linkWhatsAppQuiz, recomendarModalidade, site } from "@/content/site";
import Reveal from "./Reveal";
import { WhatsAppIcon } from "./icons";

const perfis = [
  { id: "crianca", label: "Criança" },
  { id: "adulto", label: "Adulto" },
  { id: "mulher", label: "Mulher ou menina" },
] as const;

const objetivos = [
  { id: "defesa", label: "Defesa pessoal" },
  { id: "condicionamento", label: "Condicionamento e queima calórica" },
  { id: "disciplina", label: "Disciplina e foco" },
  { id: "tecnica", label: "Técnica e superação" },
  { id: "danca", label: "Dança e expressão" },
] as const;

function Etapa({
  id,
  titulo,
  colunas,
  children,
}: {
  id: string;
  titulo: string;
  colunas: string;
  children: React.ReactNode;
}) {
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="flex items-center gap-4">
        <span className="h-0.5 w-9 bg-poster-orange" aria-hidden />
        <span className="font-display text-xl font-black tracking-wide text-charcoal uppercase italic">{titulo}</span>
      </p>
      <div className={`mt-4 grid gap-3 sm:flex sm:flex-wrap ${colunas}`}>{children}</div>
    </div>
  );
}

export default function QuizModalidade() {
  const [perfil, setPerfil] = useState<(typeof perfis)[number]["id"] | null>(null);
  const [objetivo, setObjetivo] = useState<(typeof objetivos)[number]["id"] | null>(null);

  const recomendada = useMemo(() => {
    if (!perfil || !objetivo) return null;
    const nome = recomendarModalidade(perfil, objetivo);
    return [...site.modalidades, ...site.atividadesColetivas].find((m) => m.nome === nome) ?? null;
  }, [perfil, objetivo]);

  const perfilLabel = perfis.find((p) => p.id === perfil)?.label ?? "";
  const objetivoLabel = objetivos.find((o) => o.id === objetivo)?.label ?? "";

  function reset() {
    setPerfil(null);
    setObjetivo(null);
  }

  return (
    <section className="section-quiz relative overflow-hidden" aria-labelledby="quiz-titulo">
      <div className="relative mx-auto grid w-full max-w-6xl px-5 sm:px-8 lg:grid-cols-[3fr_2fr]">
        <Reveal className="py-16 md:py-24 lg:pr-16">
          <p className="font-display text-lg font-black tracking-wide text-poster-orange uppercase italic">Quiz rápido</p>
          <h2
            id="quiz-titulo"
            className="font-display mt-1 text-[clamp(2.5rem,6vw,4.4rem)] leading-[0.9] font-black tracking-tight uppercase italic"
          >
            <span className="text-charcoal">Qual aula </span>
            <span className="text-poster-orange">combina com você?</span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-stone-800 md:text-lg">
            Responda a duas perguntas e descubra a modalidade que combina com você.
          </p>

          <div className="mt-9 space-y-8">
            <Etapa id="quiz-perfil" titulo="1. Para quem é?" colunas="grid-cols-3">
              {perfis.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={perfil === p.id}
                  onClick={() => setPerfil(p.id)}
                  className="quiz-option"
                >
                  {p.label}
                </button>
              ))}
            </Etapa>

            <Etapa id="quiz-foco" titulo="2. Qual o foco?" colunas="grid-cols-2">
              {objetivos.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={objetivo === o.id}
                  disabled={!perfil}
                  onClick={() => setObjetivo(o.id)}
                  className={`quiz-option${o.id === "danca" ? " col-span-full" : ""}`}
                >
                  {o.label}
                </button>
              ))}
              {!perfil && <p className="col-span-full w-full text-sm text-stone-700">Escolha para quem é para liberar esta etapa.</p>}
            </Etapa>
          </div>
        </Reveal>

        <span className="mx-auto block h-1 w-16 bg-poster-orange lg:hidden" aria-hidden />

        <div className="quiz-result -mx-5 mt-10 flex items-center px-5 py-14 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-0 lg:py-24 lg:pr-0 lg:pl-14">
          <div aria-live="polite" className="relative w-full">
            {recomendada ? (
              <div key={`${perfil}-${objetivo}`} className="quiz-reveal">
                <p className="text-xs font-extrabold tracking-[0.22em] text-poster-cream/85 uppercase">
                  Sua recomendação
                </p>
                <p className="font-display mt-2 text-[clamp(3rem,6vw,4.6rem)] leading-none font-black tracking-tight text-poster-cream uppercase italic">
                  {recomendada.nome}
                </p>
                <p className="mt-3 text-base font-semibold text-poster-cream">{recomendada.foco ?? recomendada.descricao}</p>
                <p className="mt-2 text-sm text-poster-cream/70">
                  Para {perfilLabel.toLowerCase()}, com foco em {objetivoLabel.toLowerCase()}.
                </p>
                <a
                  href={linkWhatsAppQuiz(perfilLabel, objetivoLabel, recomendada.nome)}
                  target="_blank"
                  rel="noopener"
                  className="btn btn-primary mt-7 !rounded-md !bg-poster-orange hover:!bg-brand-dark"
                >
                  <WhatsAppIcon />
                  Quero experimentar {recomendada.nome}
                </a>
                <p className="mt-3 text-xs leading-relaxed text-poster-cream/65">
                  Ao tocar no botão, o WhatsApp abre com uma mensagem pronta com o perfil, o foco e a modalidade.
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-5 text-sm font-bold text-poster-cream underline decoration-poster-orange decoration-2 underline-offset-4 hover:text-white"
                >
                  Refazer quiz
                </button>
              </div>
            ) : (
              <>
                <span className="quiz-question font-display block text-[8rem] leading-[0.8] font-black italic" aria-hidden>
                  ?
                </span>
                <p className="mt-8 text-xs font-extrabold tracking-[0.22em] text-poster-cream/85 uppercase">
                  Sua recomendação
                </p>
                <p className="font-display mt-2 text-[clamp(2.2rem,4vw,3rem)] leading-none font-black tracking-tight text-poster-cream uppercase italic">
                  Responda aos 2 passos
                </p>
                <p className="mt-3 text-base text-poster-cream/80">A modalidade indicada vai aparecer aqui.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
