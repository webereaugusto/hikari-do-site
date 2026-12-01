import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Knewave, Manrope } from "next/font/google";
import { dadosEstruturados, site, urlDoSite } from "@/content/site";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-barlow",
  display: "swap",
});

const brush = Knewave({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-brush",
  display: "swap",
});

const titulo = `Aulas de Jiu-Jitsu, Judô, Kung Fu e Muay Thai em Campinas/SP | ${site.nome}`;
const base = urlDoSite();

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: {
    default: titulo,
    template: `%s | ${site.nome}`,
  },
  description: site.descricao,
  applicationName: site.nome,
  authors: [{ name: site.nome, url: base }],
  creator: site.nome,
  publisher: site.nome,
  category: "sports",
  keywords: [
    "Hikari Do",
    "artes marciais Campinas",
    "Jiu-Jitsu Campinas",
    "Judô Campinas",
    "Kung Fu Campinas",
    "Muay Thai Campinas",
    "Jiu-Jitsu Sousas",
    "artes marciais Sousas",
    "artes marciais Joaquim Egídio",
    "Jiu-Jitsu Valinhos",
    "artes marciais Vinhedo",
    "artes marciais Paulínia",
    "defesa pessoal Campinas",
    "aula experimental artes marciais",
    "Clube Cultura",
    "Campinas SP",
    "Sousas",
    "Joaquim Egídio",
    "Valinhos",
    "Vinhedo",
    "Paulínia",
    ...site.temasPratica,
  ],
  alternates: {
    canonical: "/",
    languages: { "pt-BR": "/" },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: site.nome,
    title: titulo,
    description: site.descricao,
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: `${site.nome}: aulas de artes marciais em ${site.local.bairro}, ${site.local.cidade}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: titulo,
    description: site.descricao,
    images: ["/og.jpg"],
  },
  other: {
    "geo.region": "BR-SP",
    "geo.placename": `Sousas e Joaquim Egídio, Campinas, SP`,
    "geo.position": `${site.local.latitude};${site.local.longitude}`,
    ICBM: `${site.local.latitude}, ${site.local.longitude}`,
  },
};

export const viewport: Viewport = {
  themeColor: "#141311",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = dadosEstruturados();

  return (
    <html lang="pt-BR" className={`${manrope.variable} ${barlow.variable} ${brush.variable}`}>
      <head>
        <link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
