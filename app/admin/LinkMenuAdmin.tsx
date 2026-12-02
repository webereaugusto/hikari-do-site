"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  LIMITE_TEXTO_LINK,
  LIMITE_URL_LINK,
  MAX_LINKS_MENU,
  TITULO_LINKS_MENU,
  type LinksMenu,
} from "@/lib/linkMenuDados";
import { obterLinksMenu, salvarLinksMenu } from "./actions";
import { type Aviso, Mensagem, botao, botaoSecundario, campo } from "./ui";

type Linha = { chave: number; texto: string; url: string };

const botaoIcone =
  "grid h-9 w-9 place-items-center rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40";

export default function LinkMenuAdmin({ github }: { github: { repo: string; branch: string } | null }) {
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [salvas, setSalvas] = useState<LinksMenu>([]);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, iniciar] = useTransition();
  const proximaChave = useRef(0);
  const focarChave = useRef<number | null>(null);

  const paraLinhas = (links: LinksMenu): Linha[] => links.map((l) => ({ chave: proximaChave.current++, ...l }));

  useEffect(() => {
    obterLinksMenu().then((r) => {
      if (!r.ok || !r.dados) {
        setLinhas([]);
        return setAviso({ tipo: "erro", texto: r.ok ? "Não foi possível carregar os links." : r.erro });
      }
      setSalvas(r.dados);
      setLinhas(paraLinhas(r.dados));
    });
  }, []);

  const alterado =
    linhas !== null &&
    JSON.stringify(linhas.map(({ texto, url }) => ({ texto, url }))) !== JSON.stringify(salvas);

  function editar(chave: number, campoAlterado: "texto" | "url", valor: string) {
    setLinhas((atual) => atual?.map((l) => (l.chave === chave ? { ...l, [campoAlterado]: valor } : l)) ?? null);
  }

  function mover(indice: number, direcao: -1 | 1) {
    setLinhas((atual) => {
      if (!atual) return atual;
      const para = indice + direcao;
      if (para < 0 || para >= atual.length) return atual;
      const nova = [...atual];
      [nova[indice], nova[para]] = [nova[para], nova[indice]];
      return nova;
    });
  }

  function remover(chave: number) {
    setLinhas((atual) => atual?.filter((l) => l.chave !== chave) ?? null);
  }

  function adicionar() {
    const chave = proximaChave.current++;
    focarChave.current = chave;
    setLinhas((atual) => [...(atual ?? []), { chave, texto: "", url: "" }]);
  }

  function descartar() {
    setLinhas(paraLinhas(salvas));
    setAviso(null);
  }

  function salvar() {
    if (!linhas) return;
    if (linhas.length === 0 && salvas.length > 0 && !confirm(`Salvar sem links? O item "${TITULO_LINKS_MENU}" sai do menu do site.`)) {
      return;
    }
    iniciar(async () => {
      const r = await salvarLinksMenu(linhas.map(({ texto, url }) => ({ texto, url })));
      if (!r.ok || !r.dados) return setAviso({ tipo: "erro", texto: r.ok ? "Não foi possível salvar." : r.erro });
      setSalvas(r.dados.links);
      setLinhas(paraLinhas(r.dados.links));
      setAviso({ tipo: "ok", texto: r.msg ?? "Salvo.", link: r.dados.commit });
    });
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-extrabold">Links do menu</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">
          No menu do site aparece o item <strong>{TITULO_LINKS_MENU}</strong>, e os links abaixo surgem dentro dele, nesta
          ordem. Todos abrem em uma nova aba. Sem nenhum link, o item some do menu.{" "}
          {github
            ? "Ao salvar, a alteração é publicada no GitHub e o site atualiza em 1 a 2 minutos."
            : "Sem GitHub configurado: a alteração fica só no arquivo local."}
        </p>

        <div className="mt-4">
          <Mensagem aviso={aviso} />
        </div>

        {linhas === null ? (
          <p className="mt-4 text-sm text-stone-500">Carregando...</p>
        ) : (
          <div className="mt-5 grid gap-3">
            {linhas.length === 0 && (
              <p className="rounded-md border border-dashed border-stone-300 p-4 text-sm text-stone-500">
                Nenhum link cadastrado. Clique em &quot;Adicionar link&quot;.
              </p>
            )}

            <ol className="grid gap-3">
              {linhas.map((l, i) => (
                <li key={l.chave} className="rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-600 text-sm font-extrabold text-white"
                      aria-label={`Posição ${i + 1}`}
                    >
                      {i + 1}
                    </span>
                    <label className="block min-w-[10rem] flex-1 text-sm font-semibold text-stone-700">
                      Texto
                      <input
                        type="text"
                        value={l.texto}
                        maxLength={LIMITE_TEXTO_LINK}
                        onChange={(e) => editar(l.chave, "texto", e.target.value)}
                        placeholder="Ex.: Instagram"
                        className={campo}
                        ref={(el) => {
                          if (el && focarChave.current === l.chave) {
                            el.focus();
                            focarChave.current = null;
                          }
                        }}
                      />
                    </label>
                    <label className="block min-w-[14rem] flex-[2] text-sm font-semibold text-stone-700">
                      Endereço
                      <input
                        type="url"
                        value={l.url}
                        maxLength={LIMITE_URL_LINK}
                        onChange={(e) => editar(l.chave, "url", e.target.value)}
                        placeholder="https://"
                        className={campo}
                      />
                    </label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => mover(i, -1)}
                        disabled={ocupado || i === 0}
                        className={botaoIcone}
                        aria-label={`Subir ${l.texto || `link ${i + 1}`}`}
                        title="Subir"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => mover(i, 1)}
                        disabled={ocupado || i === linhas.length - 1}
                        className={botaoIcone}
                        aria-label={`Descer ${l.texto || `link ${i + 1}`}`}
                        title="Descer"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => remover(l.chave)}
                        disabled={ocupado}
                        className={`${botaoIcone} text-red-600`}
                        aria-label={`Remover ${l.texto || `link ${i + 1}`}`}
                        title="Remover"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <div>
              <button
                type="button"
                onClick={adicionar}
                disabled={ocupado || linhas.length >= MAX_LINKS_MENU}
                className={botaoSecundario}
              >
                + Adicionar link
              </button>
              {linhas.length >= MAX_LINKS_MENU && (
                <span className="ml-3 text-xs text-stone-500">Máximo de {MAX_LINKS_MENU} links.</span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
              <button type="button" onClick={salvar} disabled={ocupado || !alterado} className={botao}>
                {ocupado ? "Salvando..." : "Salvar links"}
              </button>
              <button type="button" onClick={descartar} disabled={ocupado || !alterado} className={botaoSecundario}>
                Descartar alterações
              </button>
              {alterado && <span className="text-xs font-semibold text-amber-700">Alterações ainda não salvas.</span>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
