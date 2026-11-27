import { resumoEmTexto, urlDoSite } from "@/content/site";

export const dynamic = "force-static";

// Resumo da escola em texto simples, no formato que assistentes de IA leem (llmstxt.org).
export function GET() {
  const base = urlDoSite();
  const corpo = `${resumoEmTexto()}

## Links
- [Site](${base}/): página principal com todas as informações
- [llms.txt](${base}/llms.txt): este resumo
`;
  return new Response(corpo, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
