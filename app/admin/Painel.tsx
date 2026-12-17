"use client";

import { useEffect, useState, useTransition, type CSSProperties } from "react";
import {
  basePadrao,
  listarModelos,
  sair,
  salvarChatbot,
  testarChatbot,
} from "./actions";
import EditorSite from "./EditorSite";
import LinkMenuAdmin from "./LinkMenuAdmin";
import ProfessoresAdmin from "./ProfessoresAdmin";
import { type Aviso, Mensagem, botao, botaoSecundario, campo } from "./ui";

const MODELOS_RESERVA = ["gpt-5-mini", "gpt-5-nano", "gpt-5", "gpt-4.1-mini", "gpt-4o-mini"];

type Props = {
  chaveMascarada: string;
  modelo: string;
  baseConhecimento: string;
  instrucoesExtras: string;
  limiteDiario: number;
  usoHoje: number;
  atualizadoEm: string;
  github: { repo: string; branch: string } | null;
};

export default function Painel(props: Props) {
  const [aba, setAba] = useState<"chatbot" | "editor" | "professores" | "link">("chatbot");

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
              ["professores", "Professores"],
              ["link", "Links do menu"],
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

      <div className={aba === "editor" ? "px-4 py-4" : "mx-auto max-w-5xl px-5 py-8"}>
        {aba === "chatbot" && <AbaChatbot {...props} />}
        {aba === "professores" && <ProfessoresAdmin github={props.github} />}
        {aba === "link" && <LinkMenuAdmin github={props.github} />}
        {aba === "editor" && <EditorSite github={props.github} />}
      </div>
    </main>
  );
}

function AbaChatbot(props: Props) {
  const [chave, setChave] = useState("");
  const [mascara, setMascara] = useState(props.chaveMascarada);
  const [modelo, setModelo] = useState(props.modelo);
  const [modelos, setModelos] = useState<string[]>(() =>
    MODELOS_RESERVA.includes(props.modelo) ? MODELOS_RESERVA : [props.modelo, ...MODELOS_RESERVA],
  );
  const [base, setBase] = useState(props.baseConhecimento);
  const [extras, setExtras] = useState(props.instrucoesExtras);
  const [limite, setLimite] = useState(String(props.limiteDiario));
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
    if (mascara) buscarModelos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function salvar() {
    iniciarSalvar(async () => {
      const r = await salvarChatbot({
        chave,
        modelo,
        baseConhecimento: base,
        instrucoesExtras: extras,
        limiteDiario: Number(limite),
      });
      setAviso(r.ok ? { tipo: "ok", texto: r.msg ?? "Salvo." } : { tipo: "erro", texto: r.erro });
      if (r.ok) {
        setChave("");
        setMascara(r.dados ?? "");
      }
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
        <h2 className="text-lg font-extrabold">Conexão com a IA (OpenAI ou OpenRouter)</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-semibold text-stone-700">
            Chave da API
            {/* Campo de texto mascarado por CSS: como type="password" o navegador preenchia a senha do painel aqui. */}
            <input
              type="text"
              name="openai-chave-api"
              value={chave}
              onChange={(e) => setChave(e.target.value)}
              placeholder={mascara ? `Atual: ${mascara} (deixe vazio para manter)` : "sk-... (OpenAI) ou sk-or-... (OpenRouter)"}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-1p-ignore
              data-lpignore="true"
              data-form-type="other"
              style={chave ? ({ WebkitTextSecurity: "disc" } as CSSProperties) : undefined}
              className={campo}
            />
            <span className={`mt-1 block text-xs font-normal ${mascara ? "text-stone-500" : "text-red-600"}`}>
              {mascara ? `Chave em uso: ${mascara}` : "Nenhuma chave válida salva. O chat do site está fora do ar."}
            </span>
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
          <label className="block text-sm font-semibold text-stone-700">
            Limite de mensagens por dia
            <input
              type="number"
              min={1}
              max={5000}
              value={limite}
              onChange={(e) => setLimite(e.target.value)}
              className={campo}
            />
            <span className="mt-1 block text-xs font-normal text-stone-500">
              Hoje: cerca de {props.usoHoje} de {props.limiteDiario}. Ao atingir, o chat manda as pessoas para o
              WhatsApp até a meia-noite. Cada visitante tem no máximo 60 por dia.
            </span>
          </label>
          <p className="text-xs leading-relaxed text-stone-500 md:self-center">
            Como segurança extra, defina também um limite de gasto mensal na sua conta da OpenAI ou do OpenRouter
            (platform.openai.com → Settings → Limits).
          </p>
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
