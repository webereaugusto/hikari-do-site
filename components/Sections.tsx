import { linkWhatsApp, linkWhatsAppModalidade, nomeDoLocal, site, temCurriculoCompleto } from "@/content/site";
import { lerLinksMenu } from "@/lib/linkMenu";
import { TITULO_LINKS_MENU } from "@/lib/linkMenuDados";
import { lerCadastro } from "@/lib/professores";
import ChatButton from "./ChatButton";
import Contador from "./Contador";
import CurriculoPopup from "./CurriculoPopup";
import GaleriaDanca, { type FotoGaleria } from "./GaleriaDanca";
import HeaderScroll from "./HeaderScroll";
import MenuLinks from "./MenuLinks";
import MenuNinja, { type ItemMenu } from "./MenuNinja";
import Reveal from "./Reveal";
import { WhatsAppIcon } from "./icons";

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";

function WhatsAppButton({
  tipo = "experimental",
  children,
  className = "btn btn-primary",
  href,
}: {
  tipo?: "experimental" | "visita" | "geral" | "inclusao";
  children: React.ReactNode;
  className?: string;
  href?: string;
}) {
  return (
    <a href={href ?? linkWhatsApp(tipo)} target="_blank" rel="noopener" className={className}>
      <WhatsAppIcon />
      {children}
    </a>
  );
}

function MarcaDagua({ className = "" }: { className?: string }) {
  return (
    <img
      src="/img/simbolo.webp"
      alt=""
      aria-hidden
      width={600}
      height={484}
      loading="lazy"
      className={`pointer-events-none absolute w-[28rem] max-w-[80vw] select-none ${className}`}
    />
  );
}

export async function Header() {
  const externos = (await lerLinksMenu()).map((l) => ({ href: l.url, texto: l.texto }));
  const itens: (ItemMenu & { visivel: boolean })[] = [
    { href: "#modalidades", texto: "Modalidades", visivel: site.secoes.modalidades },
    { href: "#atividades", texto: "Dança", visivel: site.secoes.atividades },
    { href: "#professores", texto: "Professores", visivel: site.secoes.professores && site.professores.length > 0 },
    { href: "#beneficios", texto: "Benefícios", visivel: site.secoes.beneficios },
    // Item sem link próprio: os links cadastrados no painel aparecem abaixo dele.
    { texto: TITULO_LINKS_MENU, filhos: externos, visivel: externos.length > 0 },
    { href: "#onde", texto: "Localização", visivel: site.secoes.onde },
    { href: "#duvidas", texto: "Dúvidas", visivel: site.secoes.faq },
  ];
  const links: ItemMenu[] = itens.filter((l) => l.visivel).map(({ visivel: _, ...l }) => l);
  return (
    <HeaderScroll>
      <div className={`${container} flex h-16 items-center justify-between gap-4`}>
        <a href="#topo" className="header-brand flex items-center gap-2.5" aria-label={`${site.nome}, voltar ao topo`}>
          <img src="/img/simbolo.webp" alt="" width={56} height={45} className="h-11 w-14 object-contain" />
          <span className="text-lg font-extrabold tracking-wide">HIKARI DO</span>
        </a>
        <nav className="header-nav hidden items-center gap-7 text-sm font-semibold lg:flex" aria-label="Seções">
          {links.map((l) =>
            l.filhos ? (
              <MenuLinks key={l.texto} titulo={l.texto} links={l.filhos} />
            ) : (
              <a key={l.href} href={l.href}>
                {l.texto}
              </a>
            ),
          )}
        </nav>
        <MenuNinja links={links} whatsapp={linkWhatsApp("experimental")} />
      </div>
    </HeaderScroll>
  );
}

