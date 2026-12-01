export type Aviso = { tipo: "ok" | "erro"; texto: string; link?: string } | null;

export const campo =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-orange-500 focus:outline-none";
export const botao =
  "rounded-md bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60";
export const botaoSecundario =
  "rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60";

export function Mensagem({ aviso }: { aviso: Aviso }) {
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
