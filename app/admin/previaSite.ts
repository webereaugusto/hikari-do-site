/**
 * Liga o modo de edição na prévia do site (iframe do mesmo endereço do painel).
 * Passar o mouse destaca, clicar seleciona e o duplo clique edita o texto ali mesmo.
 */

export type Selecao = { texto: string; secao: string; elemento: HTMLElement };

export type Edicao = { antigo: string; novo: string; elemento: HTMLElement };

const ESTILO = `
[data-ed-hover] { outline: 2px dashed #ea580c !important; outline-offset: 3px; cursor: pointer !important; }
[data-ed-sel] { outline: 2px solid #ea580c !important; outline-offset: 3px; }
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

/** Nome legível da seção onde está o elemento, para dar contexto ao chat. */
function nomeDaSecao(el: HTMLElement) {
  const secao = el.closest("section, header, footer, nav, dialog");
  if (!secao) return "página";
  const idTitulo = secao.getAttribute("aria-labelledby");
  const titulo = idTitulo ? secao.ownerDocument.getElementById(idTitulo) : secao.querySelector("h1, h2");
  const nome = limpo(titulo?.textContent).slice(0, 60);
  if (secao.tagName === "HEADER") return "cabeçalho";
  if (secao.tagName === "FOOTER") return "rodapé";
  return nome ? `seção "${nome}"` : secao.id ? `seção #${secao.id}` : "página";
}

export function ligarEdicao(
  doc: Document,
  opcoes: {
    ativo: () => boolean;
    aoSelecionar: (s: Selecao | null) => void;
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

  const aoClicar = (e: MouseEvent) => {
    if (!opcoes.ativo()) return;
    if (editando && editando.el.contains(e.target as Node)) return;
    e.preventDefault();
    e.stopPropagation();
    if (editando) encerrar(true);
    doc.querySelectorAll("[data-ed-sel]").forEach((n) => n.removeAttribute("data-ed-sel"));
    const el = alvoComTexto(e.target);
    if (!el) return opcoes.aoSelecionar(null);
    el.setAttribute("data-ed-sel", "");
    opcoes.aoSelecionar({ texto: limpo(el.textContent).slice(0, 300), secao: nomeDaSecao(el), elemento: el });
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
    el.removeAttribute("data-ed-sel");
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

/** Textos entre aspas de um trecho de código, na ordem. */
function literais(codigo: string) {
  return [...codigo.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]);
}

/** Troca o texto na prévia. Devolve false se não achou onde. */
function trocarNaTela(doc: Document, antigo: string, novo: string) {
  const alvo = limpo(antigo);
  // Trechos muito curtos ("Seg", "true") achariam o lugar errado na tela.
  if (alvo.length < 4) return false;
  const candidatos = [...doc.body.querySelectorAll<HTMLElement>("*")].filter(
    (el) => !["SCRIPT", "STYLE"].includes(el.tagName) && limpo(el.textContent).includes(alvo),
  );
  // O mais interno que contém o texto inteiro.
  const el = candidatos.find((c) => ![...c.children].some((f) => limpo(f.textContent).includes(alvo)));
  if (!el) return false;
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeValue && limpo(n.nodeValue).includes(alvo)) {
      n.nodeValue = n.nodeValue.replace(/\s+/g, " ").replace(alvo, novo);
      el.setAttribute("data-ed-alterado", "");
      return true;
    }
  }
  el.textContent = limpo(el.textContent).replace(alvo, novo);
  el.setAttribute("data-ed-alterado", "");
  return true;
}

/**
 * Mostra na prévia uma proposta do chat (trecho de código antes/depois), sem publicar.
 * Funciona para trocas de texto; mudanças como ocultar seções só aparecem depois de publicar.
 */
export function mostrarProposta(doc: Document, trechoAtual: string, trechoNovo: string) {
  const a = literais(trechoAtual);
  const d = literais(trechoNovo);
  let mostrou = false;
  if (a.length > 0 && a.length === d.length) {
    a.forEach((t, i) => {
      if (t !== d[i] && trocarNaTela(doc, t, d[i])) mostrou = true;
    });
    if (mostrou) return true;
  }
  // Texto solto no JSX: compara início e fim iguais e troca só o miolo.
  let ini = 0;
  while (ini < trechoAtual.length && trechoAtual[ini] === trechoNovo[ini]) ini++;
  let fim = 0;
  while (
    fim < trechoAtual.length - ini &&
    fim < trechoNovo.length - ini &&
    trechoAtual[trechoAtual.length - 1 - fim] === trechoNovo[trechoNovo.length - 1 - fim]
  )
    fim++;
  // Amplia até limites de palavra para achar o texto na tela.
  while (ini > 0 && /[^\s"<>{}]/.test(trechoAtual[ini - 1])) ini--;
  while (fim > 0 && /[^\s"<>{}]/.test(trechoAtual[trechoAtual.length - fim])) fim--;
  const velho = trechoAtual.slice(ini, trechoAtual.length - fim);
  const novo = trechoNovo.slice(ini, trechoNovo.length - fim);
  if (/[<>{}]/.test(velho + novo)) return false;
  return trocarNaTela(doc, velho, novo);
}
