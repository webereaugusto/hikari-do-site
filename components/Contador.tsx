"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** Número alvo (ex.: 1857, 30, 200, 4.9). */
  valor: number;
  /** Texto antes do número (ex.: "+"). */
  prefixo?: string;
  /** Texto depois do número (ex.: " mil m²", " alunos"). */
  sufixo?: string;
  /** Casas decimais (ex.: 1 para 4,9). */
  decimais?: number;
  className?: string;
  /** Duração da contagem em ms. */
  duracao?: number;
};

/** Conta de zero até o valor quando aparece na tela. */
export default function Contador({
  valor,
  prefixo = "",
  sufixo = "",
  decimais = 0,
  className = "",
  duracao = 1400,
}: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [atual, setAtual] = useState(0);
  const [ativo, setAtivo] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAtual(valor);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAtivo(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [valor]);

  useEffect(() => {
    if (!ativo) return;
    let inicio: number | null = null;
    let frame = 0;

    const tick = (t: number) => {
      if (inicio === null) inicio = t;
      const p = Math.min(1, (t - inicio) / duracao);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      setAtual(valor * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
      else setAtual(valor);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ativo, valor, duracao]);

  const formatado =
    decimais > 0
      ? atual.toFixed(decimais).replace(".", ",")
      : Math.round(atual).toLocaleString("pt-BR");

  return (
    <span ref={ref} className={className}>
      {prefixo}
      {formatado}
      {sufixo}
    </span>
  );
}
