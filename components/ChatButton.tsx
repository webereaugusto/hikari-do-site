"use client";

import { SparkIcon } from "./icons";

export const CHAT_EVENT = "hikari:abrir-chat";

/** Botão que abre o chat de IA a partir de qualquer ponto da página. */
export default function ChatButton({
  children = "Conversar com a IA",
  className = "btn btn-ghost",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(CHAT_EVENT))}>
      <SparkIcon className="h-4 w-4" />
      {children}
    </button>
  );
}