export function Hero() {
  const l = site.local;
  return (
    <section id="topo" className="hero-poster relative isolate overflow-hidden">
      <picture>
        <source media="(min-width: 1024px)" srcSet="/img/hero-arte.webp" width={1672} height={941} />
        <img
          src="/img/hero-arte-mobile.webp"
          alt="Professor e aluno sorrindo durante um treino no tatame do Hikari Do"
          width={960}
          height={720}
          fetchPriority="high"
          className="hero-poster-art block aspect-[4/3] w-full object-cover lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto lg:h-full"
        />
      </picture>
      <div className="hero-poster-shade" aria-hidden />
      <div className={`${container} relative -mt-6 pb-12 lg:mt-0 lg:flex lg:min-h-[min(calc(100svh-9rem),44rem)] lg:items-center lg:py-20`}>
        <div className="hero-in max-w-[34rem] lg:max-w-[29rem] xl:max-w-[34rem]">
          <p className="flex items-center gap-4 text-sm font-extrabold tracking-[0.2em] text-hero-orange uppercase">
            {l.bairro}, {l.cidade}
            <span className="h-px w-20 bg-hero-orange" aria-hidden />
          </p>
          <h1 className="mt-4">
            <span className="font-display block text-[clamp(3.6rem,8vw,7.25rem)] leading-[0.86] font-black tracking-tight uppercase italic">
              <span className="block whitespace-nowrap text-hero-cream">O tatame</span>
              <span className="block whitespace-nowrap text-hero-orange">é pra todos.</span>
            </span>
            <span className="mt-5 block text-xl leading-snug font-extrabold text-white sm:text-2xl lg:text-xl xl:text-2xl">
              Aulas de Jiu-Jitsu, Judô, Kung Fu e Tai Chi
            </span>
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-white/80">
            E também Ballet e Jazz. Para crianças, adolescentes e adultos, de{" "}
            {site.dias.toLowerCase()}, na {nomeDoLocal()}.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:w-max sm:flex-row">
            <WhatsAppButton className="btn btn-primary !rounded-md whitespace-nowrap">Agendar aula experimental</WhatsAppButton>
            <ChatButton className="btn btn-outline !rounded-md whitespace-nowrap">Tirar dúvidas com a IA</ChatButton>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Faixa() {
  return (
    <nav className="border-b border-charcoal/15 bg-hero-cream" aria-label="Modalidades">
      <ul className={`${container} grid grid-cols-2 sm:grid-cols-4`}>
        {site.modalidades.map((m) => (
          <li
            key={m.nome}
            className="border-stone-900/20 nth-[-n+2]:border-b even:border-l sm:my-5 sm:nth-[-n+2]:border-b-0 sm:not-first:border-l"
          >
            <a
              href="#modalidades"
              className="font-display block py-4 text-center text-[clamp(1.5rem,3.2vw,2.5rem)] leading-none font-black tracking-tight text-stone-950 uppercase italic transition-colors hover:text-brand sm:py-1"
            >
              {m.nome}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Sobre() {
  return (
    <section id="sobre" className="section-paper relative overflow-hidden py-20 md:py-28" aria-labelledby="sobre-titulo">
      <div className={`${container} grid items-start gap-12 md:grid-cols-[0.85fr_1.15fr] md:gap-14`}>
        <Reveal className="relative md:sticky md:top-28">
          <span className="brush-stroke" aria-hidden />
          <img
            src="/img/sobre-familia.webp"
            alt="Professor de faixa preta sorrindo para uma aluna sentados no tatame"
            width={630}
            height={755}
            loading="lazy"
            className="relative aspect-[5/6] w-full object-cover shadow-2xl shadow-black/20"
          />
        </Reveal>
        <Reveal delay={100}>
          <p className="font-display text-sm font-extrabold tracking-[0.18em] text-brand uppercase italic">
            {site.sobre.eyebrow}
          </p>
          <h2
            id="sobre-titulo"
            className="font-display mt-3 text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.9] font-black tracking-tight text-charcoal uppercase italic"
          >
            {site.sobre.titulo} <span className="block text-brand">{site.sobre.destaque}</span>
          </h2>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-stone-800 md:text-lg">
            {site.sobre.paragrafos.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          <div className="mt-8 grid gap-8 border-t border-charcoal/80 pt-8 sm:grid-cols-3 sm:gap-0">
            {site.pilares.map((p, i) => (
              <Reveal
                key={p.nome}
                delay={i * 80}
                className="sm:px-6 sm:first:pl-0 sm:last:pr-0 sm:not-first:border-l sm:border-charcoal/70"
              >
                <h3 className="font-display text-3xl font-black tracking-tight text-charcoal uppercase italic">
                  {p.nome}
                </h3>
                <span className="mt-2 block h-1 w-12 bg-hero-orange" aria-hidden />
                <p className="mt-4 text-sm leading-relaxed text-stone-800">{p.descricao}</p>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Inclusao() {
  const inc = site.inclusao;
  return (
    <section id="inclusao" className="section-paper relative overflow-hidden py-20 md:py-28" aria-labelledby="inclusao-titulo">
      <div className={container}>
        <Reveal className="max-w-3xl">
          <p className="eyebrow">{inc.eyebrow}</p>
          <h2 id="inclusao-titulo" className="title mt-3">
            {inc.titulo} <span className="title-accent">{inc.destaque}</span>
          </h2>
          <p className="mt-5 text-base leading-relaxed text-stone-700 md:text-lg">{inc.texto}</p>
        </Reveal>
        <ul className="mt-10 grid gap-5 sm:grid-cols-3">
          {inc.itens.map((it, i) => (
            <Reveal
              as="li"
              key={it.titulo}
              delay={i * 80}
              className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
            >
              <h3 className="font-display text-xl font-black tracking-tight text-charcoal uppercase italic">
                {it.titulo}
              </h3>
              <span className="mt-2 block h-1 w-12 bg-hero-orange" aria-hidden />
              <p className="mt-4 text-sm leading-relaxed text-stone-600">{it.texto}</p>
            </Reveal>
          ))}
        </ul>
        <Reveal className="mt-8" delay={160}>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-600">{inc.nota}</p>
          <WhatsAppButton tipo="inclusao" className="btn btn-primary mt-4">
            {inc.botao}
          </WhatsAppButton>
        </Reveal>
      </div>
    </section>
  );
}

export function Galeria() {
  return (
    <section className="section-equipe relative overflow-hidden" aria-labelledby="equipe-titulo">
      <div className="equipe-painel relative z-10 px-5 pt-14 pb-10 sm:px-8 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:items-center lg:py-0">
        <Reveal>
          <h2
            id="equipe-titulo"
            className="font-display text-[clamp(2.6rem,9vw,3.6rem)] leading-[0.9] font-black tracking-[-0.01em] text-poster-cream uppercase italic lg:text-[clamp(2.4rem,4vw,4.4rem)] lg:whitespace-nowrap"
          >
            <span className="lg:block">Mais que treino:</span>{" "}
            <span className="text-poster-orange lg:block">uma equipe</span> <span className="lg:block">no tatame.</span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-poster-cream/85 lg:max-w-[min(25rem,25vw)] lg:text-[1.05rem]">
            Crianças, jovens e adultos treinando juntos, com respeito e evolução de verdade, no tatame e na dança.
          </p>
        </Reveal>
      </div>
      <div className="equipe-foto">
        <img
          src="/img/turma.webp"
          alt="Turma do Hikari Do reunida no tatame: professores, adultos e crianças de quimono com faixas de várias cores"
          width={1600}
          height={900}
          loading="lazy"
          className="block aspect-[16/9] w-full object-cover"
        />
      </div>
    </section>
  );
}

/** Faixa fotográfica da turma: foto em altura natural, pouco texto. */
export function Turma() {
  const t = site.turma;

  return (
    <section id="turma" className="section-foto-faixa relative overflow-hidden" aria-labelledby="turma-titulo">
      <img
        src={t.imagem}
        alt={t.imagemAlt}
        width={1600}
        height={900}
        loading="lazy"
        className="block h-auto w-full"
      />
      <div className="foto-faixa-shade foto-faixa-shade-esquerda" aria-hidden />
      <div className={`${container} pointer-events-none absolute inset-x-0 bottom-0 z-10 pb-10 md:inset-y-0 md:flex md:items-center md:pb-0`}>
        <Reveal className="pointer-events-auto max-w-xl md:max-w-md lg:max-w-lg">
          <p className="font-display text-sm font-extrabold tracking-[0.14em] text-poster-orange uppercase italic md:text-base">
            {t.eyebrow}
          </p>
          <h2
            id="turma-titulo"
            className="font-display mt-2 text-[clamp(2.2rem,5vw,4rem)] leading-[0.92] font-black tracking-[-0.01em] text-poster-cream uppercase italic"
          >
            Várias faixas. <span className="text-poster-orange">Um só tatame.</span>
          </h2>
          <p className="mt-3 text-sm font-medium text-poster-cream/90 md:text-base">{t.subtitulo}</p>
          <p className="absolute -left-[9999px] h-px w-px overflow-hidden">{t.texto}</p>
        </Reveal>
      </div>
    </section>
  );
}

export function Semana() {
  const dias = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  return (
    <section className="section-semana relative overflow-hidden" aria-labelledby="semana-titulo">
      <MarcaDagua className="-bottom-16 -left-20 w-[20rem] opacity-15 mix-blend-multiply" />
      <div className={`${container} relative grid items-center md:grid-cols-[1.1fr_1fr] md:gap-10`}>
        <Reveal className="pt-16 pb-12 md:py-24">
          <p className="font-display text-base font-extrabold tracking-[0.12em] text-hero-cream uppercase italic md:text-lg">
            Aulas a semana toda
          </p>
          <h2
            id="semana-titulo"
            className="font-display mt-2 text-[clamp(3rem,6vw,5rem)] leading-[0.88] font-black tracking-[-0.01em] text-hero-cream uppercase italic"
          >
            <span className="block">De segunda</span> <span className="block">a sábado,</span>{" "}
            <span className="mt-1 block text-[0.68em] text-charcoal">sempre tem treino.</span>
          </h2>
          <p className="mt-6 max-w-[26rem] text-base leading-relaxed font-medium text-white md:text-lg">
            Turmas em horários diferentes ao longo da semana. Escolha os dias que cabem na sua rotina, combine
            modalidades e, no sábado, traga a família para treinar junto.
          </p>
          <WhatsAppButton tipo="geral" className="semana-cta mt-8">
            Pedir a grade de horários pelo nosso WhatsApp
          </WhatsAppButton>
        </Reveal>

        <div className="semana-grade-area -mx-5 px-5 pt-20 pb-16 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 md:py-24">
          <ul className="semana-grade grid grid-cols-3" aria-label="Dias com aula">
            {dias.map((d) => (
              <li key={d} className="semana-dia">
                <span className="font-display relative block text-[clamp(2.1rem,9vw,3.6rem)] leading-none font-black text-hero-cream uppercase italic md:text-[clamp(2.2rem,4.2vw,3.6rem)]">
                  <span className="semana-traco" aria-hidden />
                  {d}
                </span>
                <span className="font-display mt-1 block text-[0.8rem] font-extrabold tracking-[0.06em] text-hero-cream uppercase italic sm:text-base">
                  Tem aula
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export async function Professores() {
  const t = site.professoresTexto;
  const { itens, colunas } = await lerCadastro();
  if (itens.length === 0) return null;
  const caixa = colunas >= 5 ? "mx-auto w-full max-w-7xl px-5 sm:px-8" : container;
  return (
    <section id="professores" className="section-professores relative overflow-hidden" aria-labelledby="professores-titulo">
      <div className={`${caixa} relative pt-28 pb-20 md:pt-32 md:pb-28`}>
        <Reveal className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-end md:gap-10">
          <div>
            <p className="font-display text-base font-extrabold tracking-[0.12em] text-poster-orange uppercase italic md:text-lg">
              {t.eyebrow}
            </p>
            <h2
              id="professores-titulo"
              className="font-display mt-2 text-[clamp(2.6rem,4.6vw,4rem)] leading-[0.88] font-black tracking-[-0.01em] text-hero-cream uppercase italic"
            >
              <span className="block">{t.titulo}</span>{" "}
              <span className="block text-poster-orange">{t.destaque}</span>
            </h2>
          </div>
          <p className="max-w-[26rem] text-base leading-relaxed font-medium text-hero-cream/85 md:justify-self-end md:text-lg">
            {t.texto}
          </p>
        </Reveal>

        <ul className={`professores-grade professores-cols-${colunas} mt-12 md:mt-16`}>
          {itens.map((p, i) => (
            <Reveal as="li" key={p.id} delay={i * 90} className="professor-card">
              <div className="professor-foto">
                <img
                  src={p.foto}
                  alt={`${p.nome}, ${p.titulo}, professor do ${site.nome}`}
                  width={600}
                  height={600}
                  loading="lazy"
                />
              </div>
              <div className="flex flex-1 flex-col p-5 lg:p-6">
                <h3 className="font-display relative text-[clamp(1.55rem,2.4vw,2rem)] leading-[0.95] font-black text-hero-cream uppercase italic">
                  <span className="semana-traco" aria-hidden />
                  {p.nome}
                </h3>
                {p.titulo && (
                  <p className="font-display mt-2 text-[clamp(0.85rem,1.4vw,1rem)] font-extrabold tracking-[0.04em] text-poster-orange uppercase italic">
                    {p.titulo}
                  </p>
                )}
                <p className="mt-3 text-sm leading-relaxed text-hero-cream/80">{p.curriculo}</p>
                {temCurriculoCompleto(p) && <CurriculoPopup professor={p} />}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Atividades coletivas de dança e fitness (sem foto: cards tipográficos). */
export function AtividadesColetivas() {
  const lista = site.atividadesColetivas;
  if (lista.length === 0) return null;
  return (
    <section id="atividades" className="section-paper relative overflow-hidden py-20 md:py-28" aria-labelledby="atividades-titulo">
      <MarcaDagua className="-top-10 -right-24 w-[22rem] opacity-10 mix-blend-multiply" />
      <div className={`${container} relative`}>
        <Reveal className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-end md:gap-10">
          <div>
            <p className="font-display text-base font-black tracking-[0.08em] text-poster-orange uppercase italic">
              Atividades coletivas
            </p>
            <h2
              id="atividades-titulo"
              className="font-display mt-1 text-[clamp(2.6rem,6.5vw,4.75rem)] leading-[0.9] font-black tracking-tight text-charcoal uppercase italic"
            >
              Tem dança <span className="block text-poster-orange">também.</span>
            </h2>
          </div>
          <p className="max-w-[26rem] text-base leading-relaxed font-medium text-stone-800 md:justify-self-end md:text-lg">
            Ballet e Jazz com professora capacitada na metodologia Vaganova e grupo de competição premiado, para crianças,
            jovens e adultos que querem se expressar com técnica e presença.
          </p>
        </Reveal>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 md:mt-16">
          {lista.map((m, i) => (
            <Reveal
              as="li"
              key={m.nome}
              delay={i * 80}
              className="card-lift flex flex-col border-t-4 border-poster-orange bg-white p-6 shadow-lg shadow-black/5"
            >
              <span className="font-display text-sm font-black text-charcoal/40 italic" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display mt-1 text-[clamp(2rem,3vw,2.6rem)] leading-none font-black tracking-tight text-charcoal uppercase italic">
                {m.nome}
              </h3>
              {m.foco && <p className="mt-3 text-sm font-bold text-poster-orange">{m.foco}</p>}
              <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-700">{m.descricao}</p>
              {m.tags && (
                <p className="mt-4 text-[0.68rem] font-extrabold tracking-[0.12em] text-charcoal/70 uppercase">
                  {m.tags.join("  /  ")}
                </p>
              )}
              <a
                href={linkWhatsAppModalidade(m.nome)}
                target="_blank"
                rel="noopener"
                className="mt-5 inline-flex items-center gap-2 text-sm font-extrabold text-charcoal underline decoration-poster-orange decoration-2 underline-offset-4 hover:text-poster-orange"
              >
                Quero experimentar →
              </a>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mt-14 md:mt-16">
          <GaleriaDanca fotos={FOTOS_DANCA} titulo="No palco" legenda="Apresentações das turmas de Ballet e Jazz" />
        </Reveal>
      </div>
    </section>
  );
}

const FOTOS_DANCA: FotoGaleria[] = [
  { src: "/img/danca/danca-3.webp", largura: 960, altura: 1200, alt: "Crianças e adolescentes em figurinos coloridos durante apresentação no palco" },
  { src: "/img/danca/danca-1.webp", largura: 1176, altura: 1200, alt: "Aluna de ballet sentada no palco, lendo um livreto em cenário de cogumelos coloridos" },
  { src: "/img/danca/danca-2.webp", largura: 909, altura: 1200, alt: "Atriz em figurino rosa segurando uma vassoura diante de um cenário de floresta" },
  { src: "/img/danca/danca-4.webp", largura: 675, altura: 1200, alt: "Apresentação de dança no palco, com duas bailarinas e artistas em tecidos suspensos" },
  { src: "/img/danca/danca-5.webp", largura: 554, altura: 1200, alt: "Aluna de figurino rosa em apresentação de palco, com cenário de cogumelos ao fundo" },
];

export function Depoimentos() {
  const p = site.provaSocial;
  return (
    <section id="depoimentos" className="section-paper py-16 md:py-24" aria-labelledby="depoimentos-titulo">
      <div className={container}>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <p className="font-display text-sm font-extrabold tracking-[0.14em] text-poster-orange uppercase italic md:text-base">
              Depoimentos
            </p>
            <h2
              id="depoimentos-titulo"
              className="font-display mt-2 text-[clamp(2.3rem,5.6vw,4.6rem)] leading-[0.9] font-black tracking-[-0.01em] text-charcoal uppercase italic"
            >
              Quem treina, <span className="block text-poster-orange">recomenda.</span>
            </h2>
          </Reveal>
          <div>
            <p className="text-lg leading-none tracking-[0.18em] text-poster-orange" aria-hidden>
              ★★★★★
            </p>
            <div className="mt-2 flex items-start">
              <div className="pr-5 sm:pr-7">
                <p className="font-display text-[clamp(2.2rem,4vw,2.8rem)] leading-none font-black text-charcoal italic">
                  <Contador valor={4.9} decimais={1} />
                </p>
                <p className="mt-1.5 text-sm font-semibold text-charcoal/70">{p.avaliacoes}</p>
              </div>
              <div className="border-l border-charcoal/30 pl-5 sm:pl-7">
                <p className="font-display text-[clamp(2.2rem,4vw,2.8rem)] leading-none font-black text-poster-orange italic">
                  <Contador valor={200} prefixo="+" />
                </p>
                <p className="mt-1.5 max-w-[11rem] text-sm leading-snug font-semibold text-charcoal/70">
                  alunos treinando com a gente
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="carousel carousel-depoimentos mt-10 gap-5 md:mt-12">
          {p.depoimentos.map((d, i) => (
            <Reveal key={d.nome} as="figure" delay={i * 70} className="depoimento-card card-lift flex flex-col">
              <p className="text-base leading-none tracking-[0.22em] text-poster-orange" aria-label="5 estrelas">
                ★★★★★
              </p>
              <blockquote className="mt-4 flex-1 text-base leading-relaxed font-medium text-charcoal/85">
                “{d.texto}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-charcoal/20 pt-4">
                <span className="depoimento-inicial" aria-hidden>
                  {d.nome.charAt(0)}
                </span>
                <span>
                  <strong className="font-display block text-xl leading-none font-extrabold tracking-tight text-charcoal uppercase italic">
                    {d.nome}
                  </strong>
                  <span className="mt-1 block text-sm text-charcoal/65">{d.detalhe}</span>
                </span>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Experimental() {
  const e = site.experimental;
  return (
    <section
      id="experimental"
      className="section-experimental relative overflow-hidden py-16 md:py-24"
      aria-labelledby="experimental-titulo"
    >
      <div className={`${container} relative z-10`}>
        <Reveal>
          <p className="font-display text-lg font-extrabold tracking-[0.03em] text-poster-orange uppercase italic">
            Aula experimental
          </p>
          <h2
            id="experimental-titulo"
            className="font-display mt-1 max-w-[52rem] text-[clamp(2.7rem,7.4vw,6rem)] leading-[0.88] font-black tracking-[-0.01em] text-[#141311] uppercase italic"
          >
            Sua primeira aula&nbsp;é <span className="block text-poster-orange">experimental.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed font-medium text-[#141311]/85 md:text-lg">{e.texto}</p>
        </Reveal>

        <ol className="experimental-passos mt-10 grid gap-8 md:mt-12 md:grid-cols-3 md:gap-0">
          {e.passos.map((p, i) => (
            <Reveal key={p.titulo} as="li" delay={i * 90} className="experimental-passo">
              <span className="experimental-numero" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display mt-3 text-[clamp(1.7rem,2.6vw,2.2rem)] leading-none font-black text-[#141311] uppercase italic">
                {p.titulo}
              </h3>
              <p className="mt-3 max-w-[19rem] leading-relaxed text-[#141311]/85">{p.texto}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-12" delay={200}>
          <WhatsAppButton className="experimental-btn experimental-btn-principal">
            Agendar minha aula experimental
          </WhatsAppButton>
          <WhatsAppButton tipo="visita" className="experimental-btn experimental-btn-contorno">
            Prefiro agendar uma visita
          </WhatsAppButton>
        </Reveal>
      </div>
    </section>
  );
}

export function Regiao() {
  const r = site.regiao;

  return (
    <section id="regiao" className="section-foto-faixa relative overflow-hidden" aria-labelledby="regiao-titulo">
      <img
        src={r.imagem}
        alt={r.imagemAlt}
        width={1400}
        height={552}
        loading="lazy"
        className="block aspect-[4/3] h-auto w-full object-cover object-[68%_30%] md:aspect-[16/9] md:object-[60%_30%] lg:aspect-[5/2] lg:object-[center_28%]"
      />
      <div className="foto-faixa-shade foto-faixa-shade-base hidden lg:block" aria-hidden />
      {/* Celular e tablet: texto abaixo da foto. No computador: no rodapé da foto, abaixo dos rostos dos professores. */}
      <div className={`${container} relative z-10 lg:pointer-events-none lg:absolute lg:inset-0 lg:flex lg:items-end`}>
        <Reveal className="max-w-3xl py-8 md:py-10 lg:pointer-events-auto lg:pt-0 lg:pb-14">
          <p className="font-display text-sm font-extrabold tracking-[0.14em] text-poster-orange uppercase italic md:text-base">
            {r.eyebrow}
          </p>
          <h2
            id="regiao-titulo"
            className="font-display mt-2 text-[clamp(2rem,4.6vw,3.6rem)] leading-[0.95] font-black tracking-[-0.01em] text-poster-cream uppercase italic"
          >
            Agora que você já nos conhece,{" "}
            <span className="text-poster-orange">vem treinar com a gente.</span>
          </h2>
          <p className="mt-3 text-sm font-medium text-poster-cream/90 md:text-base">{r.subtitulo}</p>
          <p className="absolute -left-[9999px] h-px w-px overflow-hidden">{r.texto}</p>
        </Reveal>
      </div>
    </section>
  );
}

export function Onde() {
  const l = site.local;
  return (
    <section id="onde" className="bg-white py-16 md:py-24" aria-labelledby="onde-titulo">
      <div className={`${container} grid items-center gap-10 md:grid-cols-2`}>
        <div>
          <Reveal>
            <p className="eyebrow">Fácil acesso</p>
            <h2 id="onde-titulo" className="title mt-3">
              Na {l.espaco} do <span className="title-accent">{l.bairro}</span>.
            </h2>
            <address className="mt-5 text-lg leading-relaxed text-stone-600 not-italic">
              {l.rua}, {l.bairro}, {l.cidade}/{l.estado}, CEP {l.cep}
            </address>
          </Reveal>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {site.acesso.map((a, i) => (
              <Reveal key={a.titulo} as="li" delay={i * 70} className="border-l-4 border-brand pl-4">
                <h3 className="font-extrabold">{a.titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{a.texto}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-8 flex flex-col gap-3 sm:flex-row" delay={200}>
            <a href={l.mapaLink} target="_blank" rel="noopener" className="btn btn-primary">
              Como chegar
            </a>
            <WhatsAppButton tipo="visita" className="btn btn-ghost">
              Agendar uma visita
            </WhatsAppButton>
          </Reveal>
        </div>
        <Reveal delay={120} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <iframe
            title={`Mapa da ${nomeDoLocal()}`}
            src={l.mapaEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-80 w-full border-0 md:h-[26rem]"
          />
        </Reveal>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="duvidas" className="bg-soft py-16 md:py-24" aria-labelledby="duvidas-titulo">
      <div className={`${container} max-w-3xl`}>
        <Reveal>
          <p className="eyebrow">Dúvidas</p>
          <h2 id="duvidas-titulo" className="title mt-3">
            Perguntas <span className="title-accent">frequentes</span>
          </h2>
        </Reveal>
        <Reveal delay={80} className="faq mt-8 border-t border-stone-200">
          {site.faq.map((f) => (
            <details key={f.pergunta}>
              <summary>{f.pergunta}</summary>
              <p>{f.resposta}</p>
            </details>
          ))}
        </Reveal>
        <Reveal className="mt-8" delay={120}>
          <ChatButton>Perguntar para a IA</ChatButton>
        </Reveal>
      </div>
    </section>
  );
}

export function Chamada() {
  return (
    <section className="section-chamada relative overflow-hidden" aria-labelledby="chamada-titulo">
      <span className="chamada-faixa" aria-hidden />
      <span className="chamada-fundo" aria-hidden />
      <div className="chamada-conteudo relative z-10 px-5 pt-16 pb-12 sm:px-8 lg:py-24">
        <Reveal className="w-full">
          <p className="flex items-center gap-3">
            <img src="/img/simbolo.webp" alt="" width={600} height={484} loading="lazy" className="h-11 w-auto" />
            <span className="text-xl font-extrabold tracking-tight text-poster-cream">HIKARI DO</span>
          </p>
          <h2
            id="chamada-titulo"
            className="font-display mt-6 text-[clamp(2.7rem,9.5vw,4rem)] leading-[0.9] font-black tracking-[-0.01em] text-poster-cream uppercase italic lg:text-[clamp(3rem,4.7vw,5.2rem)] lg:whitespace-nowrap"
          >
            <span className="lg:block">Sua primeira aula</span> <span className="lg:block">está a uma</span>{" "}
            <span className="text-poster-orange lg:block">mensagem.</span>
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-poster-cream/85 md:text-lg">
            Escolha a modalidade, agende a aula experimental e venha treinar no {site.nome}.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <WhatsAppButton className="chamada-btn chamada-btn-principal">Agendar aula experimental</WhatsAppButton>
            <ChatButton className="chamada-btn chamada-btn-contorno">Conversar com a IA</ChatButton>
          </div>
        </Reveal>
      </div>
      <figure className="chamada-foto">
        <img
          src="/img/turma.webp"
          alt="Turma do Hikari Do reunida no tatame, com professores, adultos e crianças"
          width={1600}
          height={900}
          loading="lazy"
          className="block aspect-[16/9] w-full object-cover lg:aspect-auto lg:h-full"
        />
      </figure>
    </section>
  );
}

export function Footer() {
  const l = site.local;
  return (
    <footer className="section-chamada border-t border-poster-cream/25 pt-8 pb-32 text-sm text-poster-cream/75 md:pb-28">
      <div className={`${container} flex flex-col gap-5 md:flex-row md:items-center md:justify-between`}>
        <div className="flex items-center gap-4">
          <img src="/img/logo-claro.webp" alt="" width={800} height={732} loading="lazy" className="h-14 w-auto" />
          <p className="leading-relaxed">
            <strong className="text-base text-poster-cream">{site.nome}</strong>
            <br />
            {nomeDoLocal()} · {l.rua}, {l.bairro}, {l.cidade}/{l.estado}
          </p>
        </div>
        <p className="flex flex-wrap gap-x-8 gap-y-2">
          <a
            href={linkWhatsApp("geral")}
            target="_blank"
            rel="noopener"
            className="underline-offset-4 hover:text-poster-cream hover:underline"
          >
            WhatsApp {site.whatsapp.exibicao}
          </a>
          <a href="/llms.txt" className="underline-offset-4 hover:text-poster-cream hover:underline">
            llms.txt
          </a>
        </p>
      </div>
    </footer>
  );
}