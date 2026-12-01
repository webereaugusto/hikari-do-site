"use client";

import { useEffect, useState, useTransition } from "react";
import { LIMITE_TEXTO_LINK, LIMITE_URL_LINK, linkMenuAtivo, type LinkMenu } from "@/lib/linkMenuDados";
import { excluirLinkMenu, obterLinkMenu, salvarLinkMenu } from "./actions";
import { type Aviso, Mensagem, botao, botaoSecundario, campo } from "./ui";

export default function LinkMenuAdmin({ github }: { github: { repo: string; branch: string } | null }) {
  const [texto, setTexto] = useState("");
  const [url, setUrl] = useState("");
  const [atual, setAtual] = useState<LinkMenu | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    obterLinkMenu().then((r) => {
      if (!r.ok || !r.dados) return setAviso({ tipo: "erro", texto: r.ok ? "Não foi possível carregar o link." : r.erro });
      setAtual(r.dados);
      setTexto(r.dados.texto);
      setUrl(r.dados.url);
    });
  }, []);

  function aplicar(dados: LinkMenu, msg?: string, commit?: string) {
    setAtual(dados);
    setTexto(dados.texto);
    setUrl(dados.url);
    if (msg) setAviso({ tipo: "ok", texto: msg, link: commit });
  }

  function salvar() {
    iniciar(async () => {
      const r = await salvarLinkMenu({ texto, url });
      if (!r.ok || !r.dados) return setAviso({ tipo: "erro", texto: r.ok ? "Não foi possível salvar." : r.erro });
      aplicar(r.dados, r.msg, r.dados.commit);
    });
  }

  function excluir() {
    if (!confirm("Remover o link do menu do site?")) return;
    iniciar(async () => {
      const r = await excluirLinkMenu();
      if (!r.ok || !r.dados) return setAviso({ tipo: "erro", texto: r.ok ? "Não foi possível excluir." : r.erro });
      aplicar(r.dados, "Link removido do menu.", r.dados.commit);
    });
  }

  const noAr = atual && linkMenuAtivo(atual);

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-extrabold">Link do menu</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">
          Aparece no menu do site, no lugar de Depoimentos. Sempre abre em uma nova aba.{" "}
          {github
            ? "Cada alteração é publicada no GitHub e o site atualiza em 1 a 2 minutos."
            : "Sem GitHub configurado: a alteração fica só no arquivo local."}
        </p>

        <div className="mt-4">
          <Mensagem aviso={aviso} />
        </div>

        {atual === null ? (
          <p className="mt-4 text-sm text-stone-500">Carregando...</p>
        ) : (
          <div className="mt-5 grid max-w-xl gap-4">
            <p className="text-sm text-stone-600">
              {noAr ? (
                <>
                  No menu agora: <strong className="text-stone-900">{atual.texto}</strong>
                </>
              ) : (
                "Nenhum link no menu."
              )}
            </p>
            <label className="block text-sm font-semibold text-stone-700">
              Texto no menu
              <input
                type="text"
                value={texto}
                maxLength={LIMITE_TEXTO_LINK}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Ex.: Instagram"
                className={campo}
              />
            </label>
            <label className="block text-sm font-semibold text-stone-700">
              Endereço
              <input
                type="url"
                value={url}
                maxLength={LIMITE_URL_LINK}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
                className={campo}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={salvar} disabled={ocupado} className={botao}>
                {ocupado ? "Salvando..." : "Salvar"}
              </button>
              <button type="button" onClick={excluir} disabled={ocupado || !noAr} className={botaoSecundario}>
                Excluir
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
