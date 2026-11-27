"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Cabeçalho transparente no topo; fica branco ao rolar. */
export default function HeaderScroll({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`site-header sticky top-0 z-30 transition-[background-color,border-color,backdrop-filter,box-shadow] duration-300 ${
        scrolled ? "is-scrolled" : "is-top"
      }`}
    >
      {children}
    </header>
  );
}
