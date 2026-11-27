"use client";

import { useActionState } from "react";
import { entrar } from "./actions";

export default function Login() {
  const [estado, acao, enviando] = useActionState(entrar, {});

  return (
    <main className="grid min-h-screen place-items-center bg-stone-100 p-6">
      <form action={acao} className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-extrabold text-stone-900">Painel Hikari Do</h1>
        <label className="mt-5 block text-sm font-semibold text-stone-700" htmlFor="senha">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-stone-900 focus:border-orange-500 focus:outline-none"
        />
        {estado.erro && <p className="mt-2 text-sm font-semibold text-red-600">{estado.erro}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="mt-5 w-full rounded-md bg-orange-600 px-4 py-2.5 font-bold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
