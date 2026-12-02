import type { Metadata } from "next";
import { connection } from "next/server";
import { adminConfigurado, estaLogado } from "@/lib/adminAuth";
import { lerConfig, mascararChave } from "@/lib/chatConfig";
import { githubConfigurado } from "@/lib/github";
import { lerUsoHoje } from "@/lib/usoChat";
import Login from "./Login";
import Painel from "./Painel";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};

export const maxDuration = 60;

export default async function AdminPage() {
  await connection();
  if (!adminConfigurado()) {
    return (
      <main className="grid bg-stone-100 min-h-screen place-items-center p-6">
        <div className="max-w-md rounded-xl border border-stone-200 bg-white p-6 text-stone-700">
          <h1 className="text-xl font-extrabold text-stone-900">Painel desativado</h1>
          <p className="mt-2 text-sm leading-relaxed">
            Defina a variável <code>ADMIN_PASSWORD</code> (e <code>ADMIN_SECRET</code>) no ambiente para liberar o painel.
          </p>
        </div>
      </main>
    );
  }

  if (!(await estaLogado())) return <Login />;

  const [config, usoHoje] = await Promise.all([lerConfig({ semCache: true }), lerUsoHoje()]);
  return (
    <Painel
      chaveMascarada={mascararChave(config.openaiApiKey)}
      modelo={config.modelo}
      baseConhecimento={config.baseConhecimento}
      instrucoesExtras={config.instrucoesExtras}
      limiteDiario={config.limiteDiario}
      usoHoje={usoHoje}
      atualizadoEm={config.atualizadoEm}
      github={githubConfigurado() ? { repo: process.env.GITHUB_REPO!, branch: process.env.GITHUB_BRANCH || "main" } : null}
    />
  );
}
