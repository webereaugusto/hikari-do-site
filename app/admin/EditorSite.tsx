"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { Proposta } from "@/lib/editorSite";
import { confirmarPropostas, editarTextoDireto, versoesEditor, voltarVersao } from "./actions";
import { ligarEdicao } from "./previaSite";
import { type Aviso, Mensagem, botaoSecundario } from "./ui";

/**
 * Editor visual: o site aparece no painel, o duplo clique edita o texto ali mesmo
 * e "Salvar e publicar" grava tudo de uma vez.
 */
type Versao = { id: string; data: string; descricao: string; qtd: number };

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EditorSite({ github }: { github: { repo: string; branch: string } | null }) {
  const [pendentes, setPendentes] = useState<Proposta[]>([]);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [versoes, setVersoes] = useState<Versao[] | null>(null);
  const [modoEdicao, setModoEdicao] = useState(true);
  const [celular, setCelular] = useState(false);
  const [gravando, iniciarGravacao] = useTransition();
  const quadro = useRef<HTMLIFrameElement>(null);
  const modoRef = useRef(modoEdicao);
  const desligar = useRef<(() => void) | null>(null);

  modoRef.current = modoEdicao;

  function atualizarStatus() {
    versoesEditor().then((r) => r.ok && setVersoes(r.dados ?? []));
  }

  useEffect(() => {
    atualizarStatus();
    // A prévia pode terminar de carregar antes do React ligar o onLoad.
    const doc = quadro.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.location.href !== "about:blank") aoCarregarPrevia();
    return () => desligar.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Avisa antes de sair da página com textos editados e não publicados.
  useEffect(() => {
    if (pendentes.length === 0) return;
    const aoSair = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aoSair);
    return () => window.removeEventListener("beforeunload", aoSair);
  }, [pendentes.length]);

  /** Liga o modo de edição toda vez que a prévia carrega. */
  function aoCarregarPrevia() {
    const doc = quadro.current?.contentDocument;
    if (!doc) return;
    desligar.current?.();
    desligar.current = ligarEdicao(doc, {
      ativo: () => modoRef.current,
      aoEditar: ({ antigo, novo }) => editarDireto(antigo, novo),
      aviso: (t) => setAviso({ tipo: "erro", texto: t }),
    });
  }

  function recarregarPrevia() {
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
      setPendentes((atual) => [...atual, r.dados!]);
    });
  }

  function publicar() {
    if (pendentes.length === 0) return;
    iniciarGravacao(async () => {
      const r = await confirmarPropostas(pendentes);
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      setPendentes([]);
      setAviso({ tipo: "ok", texto: r.msg ?? "Publicado.", link: r.dados });
      atualizarStatus();
    });
  }

  function descartarTudo() {
    setPendentes([]);
    setAviso(null);
    // A prévia está mostrando os textos editados: volta ao site como está publicado.
    recarregarPrevia();
  }

  function voltar(id: string | null, rotulo: string) {
    if (qtd > 0) return setAviso({ tipo: "erro", texto: "Publique ou desfaça as alterações abertas antes de voltar uma versão." });
    if (!confirm(`Voltar os textos do site para ${rotulo}?\n\nAs edições feitas depois disso são desfeitas. Dá para voltar de novo depois, pelo histórico.`)) return;
    iniciarGravacao(async () => {
      const r = await voltarVersao(id);
      setAviso(r.ok ? { tipo: "ok", texto: r.msg ?? "Versão restaurada.", link: r.dados } : { tipo: "erro", texto: r.erro });
      if (r.ok) recarregarPrevia();
      atualizarStatus();
    });
  }

  const qtd = pendentes.length;

  return (
    <div className="grid gap-4 lg:h-[calc(100vh-8.5rem)] lg:grid-cols-[minmax(17rem,20rem)_1fr]">
      {/* Coluna de apoio */}
      <aside className="flex min-h-0 flex-col gap-3 text-sm">
        <section className="rounded-xl border border-stone-200 bg-white p-4 leading-relaxed text-stone-700">
          <h2 className="font-extrabold text-stone-900">Como editar</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              Dê <strong>duplo clique</strong> num texto do site.
            </li>
            <li>
              Escreva o texto novo e aperte <strong>Enter</strong> (Esc cancela).
            </li>
            <li>
              Repita em quantos textos quiser e clique em <strong>Salvar e publicar</strong>.
            </li>
          </ol>
          <p className="mt-2 text-xs text-stone-500">
            Professores ficam na aba Professores. Tamanho, cor e posição não mudam por aqui.
          </p>
        </section>

        <Mensagem aviso={aviso} />

        {qtd > 0 && (
          <section className="min-h-0 overflow-y-auto rounded-xl border border-green-200 bg-white p-4">
            <h2 className="font-extrabold text-stone-900">Alterações a publicar ({qtd})</h2>
            <ul className="mt-2 space-y-2.5">
              {pendentes.map((p, i) => (
                <li key={i} className="text-xs leading-relaxed">
                  <p className="text-stone-500 line-through">{p.trechoAtual.replace(/\s+/g, " ").trim()}</p>
                  <p className="font-semibold text-green-800">{p.trechoNovo}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex min-h-0 flex-1 flex-col rounded-xl border border-stone-200 bg-white p-4">
          <h2 className="font-extrabold text-stone-900">Versões publicadas</h2>
          <p className="mt-0.5 text-xs text-stone-500">Volte os textos do site para como estavam numa data.</p>
          {versoes === null ? (
            <p className="mt-3 text-xs text-stone-500">Carregando...</p>
          ) : versoes.length === 0 ? (
            <p className="mt-3 text-xs text-stone-500">Nenhuma edição publicada por aqui ainda.</p>
          ) : (
            <ol className="mt-3 min-h-0 space-y-2 overflow-y-auto pr-1">
              {versoes.map((v, i) => (
                <li key={v.id} className="rounded-lg border border-stone-200 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">{dataHora(v.data)}</span>
                    {i === 0 ? (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 font-bold text-green-800">Atual</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => voltar(v.id, `a versão de ${dataHora(v.data)}`)}
                        disabled={gravando}
                        className="font-bold text-orange-700 underline-offset-2 hover:underline disabled:opacity-50"
                      >
                        Voltar para esta
                      </button>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-stone-600">{v.descricao}</p>
                </li>
              ))}
              <li className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-stone-300 p-2.5 text-xs">
                <span className="font-semibold text-stone-600">Antes das edições pelo painel</span>
                <button
                  type="button"
                  onClick={() => voltar(null, "a versão inicial, antes das edições pelo painel")}
                  disabled={gravando}
                  className="font-bold text-orange-700 underline-offset-2 hover:underline disabled:opacity-50"
                >
                  Voltar
                </button>
              </li>
            </ol>
          )}
        </section>

        {!github && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Modo local, sem GitHub: ao publicar, a alteração é gravada direto nos arquivos do projeto.
          </p>
        )}
      </aside>

      {/* Prévia editável */}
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
            {modoEdicao ? "Duplo clique num texto para editar" : "Links e botões funcionam normalmente"}
          </span>
          <button
            type="button"
            onClick={recarregarPrevia}
            disabled={qtd > 0}
            title={qtd > 0 ? "Publique ou desfaça as alterações antes de recarregar" : undefined}
            className="ml-auto font-semibold text-stone-600 hover:text-stone-900 disabled:opacity-40"
          >
            ↻ Recarregar
          </button>
        </div>

        {qtd > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-green-200 bg-green-50 px-3 py-2 text-sm">
            <span className="font-semibold text-green-900">
              {qtd === 1 ? "1 texto alterado, ainda não publicado." : `${qtd} textos alterados, ainda não publicados.`}
            </span>
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={descartarTudo} disabled={gravando} className={`${botaoSecundario} px-3 py-1.5`}>
                Desfazer
              </button>
              <button
                type="button"
                onClick={publicar}
                disabled={gravando}
                className="rounded-md bg-green-700 px-4 py-1.5 font-bold text-white hover:bg-green-800 disabled:opacity-60"
              >
                {gravando ? "Publicando..." : "Salvar e publicar"}
              </button>
            </div>
          </div>
        )}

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
