// Gera as versões otimizadas do logo em public/ e app/.
// Uso: node scripts/assets.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const root = process.cwd();
const logo = path.join(root, "WhatsApp Image 2026-11-27 at 10.58.14.jpeg");
const generated = path.join(
  os.homedir(),
  ".cursor",
  "projects",
  "f-megacubbo-hikari-SITE-DE-IA",
  "assets",
);

await mkdir(path.join(root, "public", "img"), { recursive: true });

// Fotos geradas por IA (trocáveis por fotos reais depois, mantendo o mesmo nome).
// Retrato das modalidades e do instrutor em 3:4; cenas largas em 16:9.
const fotos = [
  { nome: "hero", largura: 1600 },
  { nome: "turma", largura: 1600 },
  { nome: "sobre", largura: 900 },
  { nome: "clube", largura: 1400 },
  { nome: "kids", largura: 1000 },
  { nome: "beneficio-adultos", largura: 1000 },
  { nome: "beneficio-mulheres", largura: 1000 },
  { nome: "jiu-jitsu", largura: 800 },
  { nome: "judo", largura: 800 },
  { nome: "kung-fu", largura: 800 },
  { nome: "muay-thai", largura: 800 },
];

for (const { nome, largura } of fotos) {
  await sharp(path.join(generated, `${nome}.jpg`))
    .resize({ width: largura })
    .webp({ quality: 74 })
    .toFile(path.join(root, "public", "img", `${nome}.webp`));
}

// Arte da hero: versão larga (desktop) e recorte 4:3 com os dois rostos (celular).
const arteHero = path.join(root, "Treino marcial ao sol nascente.png");
await sharp(arteHero).resize({ width: 1672 }).webp({ quality: 78 }).toFile(path.join(root, "public", "img", "hero-arte.webp"));
await sharp(arteHero)
  .extract({ left: 720, top: 60, width: 952, height: 714 })
  .resize({ width: 960 })
  .webp({ quality: 78 })
  .toFile(path.join(root, "public", "img", "hero-arte-mobile.webp"));

// Foto da seção Sobre, recortada da arte "Artes marciais para toda a família".
await sharp(path.join(root, "Artes marciais para toda a família.png"))
  .extract({ left: 72, top: 58, width: 630, height: 755 })
  .webp({ quality: 78 })
  .toFile(path.join(root, "public", "img", "sobre-familia.webp"));

// Foto real dos professores (seção Região / SEO local).
await sharp(path.join(root, "Jiu-jitsu sob o sol vermelho.png"))
  .resize({ width: 1400 })
  .webp({ quality: 80 })
  .toFile(path.join(root, "public", "img", "professores.webp"));

// Turma sob o sol (faixa fotográfica).
await sharp(path.join(root, "Sete atletas sob o sol nascente.png"))
  .resize({ width: 1600 })
  .webp({ quality: 82 })
  .toFile(path.join(root, "public", "img", "atletas-sol.webp"));

// Versões com fundo transparente: o branco do JPEG vira alfa (com borda suave).
// "logo-claro" pinta o texto preto de branco para uso sobre fundos escuros e laranja.
const { data, info } = await sharp(logo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const fimDoTriangulo = Math.round(info.height * 0.84);
const transparente = Buffer.from(data);
const claro = Buffer.from(data);
for (let i = 0; i < data.length; i += 4) {
  const menor = Math.min(data[i], data[i + 1], data[i + 2]);
  const alfa = menor > 240 ? 0 : menor > 200 ? Math.round(((240 - menor) / 40) * 255) : 255;
  transparente[i + 3] = alfa;
  claro[i + 3] = alfa;
  const linha = Math.floor(i / 4 / info.width);
  const maior = Math.max(data[i], data[i + 1], data[i + 2]);
  if (linha > fimDoTriangulo && maior < 120) {
    claro[i] = claro[i + 1] = claro[i + 2] = 255;
  }
}
const raw = { raw: { width: info.width, height: info.height, channels: 4 } };
await sharp(transparente, raw)
  .trim()
  .resize({ width: 800 })
  .webp({ quality: 86 })
  .toFile(path.join(root, "public", "img", "logo.webp"));
await sharp(claro, raw)
  .trim()
  .resize({ width: 800 })
  .webp({ quality: 86 })
  .toFile(path.join(root, "public", "img", "logo-claro.webp"));
const triangulo = await sharp(transparente, raw)
  .extract({ left: 0, top: 0, width: info.width, height: fimDoTriangulo })
  .png()
  .toBuffer();
await sharp(triangulo)
  .trim()
  .resize({ width: 600 })
  .webp({ quality: 86 })
  .toFile(path.join(root, "public", "img", "simbolo.webp"));

await sharp(logo).resize(512, 512, { fit: "cover" }).png().toFile(path.join(root, "app", "icon.png"));

await sharp(logo)
  .resize(180, 180, { fit: "cover" })
  .png()
  .toFile(path.join(root, "app", "apple-icon.png"));

// Imagem de compartilhamento 1200x630: arte da hero + logo + slogan.
const fundoOg = await sharp(arteHero)
  .resize({ width: 1200, height: 630, fit: "cover", position: "centre" })
  .modulate({ brightness: 0.72 })
  .toBuffer();
const simboloOg = await sharp(path.join(root, "public", "img", "simbolo.webp"))
  .resize({ height: 88 })
  .png()
  .toBuffer();
const textoOg = Buffer.from(`
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#141311" stop-opacity="0.88"/>
      <stop offset="55%" stop-color="#141311" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#141311" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <text x="72" y="250" fill="#F4E9D5" font-family="Arial Black, Arial, sans-serif" font-size="34" font-weight="800" letter-spacing="4">HIKARI DO</text>
  <text x="72" y="340" fill="#F4E9D5" font-family="Arial Black, Arial, sans-serif" font-size="64" font-weight="900" font-style="italic">O TATAME</text>
  <text x="72" y="410" fill="#D82E08" font-family="Arial Black, Arial, sans-serif" font-size="64" font-weight="900" font-style="italic">É PRA TODOS.</text>
  <text x="72" y="480" fill="#F4E9D5" font-family="Arial, sans-serif" font-size="26" opacity="0.9">Jiu-Jitsu · Judô · Kung Fu · Muay Thai · Sousas, Campinas</text>
</svg>
`);
await sharp(fundoOg)
  .composite([
    { input: textoOg, top: 0, left: 0 },
    { input: simboloOg, top: 72, left: 72 },
  ])
  .jpeg({ quality: 88 })
  .toFile(path.join(root, "public", "og.jpg"));

console.log("Imagens geradas em public/ e app/.");
