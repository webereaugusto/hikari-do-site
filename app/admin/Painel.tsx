"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { MensagemEditor, Proposta } from "@/lib/editorSite";
import {
  basePadrao,
  confirmarPropostas,
  desfazer,
  falarComEditor,
  listarModelos,
  sair,
  salvarChatbot,
  statusRepositorio,
  testarChatbot,
} from "./actions";

const MODELOS_RESERVA = ["gpt-5-mini", "gpt-5-nano", "gpt-5", "gpt-4.1-mini", "gpt-4o-mini"];

type Props = {
  chaveMascarada: string;
  modelo: string;
  baseConhecimento: string;
  instrucoesExtras: string;
  atualizadoEm: string;
  github: { repo: string; branch: string } | null;
};

type Aviso = { tipo: "ok" | "erro"; texto: string; link?: string } | null;

const campo =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-orange-500 focus:outline-none";
const botao =
  "rounded-md bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60";
const botaoSecundario =
  "rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60";

function Mensagem({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;
  return (
    <p className={`text-sm font-semibold ${aviso.tipo === "ok" ? "text-green-700" : "text-red-600"}`} role="status">
      {aviso.texto}{" "}
      {aviso.link && (
        <a href={aviso.link} target="_blank" rel="noreferrer" className="underline">
          ver commit
        </a>
      )}
    </p>
  );
}

export default function Painel(props: Props) {
  const [aba, setAba] = useState<"chatbot" | "editor">("chatbot");

  return (
    <main className="min-h-screen bg-stone-100 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
          <p className="font-extrabold">Painel Hikari Do</p>
          <div className="flex items-center gap-3 text-sm">
            <a href="/" target="_blank" rel="noreferrer" className="font-semibold text-stone-600 hover:text-stone-900">
              Ver site
            </a>
            <form action={sair}>
              <button type="submit" className="font-semibold text-stone-600 hover:text-stone-900">
                Sair
              </button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 px-5" role="tablist">
          {(
            [
              ["chatbot", "Chatbot"],
              ["editor", "Editar site"],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`border-b-2 px-4 py-2.5 text-sm font-bold ${
                aba === id ? "border-orange-600 text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"
              }`}
            >
              {rotulo}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8">
        {aba === "chatbot" ? <AbaChatbot {...props} /> : <AbaEditor github={props.github} />}
      </div>
    </main>
  );
}

function AbaChatbot(props: Props) {
  const [chave, setChave] = useState("");
  const [modelo, setModelo] = useState(props.modelo);
  const [modelos, setModelos] = useState<string[]>(() =>
    MODELOS_RESERVA.includes(props.modelo) ? MODELOS_RESERVA : [props.modelo, ...MODELOS_RESERVA],
  );
  const [base, setBase] = useState(props.baseConhecimento);
  const [extras, setExtras] = useState(props.instrucoesExtras);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [pergunta, setPergunta] = useState("");
  const [resposta, setResposta] = useState("");
  const [salvando, iniciarSalvar] = useTransition();
  const [buscando, iniciarBusca] = useTransition();
  const [testando, iniciarTeste] = useTransition();

  function buscarModelos() {
    iniciarBusca(async () => {
      const r = await listarModelos(chave);
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      const lista = r.dados ?? [];
      if (lista.length === 0) return setAviso({ tipo: "erro", texto: "Nenhum modelo de chat encontrado nessa conta." });
      setModelos(lista.includes(modelo) ? lista : [modelo, ...lista]);
      setAviso({ tipo: "ok", texto: `${lista.length} modelos carregados da sua conta.` });
    });
  }

  useEffect(() => {
    if (props.chaveMascarada) buscarModelos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function salvar() {
    iniciarSalvar(async () => {
      const r = await salvarChatbot({ chave, modelo, baseConhecimento: base, instrucoesExtras: extras });
      setAviso(r.ok ? { tipo: "ok", texto: r.msg ?? "Salvo." } : { tipo: "erro", texto: r.erro });
      if (r.ok) setChave("");
    });
  }

  function restaurar() {
    if (!confirm("Trocar o texto atual pela base gerada a partir do conteúdo do site?")) return;
    iniciarSalvar(async () => {
      const r = await basePadrao();
      if (r.ok && r.dados) setBase(r.dados);
      else if (!r.ok) setAviso({ tipo: "erro", texto: r.erro });
    });
  }

  function testar() {
    if (!pergunta.trim()) return;
    setResposta("");
    iniciarTeste(async () => {
      const r = await testarChatbot(pergunta);
      setResposta(r.ok ? (r.dados ?? "") : `Erro: ${r.erro}`);
    });
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-extrabold">Conexão com a OpenAI</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-semibold text-stone-700">
            Chave da API
            <input
              type="password"
              value={chave}
              onChange={(e) => setChave(e.target.value)}
              placeholder={props.chaveMascarada ? `Atual: ${props.chaveMascarada} (deixe vazio para manter)` : "sk-..."}
              autoComplete="off"
              className={campo}
            />
          </label>
          <div className="text-sm font-semibold text-stone-700">
            <label htmlFor="modelo">Modelo de IA</label>
            <div className="mt-1 flex gap-2">
              <select id="modelo" value={modelo} onChange={(e) => setModelo(e.target.value)} className={`${campo} mt-0`}>
                {modelos.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button type="button" onClick={buscarModelos} disabled={buscando} className={`${botaoSecundario} shrink-0`}>
                {buscando ? "Buscando..." : "Atualizar lista"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Base de conhecimento</h2>
          <button type="button" onClick={restaurar} disabled={salvando} className={botaoSecundario}>
            Restaurar padrão do site
          </button>
        </div>
        <p className="mt-1 text-sm text-stone-600">
          Tudo o que o chat sabe sobre a escola. Ele não inventa nada fora deste texto.
        </p>
        <textarea
          value={base}
          onChange={(e) => setBase(e.target.value)}
          rows={18}
          className={`${campo} font-mono text-xs leading-relaxed`}
        />
        <label className="mt-4 block text-sm font-semibold text-stone-700">
          Orientações extras (opcional)
          <textarea
            value={extras}
            onChange={(e) => setExtras(e.target.value)}
            rows={3}
            placeholder="Ex.: sempre convide para a aula experimental de sábado."
            className={campo}
          />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={salvar} disabled={salvando} className={botao}>
          {salvando ? "Salvando..." : "Salvar configuração"}
        </button>
        {props.atualizadoEm && (
          <span className="text-xs text-stone-500">
            Última alteração: {new Date(props.atualizadoEm).toLocaleString("pt-BR")}
          </span>
        )}
        <Mensagem aviso={aviso} />
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-extrabold">Testar o chat</h2>
        <p className="mt-1 text-sm text-stone-600">Usa a configuração salva. Salve antes de testar mudanças.</p>
        <div className="mt-3 flex gap-2">
          <input
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && testar()}
            placeholder="Ex.: Tem aula de Judô para criança de 6 anos?"
            className={`${campo} mt-0`}
          />
          <button type="button" onClick={testar} disabled={testando} className={`${botao} shrink-0`}>
            {testando ? "Pensando..." : "Perguntar"}
          </button>
        </div>
        {resposta && <p className="mt-3 rounded-md bg-stone-50 p-3 text-sm whitespace-pre-wrap">{resposta}</p>}
      </section>
    </div>
  );
}

type ItemChat = MensagemEditor & { propostas?: Proposta[]; status?: "pendente" | "aplicada" | "descartada" };

function AbaEditor({ github }: { github: Props["github"] }) {
  const [itens, setItens] = useState<ItemChat[]>([]);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ultimo, setUltimo] = useState<{ mensagem: string; data: string; url: string } | null>(null);
  const [pensando, iniciarConversa] = useTransition();
  const [gravando, iniciarGravacao] = useTransition();
  const fim = useRef<HTMLDivElement>(null);

  function atualizarStatus() {
    statusRepositorio().then((r) => r.ok && setUltimo(r.dados ?? null));
  }

  useEffect(() => {
    if (github) atualizarStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [itens, pensando]);

  if (!github) {
    return (
      <section className="rounded-xl border border-stone-200 bg-white p-5 text-sm leading-relaxed text-stone-700">
        <h2 className="text-lg font-extrabold text-stone-900">Conectar ao GitHub</h2>
        <p className="mt-2">Para editar o site por aqui, cadastre na Vercel (ou no .env.local):</p>
        <ul className="mt-2 list-disc pl-5">
          <li>
            <code>GITHUB_TOKEN</code>: token fine-grained só deste repositório, com permissão Contents: Read and write.
          </li>
          <li>
            <code>GITHUB_REPO</code>: no formato <code>usuario/repositorio</code>.
          </li>
          <li>
            <code>GITHUB_BRANCH</code> (opcional): padrão <code>main</code>.
          </li>
        </ul>
      </section>
    );
  }

  function enviar() {
    const pedido = texto.trim();
    if (!pedido || pensando) return;
    const historico: ItemChat[] = [
      ...itens.map((i) => (i.status === "pendente" ? { ...i, status: "descartada" as const } : i)),
      { role: "user", content: pedido },
    ];
    setItens(historico);
    setTexto("");
    setAviso(null);
    iniciarConversa(async () => {
      const r = await falarComEditor(historico.map(({ role, content }) => ({ role, content })));
      if (!r.ok) {
        setItens((atual) => [...atual, { role: "assistant", content: `Erro: ${r.erro}` }]);
        return;
      }
      const { texto: resposta, propostas } = r.dados!;
      setItens((atual) => [
        ...atual,
        {
          role: "assistant",
          content: resposta || (propostas.length ? "Confira a alteração abaixo." : "Não consegui entender o pedido."),
          propostas,
          status: propostas.length ? "pendente" : undefined,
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
    <div className="grid gap-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <div>
          <p className="font-semibold">
            Repositório <code>{github.repo}</code>, branch <code>{github.branch}</code>
          </p>
          {ultimo && (
            <p className="mt-0.5 text-stone-600">
              Último commit:{" "}
              <a href={ultimo.url} target="_blank" rel="noreferrer" className="underline">
                {ultimo.mensagem.split("\n")[0]}
              </a>{" "}
              ({new Date(ultimo.data).toLocaleString("pt-BR")})
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={desfazerUltima}
          disabled={gravando || !ultimo?.mensagem.startsWith("admin:")}
          className={botaoSecundario}
        >
          Desfazer última alteração
        </button>
      </section>

      <Mensagem aviso={aviso} />

      <section className="flex min-h-[26rem] flex-col rounded-xl border border-stone-200 bg-white">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {itens.length === 0 && (
            <div className="text-sm leading-relaxed text-stone-600">
              <p className="font-semibold text-stone-800">Peça mudanças de conteúdo, por exemplo:</p>
              <ul className="mt-2 list-disc pl-5">
                <li>Troque o WhatsApp para (19) 99999-1234</li>
                <li>Oculte a seção de depoimentos</li>
                <li>Mude a resposta de &quot;Quanto custa?&quot; para ...</li>
                <li>Troque o título da aula experimental para ...</li>
              </ul>
              <p className="mt-3">Nada é publicado sem você clicar em Confirmar.</p>
            </div>
          )}
          {itens.map((item, i) => (
            <div key={i} className={item.role === "user" ? "flex justify-end" : ""}>
              <div
                className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  item.role === "user" ? "bg-orange-600 text-white" : "bg-stone-100 text-stone-900"
                }`}
              >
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
        <div className="flex gap-2 border-t border-stone-200 p-3">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
            rows={2}
            placeholder="O que você quer mudar no site?"
            className={`${campo} mt-0 resize-none`}
          />
          <button type="button" onClick={enviar} disabled={pensando || !texto.trim()} className={`${botao} shrink-0`}>
            Enviar
          </button>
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
    <div className="mt-2 max-w-full rounded-lg border border-stone-200 bg-white p-4">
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
              {ocupado ? "Publicando..." : "Confirmar e publicar"}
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
