import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.nome} — Artes marciais e dança no Jardim Garcia, Campinas`,
    short_name: site.nome,
    description: site.descricao,
    start_url: "/",
    display: "standalone",
    background_color: "#F4E9D5",
    theme_color: "#141311",
    lang: "pt-BR",
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
