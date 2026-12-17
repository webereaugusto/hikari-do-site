"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import CurriculoPopup from "@/components/CurriculoPopup";
import {
  COLUNAS_PROFESSORES,
  LIMITES_PROFESSOR,
  SECOES_CURRICULO,
  SEPARADOR_DETALHE,
  temCurriculoCompleto,
  type ColunasProfessores,
  type Professor,
  type SecaoCurriculo,
} from "@/content/site";
import {
  criarProfessor,
  editarProfessor,
  excluirProfessor,
  listarProfessoresAdmin,
  moverProfessor,
  salvarColunasProfessores,
  type ListaProfessores,
} from "./actions";
import { type Aviso, Mensagem, botao, botaoSecundario, campo } from "./ui";

/** No formulário, cada lista do currículo é um texto com um item por linha. */
type Rascunho = {
  id: string | null;
  nome: string;
  titulo: string;
  curriculo: string;
  foto: string;
  fotoNova?: string;
  bio: string;
} & Record<SecaoCurriculo, string>;

const VAZIO: Rascunho = {
  id: null,
  nome: "",
  titulo: "",
  curriculo: "",
  foto: "",
  bio: "",
  experiencia: "",
  formacao: "",
  cursos: "",
  conquistas: "",
};

function paraRascunho(p: Professor): Rascunho {
  const r: Rascunho = { ...VAZIO, id: p.id, nome: p.nome, titulo: p.titulo, curriculo: p.curriculo, foto: p.foto, bio: p.bio ?? "" };
  for (const { chave } of SECOES_CURRICULO) r[chave] = (p[chave] ?? []).join("\n");
  return r;
}

const linhas = (texto: string) =>
  texto
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** Professor montado a partir do rascunho, para a prévia do popup. */
function paraProfessor(r: Rascunho): Professor {
  const p: Professor = {
    id: r.id ?? "previa",
    nome: r.nome || "Nome do professor",
    titulo: r.titulo,
    curriculo: r.curriculo,
    foto: r.fotoNova || r.foto || "/img/professores/placeholder.svg",
    bio: r.bio.trim() || undefined,
  };
  for (const { chave } of SECOES_CURRICULO) p[chave] = linhas(r[chave]);
  return p;
}
const LADO_FOTO = 800;

/** Recorta a foto em quadrado pelo centro e converte para WebP. */
async function prepararFoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const lado = Math.min(bitmap.width, bitmap.height);
  const saida = Math.min(LADO_FOTO, lado);
  const canvas = document.createElement("canvas");
  canvas.width = saida;
  canvas.height = saida;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Não foi possível preparar a foto.");
  }
  ctx.drawImage(bitmap, (bitmap.width - lado) / 2, (bitmap.height - lado) / 2, lado, lado, 0, 0, saida, saida);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.85);
}

