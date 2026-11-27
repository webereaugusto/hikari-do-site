import type { MetadataRoute } from "next";
import { site, urlDoSite } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = urlDoSite();
  const imagens = [
    `${base}/og.jpg`,
    `${base}/img/hero-arte.webp`,
    `${base}/img/turma.webp`,
    `${base}/img/professores.webp`,
    `${base}/img/atletas-sol.webp`,
    `${base}/img/clube.webp`,
    ...site.modalidades.map((m) => (m.imagem ? `${base}${m.imagem}` : null)).filter((u): u is string => Boolean(u)),
  ];

  return [
    {
      url: `${base}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
      images: imagens,
    },
  ];
}
