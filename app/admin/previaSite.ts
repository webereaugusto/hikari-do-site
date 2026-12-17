/**
 * Liga o modo de edição na prévia do site (iframe do mesmo endereço do painel).
 * Passar o mouse destaca e o duplo clique edita o texto ali mesmo.
 */

export type Edicao = { antigo: string; novo: string; elemento: HTMLElement };

const ESTILO = `
[data-ed-hover] { outline: 2px dashed #ea580c !important; outline-offset: 3px; cursor: pointer !important; }
[data-ed-editando] { outline: 2px solid #16a34a !important; outline-offset: 3px; background: rgba(22,163,74,.1) !important; cursor: text !important; }
[data-ed-alterado] { box-shadow: 0 0 0 3px rgba(22,163,74,.55) !important; }
`;

/** Tags que podem ficar dentro de um texto editável (formatação, não estrutura). */
const INLINE = new Set(["SPAN", "STRONG", "EM", "B", "I", "BR", "SMALL", "CODE"]);
const SEM_TEXTO = new Set(["IMG", "SVG", "PATH", "IFRAME", "VIDEO", "INPUT", "TEXTAREA", "SELECT", "SECTION", "MAIN", "BODY", "HTML", "UL", "OL"]);

const limpo = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

/** Sobe do alvo até um elemento com texto próprio (ignora ícones e caixas vazias). */
function alvoComTexto(no: EventTarget | null): HTMLElement | null {
  // nodeType em vez de instanceof: o elemento vem da janela do iframe, que tem as próprias classes.
  let el = no && (no as Node).nodeType === 1 ? (no as HTMLElement) : null;
  while (el && (SEM_TEXTO.has(el.tagName.toUpperCase()) || !limpo(el.textContent))) {
    if (el.tagName === "SECTION" || el.tagName === "BODY") return null;
    el = el.parentElement;
  }
  return el;
}

/** Só textos "folha" (sem blocos dentro) podem ser editados direto. */
function ehEditavel(el: HTMLElement) {
  if (!limpo(el.textContent) || limpo(el.textContent).length > 600) return false;
  return [...el.querySelectorAll("*")].every((f) => INLINE.has(f.tagName.toUpperCase()) && !f.querySelector("img,svg"));
}

export function ligarEdicao(
  doc: Document,
  opcoes: {
    ativo: () => boolean;
    aoEditar: (e: Edicao) => void;
    aviso: (texto: string) => void;
  },
) {
  if (!doc.getElementById("editor-estilos")) {
    const estilo = doc.createElement("style");
    estilo.id = "editor-estilos";
    estilo.textContent = ESTILO;
    doc.head.appendChild(estilo);
  }

  let hover: HTMLElement | null = null;
  let editando: { el: HTMLElement; original: string } | null = null;

  const tirarHover = () => {
    hover?.removeAttribute("data-ed-hover");
    hover = null;
  };

  function encerrar(salvar: boolean) {
    if (!editando) return;
    const { el, original } = editando;
    editando = null;
    el.removeAttribute("contenteditable");
    el.removeAttribute("data-ed-editando");
    // textContent, não innerText: innerText aplica o text-transform do CSS (títulos viriam em MAIÚSCULAS).
    const novo = limpo(el.textContent);
    if (!salvar || !novo || novo === limpo(original)) {
      if (!salvar || !novo) el.textContent = original;
      return;
    }
    el.setAttribute("data-ed-alterado", "");
    opcoes.aoEditar({ antigo: original, novo, elemento: el });
  }

  const aoMover = (e: MouseEvent) => {
    if (!opcoes.ativo() || editando) return tirarHover();
    const el = alvoComTexto(e.target);
    if (el === hover) return;
    tirarHover();
    if (el) {
      hover = el;
      el.setAttribute("data-ed-hover", "");
    }
  };

  // No modo de edição, o clique não navega: links e botões do site ficam parados para o duplo clique funcionar.
  const aoClicar = (e: MouseEvent) => {
    if (!opcoes.ativo()) return;
    if (editando && editando.el.contains(e.target as Node)) return;
    e.preventDefault();
    e.stopPropagation();
    if (editando) encerrar(true);
  };

  const aoDuploClique = (e: MouseEvent) => {
    if (!opcoes.ativo()) return;
    e.preventDefault();
    e.stopPropagation();
    const el = alvoComTexto(e.target);
    if (!el) return;
    if (!ehEditavel(el)) {
      opcoes.aviso("Esse bloco tem outros elementos dentro. Dê duplo clique num texto mais específico ou peça pelo chat.");
      return;
    }
    tirarHover();
    editando = { el, original: el.textContent ?? "" };
    el.setAttribute("contenteditable", "plaintext-only");
    el.setAttribute("data-ed-editando", "");
    el.focus();
  };

  const aoTeclar = (e: KeyboardEvent) => {
    if (!editando) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      encerrar(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      encerrar(false);
    }
  };

  const aoSairDoFoco = (e: FocusEvent) => {
    if (editando && e.target === editando.el) encerrar(true);
  };

  // Fase de captura: o clique não chega aos links e botões do site enquanto o modo de edição está ligado.
  doc.addEventListener("mouseover", aoMover, true);
  doc.addEventListener("click", aoClicar, true);
  doc.addEventListener("dblclick", aoDuploClique, true);
  doc.addEventListener("keydown", aoTeclar, true);
  doc.addEventListener("focusout", aoSairDoFoco, true);

  return () => {
    tirarHover();
    doc.removeEventListener("mouseover", aoMover, true);
    doc.removeEventListener("click", aoClicar, true);
    doc.removeEventListener("dblclick", aoDuploClique, true);
    doc.removeEventListener("keydown", aoTeclar, true);
    doc.removeEventListener("focusout", aoSairDoFoco, true);
  };
}