export default function ProfessoresAdmin({ github }: { github: { repo: string; branch: string } | null }) {
  const [lista, setLista] = useState<Professor[] | null>(null);
  const [colunas, setColunas] = useState<ColunasProfessores>(4);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, iniciar] = useTransition();
  const arquivoRef = useRef<HTMLInputElement>(null);

  function aplicarDados(dados?: ListaProfessores) {
    if (!dados) return;
    setLista(dados.lista);
    setColunas(dados.colunas);
  }

  useEffect(() => {
    listarProfessoresAdmin().then((r) =>
      r.ok ? aplicarDados(r.dados) : setAviso({ tipo: "erro", texto: r.erro }),
    );
  }, []);

  function executar(acao: () => Promise<{ ok: true; dados?: ListaProfessores; msg?: string } | { ok: false; erro: string }>, aoConcluir?: () => void) {
    iniciar(async () => {
      const r = await acao();
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      aplicarDados(r.dados);
      setAviso({ tipo: "ok", texto: r.msg ?? "Salvo.", link: r.dados?.link });
      aoConcluir?.();
    });
  }

  async function escolherFoto(file: File | undefined) {
    if (!file || !rascunho) return;
    try {
      const fotoNova = await prepararFoto(file);
      setRascunho({ ...rascunho, fotoNova });
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível ler essa imagem." });
    }
  }

  function salvar() {
    if (!rascunho) return;
    const dados = {
      nome: rascunho.nome,
      titulo: rascunho.titulo,
      curriculo: rascunho.curriculo,
      fotoNova: rascunho.fotoNova,
      bio: rascunho.bio,
      ...Object.fromEntries(SECOES_CURRICULO.map(({ chave }) => [chave, linhas(rascunho[chave])])),
    };
    const id = rascunho.id;
    executar(() => (id ? editarProfessor(id, dados) : criarProfessor(dados)), () => setRascunho(null));
  }

  function excluir(p: Professor) {
    if (!confirm(`Excluir ${p.nome} do site? A foto também será apagada.`)) return;
    executar(() => excluirProfessor(p.id), () => rascunho?.id === p.id && setRascunho(null));
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">Professores</h2>
            <p className="mt-1 text-sm text-stone-600">
              Aparecem na seção &quot;Professores&quot; do site, nesta ordem.{" "}
              {github
                ? "Cada alteração é publicada no GitHub e o site atualiza em 1 a 2 minutos."
                : "Sem GitHub configurado: as alterações ficam só nos arquivos locais."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRascunho({ ...VAZIO })}
            disabled={ocupado || rascunho?.id === null}
            className={botao}
          >
            Adicionar professor
          </button>
        </div>

        <div className="mt-4">
          <Mensagem aviso={aviso} />
        </div>

        {lista !== null && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3">
            <p id="colunas-professores" className="text-sm font-semibold text-stone-700">
              Colunas por linha no site
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="colunas-professores">
              {COLUNAS_PROFESSORES.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={colunas === n}
                  disabled={ocupado}
                  onClick={() => colunas !== n && executar(() => salvarColunasProfessores(n))}
                  className={`min-w-10 rounded-md px-3 py-1.5 text-sm font-bold ${
                    colunas === n
                      ? "bg-orange-600 text-white"
                      : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {n}
                </button>
              ))}
            </div>
            <span className="text-xs text-stone-500">No celular continua 1 coluna; no tablet, no máximo 2.</span>
          </div>
        )}

        {lista === null ? (
          <p className="mt-4 text-sm text-stone-500">Carregando...</p>
        ) : lista.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">Nenhum professor cadastrado. A seção fica oculta no site.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
            {lista.map((p, i) => (
              <li key={p.id} className="flex items-center gap-4 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.foto} alt="" className="h-16 w-16 shrink-0 rounded-md bg-stone-200 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{p.nome}</p>
                  <p className="truncate text-sm text-stone-600">
                    {p.titulo}
                    {temCurriculoCompleto(p) && <span className="ml-2 text-xs font-semibold text-orange-700">· com currículo completo</span>}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    aria-label={`Subir ${p.nome}`}
                    onClick={() => executar(() => moverProfessor(p.id, -1))}
                    disabled={ocupado || i === 0}
                    className={`${botaoSecundario} px-3`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Descer ${p.nome}`}
                    onClick={() => executar(() => moverProfessor(p.id, 1))}
                    disabled={ocupado || i === lista.length - 1}
                    className={`${botaoSecundario} px-3`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => setRascunho(paraRascunho(p))}
                    disabled={ocupado}
                    className={botaoSecundario}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => excluir(p)}
                    disabled={ocupado}
                    className={`${botaoSecundario} text-red-700 hover:bg-red-50`}
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rascunho && (
        <section className="rounded-xl border border-orange-300 bg-white p-5">
          <h2 className="text-lg font-extrabold">{rascunho.id ? `Editar ${rascunho.nome}` : "Novo professor"}</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-[12rem_1fr]">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={rascunho.fotoNova || rascunho.foto || "/img/professores/placeholder.svg"}
                alt="Prévia da foto"
                className="aspect-square w-full rounded-md bg-stone-200 object-cover"
              />
              <input
                ref={arquivoRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void escolherFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => arquivoRef.current?.click()}
                disabled={ocupado}
                className={`${botaoSecundario} mt-2 w-full`}
              >
                {rascunho.fotoNova || rascunho.foto ? "Trocar foto" : "Escolher foto"}
              </button>
              <p className="mt-1 text-xs text-stone-500">Recortada em quadrado pelo centro.</p>
            </div>

            <div className="grid content-start gap-4">
              <label className="block text-sm font-semibold text-stone-700">
                Nome
                <input
                  value={rascunho.nome}
                  maxLength={LIMITES_PROFESSOR.nome}
                  onChange={(e) => setRascunho({ ...rascunho, nome: e.target.value })}
                  placeholder="Ex.: Renato Fagiani"
                  className={campo}
                />
              </label>
              <label className="block text-sm font-semibold text-stone-700">
                Graduação e modalidade
                <input
                  value={rascunho.titulo}
                  maxLength={LIMITES_PROFESSOR.titulo}
                  onChange={(e) => setRascunho({ ...rascunho, titulo: e.target.value })}
                  placeholder="Ex.: Faixa preta 3º grau · Jiu-Jitsu"
                  className={campo}
                />
              </label>
              <label className="block text-sm font-semibold text-stone-700">
                Mini currículo (aparece no card)
                <textarea
                  value={rascunho.curriculo}
                  maxLength={LIMITES_PROFESSOR.curriculo}
                  onChange={(e) => setRascunho({ ...rascunho, curriculo: e.target.value })}
                  rows={5}
                  placeholder="Tempo de treino, títulos, com quais turmas trabalha..."
                  className={campo}
                />
                <span className="mt-1 block text-right text-xs font-normal text-stone-500">
                  {rascunho.curriculo.length}/{LIMITES_PROFESSOR.curriculo}
                </span>
              </label>
              <fieldset className="grid gap-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
                <legend className="px-1 text-sm font-extrabold text-stone-800">
                  Currículo completo <span className="font-normal text-stone-500">(opcional)</span>
                </legend>
                <p className="-mt-1 text-xs text-stone-600">
                  Preenchendo qualquer campo abaixo, o card ganha o botão &quot;Ver currículo completo&quot;, que abre
                  um popup. Nas listas, escreva um item por linha. O que vier depois de um travessão (
                  <code className="rounded bg-white px-1">{SEPARADOR_DETALHE.trim()}</code>) aparece como detalhe, em
                  letra mais clara.
                </p>
                <label className="block text-sm font-semibold text-stone-700">
                  Apresentação
                  <textarea
                    value={rascunho.bio}
                    maxLength={LIMITES_PROFESSOR.bio}
                    onChange={(e) => setRascunho({ ...rascunho, bio: e.target.value })}
                    rows={5}
                    placeholder="Um ou dois parágrafos sobre a trajetória do professor."
                    className={campo}
                  />
                  <span className="mt-1 block text-right text-xs font-normal text-stone-500">
                    {rascunho.bio.length}/{LIMITES_PROFESSOR.bio}
                  </span>
                </label>
                {SECOES_CURRICULO.map((s) => (
                  <label key={s.chave} className="block text-sm font-semibold text-stone-700">
                    {s.titulo}
                    <textarea
                      value={rascunho[s.chave]}
                      onChange={(e) => setRascunho({ ...rascunho, [s.chave]: e.target.value })}
                      rows={Math.min(10, Math.max(3, linhas(rascunho[s.chave]).length + 1))}
                      placeholder={`Ex.: ${s.exemplo}`}
                      className={campo}
                    />
                    <span className="mt-1 block text-right text-xs font-normal text-stone-500">
                      {linhas(rascunho[s.chave]).length}/{LIMITES_PROFESSOR.itens} itens
                    </span>
                  </label>
                ))}
                {temCurriculoCompleto(paraProfessor(rascunho)) && (
                  <CurriculoPopup
                    professor={paraProfessor(rascunho)}
                    rotulo="Ver prévia do popup"
                    classeBotao="justify-self-start text-sm font-bold text-orange-700 underline underline-offset-4 hover:text-orange-800"
                  />
                )}
              </fieldset>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={salvar}
                  disabled={ocupado || !rascunho.nome.trim() || !rascunho.curriculo.trim()}
                  className={botao}
                >
                  {ocupado ? "Salvando..." : rascunho.id ? "Salvar alterações" : "Adicionar"}
                </button>
                <button type="button" onClick={() => setRascunho(null)} disabled={ocupado} className={botaoSecundario}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
