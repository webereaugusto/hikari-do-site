"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { MensagemEditor, Proposta } from "@/lib/editorSite";
import { confirmarPropostas, desfazer, editarTextoDireto, falarComEditor, statusRepositorio } from "./actions";
import { ligarEdicao, mostrarProposta } from "./previaSite";
import { type Aviso, Mensagem, botao, botaoSecundario, campo } from "./ui";

type ItemChat = MensagemEditor & {
  propostas?: Proposta[];
  status?: "pendente" | "aplicada" | "descartada";
  /** Edições feitas com duplo clique na prévia (não passam pela IA). */
  direta?: boolean;
  /** Texto selecionado na prévia quando a mensagem foi enviada. */
  selecao?: string;
  /** Se a proposta do chat apareceu na prévia. */
  previa?: boolean;
};

type Selecionado = { texto: string; secao: string };

const MAX_PRINTS = 2;

async function reduzirImagem(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1280;
  const escala = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * escala));
  const h = Math.max(1, Math.round(bitmap.height * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Não foi possível preparar o print.");
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** Mensagem enviada à IA: o pedido mais o trecho clicado na prévia, se houver. */
function conteudoParaIA(item: ItemChat) {
  return item.selecao ? `${item.content}\n\n[Elemento selecionado no site: ${item.selecao}]` : item.content;
}

export default function EditorSite({ github }: { github: { repo: string; branch: string } | null }) {
  const [itens, setItens] = useState<ItemChat[]>([]);
  const [texto, setTexto] = useState("");
  const [imagens, setImagens] = useState<string[]>([]);
  const [arrastando, setArrastando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ultimo, setUltimo] = useState<{ mensagem: string; data: string; url: string } | null>(null);
  const [selecionado, setSelecionado] = useState<Selecionado | null>(null);
  const [modoEdicao, setModoEdicao] = useState(true);
  const [celular, setCelular] = useState(false);
  const [pensando, iniciarConversa] = useTransition();
  const [gravando, iniciarGravacao] = useTransition();
  const fim = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const quadro = useRef<HTMLIFrameElement>(null);
  const modoRef = useRef(modoEdicao);
  const desligar = useRef<(() => void) | null>(null);

  modoRef.current = modoEdicao;

  function atualizarStatus() {
    if (github) statusRepositorio().then((r) => r.ok && setUltimo(r.dados ?? null));
  }

  useEffect(() => {
    atualizarStatus();
    // A prévia pode terminar de carregar antes do React ligar o onLoad.
    const doc = quadro.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.location.href !== "about:blank") aoCarregarPrevia();
    return () => desligar.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [itens, pensando]);

  /** Liga clique e duplo clique toda vez que a prévia carrega. */
  function aoCarregarPrevia() {
    const doc = quadro.current?.contentDocument;
    if (!doc) return;
    desligar.current?.();
    desligar.current = ligarEdicao(doc, {
      ativo: () => modoRef.current,
      aoSelecionar: (s) => setSelecionado(s ? { texto: s.texto, secao: s.secao } : null),
      aoEditar: ({ antigo, novo }) => editarDireto(antigo, novo),
      aviso: (t) => setAviso({ tipo: "erro", texto: t }),
    });
  }

  function recarregarPrevia() {
    setSelecionado(null);
    quadro.current?.contentWindow?.location.reload();
  }

  function editarDireto(antigo: string, novo: string) {
    iniciarGravacao(async () => {
      const r = await editarTextoDireto(antigo, novo);
      if (!r.ok) {
        setAviso({ tipo: "erro", texto: r.erro });
        return;
      }
      setAviso(null);
      const proposta = r.dados!;
      // Edições diretas seguidas se juntam num só cartão, publicado de uma vez.
      setItens((atual) => {
        const ult = atual[atual.length - 1];
        if (ult?.direta && ult.status === "pendente") {
          return [...atual.slice(0, -1), { ...ult, propostas: [...(ult.propostas ?? []), proposta] }];
        }
        return [
          ...atual,
          { role: "assistant", content: "Edição feita na prévia.", direta: true, propostas: [proposta], status: "pendente" },
        ];
      });
    });
  }

  async function anexarArquivos(lista: FileList | File[]) {
    const arquivos = [...lista].filter((f) => f.type.startsWith("image/"));
    if (arquivos.length === 0) return;
    const vagas = MAX_PRINTS - imagens.length;
    if (vagas <= 0) {
      setAviso({ tipo: "erro", texto: `No máximo ${MAX_PRINTS} prints por mensagem.` });
      return;
    }
    try {
      const novas = await Promise.all(arquivos.slice(0, vagas).map(reduzirImagem));
      setImagens((atual) => [...atual, ...novas].slice(0, MAX_PRINTS));
      setAviso(null);
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível ler o print." });
    }
  }

  function enviar() {
    const pedido = texto.trim() || (imagens.length ? "Altere o que aparece neste print, conforme a imagem." : "");
    if ((!pedido && imagens.length === 0) || pensando) return;
    const prints = [...imagens];
    const selecao = selecionado ? `${selecionado.secao}; texto atual: "${selecionado.texto}"` : undefined;
    const historico: ItemChat[] = [
      // Propostas do chat ainda pendentes ficam velhas com o novo pedido; edições diretas continuam valendo.
      ...itens.map((i) => (i.status === "pendente" && !i.direta ? { ...i, status: "descartada" as const } : i)),
      { role: "user", content: pedido, imagens: prints.length ? prints : undefined, selecao },
    ];
    setItens(historico);
    setTexto("");
    setImagens([]);
    setAviso(null);
    iniciarConversa(async () => {
      const r = await falarComEditor(
        historico
          .filter((i) => !i.direta)
          .map((i) => ({ role: i.role, content: conteudoParaIA(i), imagens: i.imagens })),
      );
      if (!r.ok) {
        setItens((atual) => [...atual, { role: "assistant", content: `Erro: ${r.erro}` }]);
        return;
      }
      const { texto: resposta, propostas } = r.dados!;
      const doc = quadro.current?.contentDocument;
      const previa = Boolean(doc) && propostas.map((p) => mostrarProposta(doc!, p.trechoAtual, p.trechoNovo)).some(Boolean);
      setItens((atual) => [
        ...atual,
        {
          role: "assistant",
          content: resposta || (propostas.length ? "Confira a alteração abaixo." : "Não consegui entender o pedido."),
          propostas,
          status: propostas.length ? "pendente" : undefined,
          previa: propostas.length ? previa : undefined,
        },
      ]);
    });
  }

  function confirmar(indice: number) {
    const item = itens[indice];
    if (!item.propostas) return;
    iniciarGravacao(async () => {
      const r = await confirmarPropostas(item.propostas!);
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      setItens((atual) => atual.map((i, n) => (n === indice ? { ...i, status: "aplicada" } : i)));
      setAviso({ tipo: "ok", texto: r.msg ?? "Enviado.", link: r.dados });
      atualizarStatus();
    });
  }

  function descartar(indice: number) {
    setItens((atual) => atual.map((i, n) => (n === indice ? { ...i, status: "descartada" } : i)));
    // A prévia pode estar mostrando a mudança descartada: volta ao site como está.
    recarregarPrevia();
  }

  function desfazerUltima() {
    if (!confirm("Desfazer a última alteração feita pelo painel?")) return;
    iniciarGravacao(async () => {
      const r = await desfazer();
      setAviso(r.ok ? { tipo: "ok", texto: r.msg ?? "Desfeito.", link: r.dados } : { tipo: "erro", texto: r.erro });
      atualizarStatus();
    });
  }

  return (
    <div className="grid gap-4 lg:h-[calc(100vh-8.5rem)] lg:grid-cols-[minmax(22rem,26rem)_1fr]">
      {/* Coluna do chat */}
      <div className="flex min-h-0 flex-col gap-3">
        {github ? (
          <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold">
                <code>{github.repo}</code> · <code>{github.branch}</code>
              </p>
              {ultimo && (
                <p className="mt-0.5 truncate text-stone-600">
                  Último:{" "}
                  <a href={ultimo.url} target="_blank" rel="noreferrer" className="underline">
                    {ultimo.mensagem.split("\n")[0]}
                  </a>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={desfazerUltima}
              disabled={gravando || !ultimo?.mensagem.startsWith("admin:")}
              className={`${botaoSecundario} px-3 py-1.5 text-xs`}
            >
              Desfazer última
            </button>
          </section>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Modo local, sem GitHub: ao confirmar, a alteração é gravada direto nos arquivos do projeto.
          </p>
        )}

        <Mensagem aviso={aviso} />

        <section
          className={`flex min-h-[24rem] flex-1 flex-col rounded-xl border bg-white lg:min-h-0 ${
            arrastando ? "border-orange-500 ring-2 ring-orange-200" : "border-stone-200"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            void anexarArquivos(e.dataTransfer.files);
          }}
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {itens.length === 0 && (
              <div className="text-sm leading-relaxed text-stone-600">
                <p className="font-semibold text-stone-800">Como editar:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    <strong>Duplo clique</strong> num texto do site ao lado para reescrever ali mesmo. Enter salva, Esc
                    cancela.
                  </li>
                  <li>
                    <strong>Clique</strong> num trecho para selecionar e peça aqui: &quot;deixa mais curto&quot;,
                    &quot;mais convidativo&quot;...
                  </li>
                  <li>Ou peça direto: &quot;Troque o WhatsApp para (19) 99999-1234&quot;, &quot;Oculte os depoimentos&quot;.</li>
                </ul>
                <p className="mt-3">Nada é publicado sem você clicar em Confirmar.</p>
              </div>
            )}
            {itens.map((item, i) => (
              <div key={i} className={item.role === "user" ? "flex flex-col items-end" : ""}>
                <div
                  className={`max-w-[90%] rounded-lg px-3.5 py-2 text-sm whitespace-pre-wrap ${
                    item.role === "user" ? "bg-orange-600 text-white" : "bg-stone-100 text-stone-900"
                  }`}
                >
                  {item.selecao && (
                    <p className="mb-1.5 rounded bg-white/15 px-2 py-1 text-xs text-white/90">↳ {item.selecao}</p>
                  )}
                  {item.imagens && item.imagens.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-2">
                      {item.imagens.map((src, n) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={n}
                          src={src}
                          alt={`Print ${n + 1}`}
                          className="max-h-28 rounded border border-white/30 object-contain"
                        />
                      ))}
                    </div>
                  )}
                  {item.content}
                </div>
                {item.propostas && item.propostas.length > 0 && (
                  <CartaoProposta
                    item={item}
                    ocupado={gravando}
                    onConfirmar={() => confirmar(i)}
                    onDescartar={() => descartar(i)}
                  />
                )}
              </div>
            ))}
            {pensando && <p className="text-sm text-stone-500">Lendo o site e preparando a alteração...</p>}
            <div ref={fim} />
          </div>

          <div className="border-t border-stone-200 p-3">
            {selecionado && (
              <div className="mb-2 flex items-start gap-2 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs text-orange-900">
                <p className="min-w-0 flex-1">
                  <span className="font-bold">Selecionado</span> · {selecionado.secao}
                  <span className="mt-0.5 block truncate text-orange-800/80">&quot;{selecionado.texto}&quot;</span>
                </p>
                <button
                  type="button"
                  aria-label="Tirar seleção"
                  onClick={() => {
                    setSelecionado(null);
                    quadro.current?.contentDocument
                      ?.querySelectorAll("[data-ed-sel]")
                      .forEach((n) => n.removeAttribute("data-ed-sel"));
                  }}
                  className="shrink-0 text-base leading-none font-bold"
                >
                  ×
                </button>
              </div>
            )}
            {imagens.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {imagens.map((src, n) => (
                  <div key={n} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Anexo ${n + 1}`} className="h-16 w-auto rounded border border-stone-200 object-cover" />
                    <button
                      type="button"
                      aria-label="Remover print"
                      onClick={() => setImagens((atual) => atual.filter((_, i) => i !== n))}
                      className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-stone-800 text-xs font-bold text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                ref={arquivoRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) void anexarArquivos(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                title="Anexar print"
                aria-label="Anexar print"
                onClick={() => arquivoRef.current?.click()}
                disabled={imagens.length >= MAX_PRINTS}
                className={`${botaoSecundario} shrink-0 px-3`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M21.44 11.05l-8.49 8.49a5.5 5.5 0 01-7.78-7.78l9.19-9.19a3.5 3.5 0 014.95 4.95l-9.2 9.19a1.5 1.5 0 01-2.12-2.12l8.49-8.49" />
                </svg>
              </button>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onPaste={(e) => {
                  const arquivos = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
                  if (arquivos.length === 0) return;
                  e.preventDefault();
                  void anexarArquivos(arquivos);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    enviar();
                  }
                }}
                rows={2}
                placeholder={selecionado ? "O que mudar no trecho selecionado?" : "O que mudar? Clique num texto do site ou cole um print."}
                className={`${campo} mt-0 resize-none`}
              />
              <button
                type="button"
                onClick={enviar}
                disabled={pensando || (!texto.trim() && imagens.length === 0)}
                className={`${botao} shrink-0`}
              >
                Enviar
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Coluna da prévia */}
      <section className="flex min-h-[32rem] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white lg:min-h-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-3 py-2 text-xs">
          <div className="inline-flex rounded-md border border-stone-300 p-0.5" role="group" aria-label="Modo da prévia">
            {(
              [
                [true, "Editar"],
                [false, "Navegar"],
              ] as const
            ).map(([valor, rotulo]) => (
              <button
                key={rotulo}
                type="button"
                aria-pressed={modoEdicao === valor}
                onClick={() => setModoEdicao(valor)}
                className={`rounded px-2.5 py-1 font-bold ${modoEdicao === valor ? "bg-orange-600 text-white" : "text-stone-700"}`}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-md border border-stone-300 p-0.5" role="group" aria-label="Tamanho da tela">
            {(
              [
                [false, "Computador"],
                [true, "Celular"],
              ] as const
            ).map(([valor, rotulo]) => (
              <button
                key={rotulo}
                type="button"
                aria-pressed={celular === valor}
                onClick={() => setCelular(valor)}
                className={`rounded px-2.5 py-1 font-bold ${celular === valor ? "bg-stone-800 text-white" : "text-stone-700"}`}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <span className="text-stone-500">
            {modoEdicao ? "Clique seleciona · duplo clique edita" : "Links e botões funcionam normalmente"}
          </span>
          <button type="button" onClick={recarregarPrevia} className="ml-auto font-semibold text-stone-600 hover:text-stone-900">
            ↻ Recarregar
          </button>
        </div>
        <div className="flex flex-1 justify-center bg-stone-200">
          <iframe
            ref={quadro}
            src="/"
            title="Prévia do site"
            onLoad={aoCarregarPrevia}
            className={`h-full min-h-[32rem] border-0 bg-white ${celular ? "w-[390px] shadow-xl" : "w-full"}`}
          />
        </div>
      </section>
    </div>
  );
}

function CartaoProposta({
  item,
  ocupado,
  onConfirmar,
  onDescartar,
}: {
  item: ItemChat;
  ocupado: boolean;
  onConfirmar: () => void;
  onDescartar: () => void;
}) {
  return (
    <div className="mt-2 max-w-full rounded-lg border border-stone-200 bg-white p-3">
      {item.status === "pendente" && item.previa !== undefined && (
        <p className={`mb-2 text-xs font-semibold ${item.previa ? "text-green-700" : "text-stone-500"}`}>
          {item.previa
            ? "A mudança aparece marcada em verde na prévia ao lado."
            : "Essa mudança não aparece na prévia; confira o trecho abaixo."}
        </p>
      )}
      <ul className="space-y-3">
        {item.propostas!.map((p, n) => (
          <li key={n} className="text-sm">
            <p className="font-bold">{p.resumo}</p>
            <p className="text-xs text-stone-500">{p.arquivo}</p>
            <pre className="mt-1.5 overflow-x-auto rounded bg-red-50 p-2 text-xs whitespace-pre-wrap text-red-900">
              - {p.trechoAtual}
            </pre>
            <pre className="mt-1 overflow-x-auto rounded bg-green-50 p-2 text-xs whitespace-pre-wrap text-green-900">
              + {p.trechoNovo}
            </pre>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2">
        {item.status === "pendente" && (
          <>
            <button type="button" onClick={onConfirmar} disabled={ocupado} className={botao}>
              {ocupado ? "Publicando..." : item.propostas!.length > 1 ? `Publicar as ${item.propostas!.length}` : "Confirmar e publicar"}
            </button>
            <button type="button" onClick={onDescartar} disabled={ocupado} className={botaoSecundario}>
              Descartar
            </button>
          </>
        )}
        {item.status === "aplicada" && <span className="text-sm font-semibold text-green-700">Publicada</span>}
        {item.status === "descartada" && <span className="text-sm text-stone-500">Descartada</span>}
      </div>
    </div>
  );
}
