// Todo o conteúdo do site fica neste arquivo.
// A página, o chat de IA e o /llms.txt leem daqui: mudou aqui, mudou em tudo.

import listaProfessores from "./professores.json";

export type Modalidade = {
  nome: string;
  descricao: string;
  /** Ex.: "A partir de 7 anos". Deixe vazio se não souber. */
  publico?: string;
  /** Ex.: "Seg e qua, 19h". Deixe vazio se não souber. */
  horarios?: string;
  /** Caminho de uma imagem em public/img. Troque por foto real mantendo o nome. */
  imagem?: string;
  /** Tags esportivas curtas para o accordion. */
  tags?: string[];
  /** Frase curta de foco da modalidade. */
  foco?: string;
};

/** Editado pela aba "Professores" do painel (/admin), que grava content/professores.json. */
export type Professor = {
  id: string;
  nome: string;
  /** Linha curta, ex.: "Faixa preta 3º grau · Jiu-Jitsu". */
  titulo: string;
  curriculo: string;
  /** Caminho em public/img/professores. */
  foto: string;
};

export const LIMITES_PROFESSOR = { nome: 60, titulo: 80, curriculo: 320 };
export const COLUNAS_PROFESSORES = [2, 3, 4, 5] as const;
export type ColunasProfessores = (typeof COLUNAS_PROFESSORES)[number];

export type CadastroProfessores = {
  colunas: ColunasProfessores;
  itens: Professor[];
};

export function normalizarColunasProfessores(valor: unknown): ColunasProfessores {
  const n = Number(valor);
  return (COLUNAS_PROFESSORES as readonly number[]).includes(n) ? (n as ColunasProfessores) : 4;
}

export function lerCadastroProfessores(dados: unknown): CadastroProfessores {
  if (Array.isArray(dados)) {
    return { colunas: 4, itens: dados as Professor[] };
  }
  const obj = dados as { colunas?: unknown; itens?: Professor[] } | null;
  return {
    colunas: normalizarColunasProfessores(obj?.colunas),
    itens: Array.isArray(obj?.itens) ? obj.itens : [],
  };
}

export type Plano = {
  nome: string;
  preco: string;
  detalhe?: string;
};

const whatsappNumero = "5519994858647";

export const site = {
  nome: "Hikari Do",
  atividade: "Escola de artes marciais",
  descricao:
    "Jiu-Jitsu, Judô, Kung Fu e Muay Thai em Campinas/SP — Sousas e Joaquim Egídio. Treinos no Clube Cultura, de segunda a sábado, com aula experimental.",

  whatsapp: {
    numero: whatsappNumero,
    exibicao: "(19) 99485-8647",
  },

  // Perfis oficiais. Preencha google e facebook quando existirem.
  perfis: {
    instagram: "https://www.instagram.com/fagianibjj/",
    google: "",
    facebook: "",
  },

  // Seções visíveis na página. Troque para false para ocultar uma seção.
  secoes: {
    sobre: true,
    modalidades: true,
    semana: true,
    professores: true,
    beneficios: true,
    clube: true,
    depoimentos: true,
    galeria: true,
    turma: true,
    experimental: true,
    onde: true,
    quiz: true,
    faq: true,
    chamada: true,
    regiao: true,
  },

  // Região atendida (SEO local e schema areaServed).
  regiao: {
    cidade: "Campinas",
    estado: "SP",
    distritos: ["Sousas", "Joaquim Egídio"],
    proximos: ["Valinhos", "Vinhedo", "Paulínia", "Jaguariúna"],
    eyebrow: "Obrigado pela visita",
    titulo: "Agora que você já nos conhece, vem treinar com a gente.",
    subtitulo: "A aula experimental é o próximo passo! Venha nos conhecer!",
    texto:
      "A Hikari Do fica em Sousas, dentro do Clube Cultura, com fácil acesso para quem mora em Campinas, Joaquim Egídio, Valinhos, Vinhedo, Paulínia e cidades vizinhas. Professores e alunos no tatame, de verdade.",
    imagem: "/img/professores.webp",
    imagemAlt:
      "Professores de faixa preta e aluno do Hikari Do com certificado, após graduação de Jiu-Jitsu em Sousas, Campinas",
  },

  // Faixa fotográfica da turma (todas as idades e faixas).
  turma: {
    eyebrow: "Nossa turma",
    titulo: "Várias faixas. Um só tatame.",
    subtitulo: "Crianças, jovens e adultos · do iniciante ao avançado",
    texto:
      "No Hikari Do treinam juntos crianças, jovens e adultos, com faixas de várias cores e evolução de verdade no tatame, em Sousas, Campinas.",
    imagem: "/img/atletas-sol.webp",
    imagemAlt:
      "Turma do Hikari Do com quimonos brancos e azuis e faixas de várias cores, reunida sob o sol do logo da escola",
  },

  local: {
    clube: "Clube Cultura",
    rua: "Rod. Heitor Penteado, Km 6",
    bairro: "Sousas",
    cidade: "Campinas",
    estado: "SP",
    cep: "13092-543",
    latitude: -22.892078,
    longitude: -46.994507,
    observacao: "Estacionamento no local.",
    mapaLink: "https://www.google.com/maps/search/?api=1&query=Clube+Cultura+Sousas+Campinas",
    mapaEmbed: "https://www.google.com/maps?q=Clube+Cultura,+Sousas,+Campinas&hl=pt-BR&output=embed",
  },

  dias: "Segunda a sábado",

  // Temas ligados à prática das modalidades (SEO + knowsAbout).
  temasPratica: [
    "artes marciais",
    "defesa pessoal",
    "condicionamento físico",
    "disciplina",
    "autoconfiança",
    "treino infantil",
    "aula experimental",
    "tatame",
  ],

  // Modalidades da escola. Adicione "publico" e "horarios" quando a grade fechar.
  // Para trocar a foto, substitua o arquivo em public/img mantendo o mesmo nome.
  modalidades: [
    {
      nome: "Jiu-Jitsu",
      descricao:
        "Técnica de solo, alavancas e estratégia. Ótimo para defesa pessoal, condicionamento e autoconfiança, para todas as idades.",
      imagem: "/img/jiu-jitsu.webp",
      tags: ["Solo", "Defesa pessoal", "Todas as idades"],
      foco: "Controle, estratégia e confiança no chão.",
    },
    {
      nome: "Judô",
      descricao:
        "Projeções, quedas e muito equilíbrio. Esporte olímpico excelente para crianças desenvolverem coordenação e disciplina.",
      imagem: "/img/judo.webp",
      tags: ["Olímpico", "Equilíbrio", "Kids"],
      foco: "Quedas, postura e disciplina desde cedo.",
    },
    {
      nome: "Kung Fu",
      descricao:
        "Golpes, bases e movimentos fluidos. Trabalha coordenação, flexibilidade e foco, do iniciante ao avançado.",
      imagem: "/img/kung-fu.webp",
      tags: ["Coordenação", "Flexibilidade", "Foco"],
      foco: "Fluidez, bases firmes e mente presente.",
    },
    {
      nome: "Muay Thai",
      descricao:
        "Socos, chutes, joelhadas e cotoveladas. Um dos treinos que mais queimam calorias e ensinam defesa pessoal.",
      imagem: "/img/muay-thai.webp",
      tags: ["Condicionamento", "Queima calórica", "Defesa"],
      foco: "Energia alta, fôlego e defesa pessoal.",
    },
  ] as Modalidade[],

  // Cabeçalho da seção. A lista e as colunas são gerenciadas no painel (/admin).
  professoresTexto: {
    eyebrow: "Quem te ensina",
    titulo: "Professores de verdade,",
    destaque: "no tatame com você.",
    texto:
      "Faixas pretas e instrutores graduados que acompanham cada aluno de perto, do primeiro treino à próxima faixa.",
  },
  ...(() => {
    const cadastro = lerCadastroProfessores(listaProfessores);
    return { professores: cadastro.itens, professoresColunas: cadastro.colunas };
  })(),

  // Preencha com os planos e valores. Enquanto estiver vazio,
  // o site e o chat respondem "consulte no WhatsApp".
  planos: [] as Plano[],

  pilares: [
    {
      nome: "Técnica",
      descricao: "Fundamentos bem ensinados e repetidos com atenção, até virarem naturais.",
    },
    {
      nome: "Disciplina",
      descricao: "Constância acima de intensidade. Treinar com hora marcada muda o resto da semana.",
    },
    {
      nome: "Respeito",
      descricao: "Ao professor, ao colega e a si mesmo. É o que se leva do tatame para a vida.",
    },
  ],

  sobre:
    "No Hikari Do você aprende artes marciais com professores que acompanham cada aluno de perto. Tem turma para crianças, adolescentes e adultos, para meninas e meninos, do iniciante ao avançado. Você ganha condicionamento, autoconfiança e defesa pessoal, e as crianças ganham disciplina e foco.",

  beneficios: [
    {
      id: "criancas",
      publico: "Crianças",
      destaque: "Disciplina e foco que aparecem em casa e na escola.",
      badge: "Kids · todas as modalidades",
      imagem: "/img/kids.webp",
      itens: [
        "Disciplina, foco e respeito que aparecem em casa e na escola",
        "Coordenação motora, equilíbrio e gasto de energia",
        "Autoconfiança e postura contra o bullying",
        "Amizades longe das telas",
      ],
    },
    {
      id: "adultos",
      publico: "Adolescentes e adultos",
      destaque: "Condicionamento de verdade com a cabeça fora do trabalho.",
      badge: "Iniciantes bem-vindos",
      imagem: "/img/beneficio-adultos.webp",
      itens: [
        "Condicionamento físico, fôlego e perda de peso",
        "Menos estresse: a cabeça desliga do trabalho no treino",
        "Defesa pessoal de verdade, com técnica",
        "Uma turma que te espera e mantém a constância",
      ],
    },
    {
      id: "mulheres",
      publico: "Mulheres e meninas",
      destaque: "Ambiente respeitoso, força e defesa pessoal no seu ritmo.",
      badge: "Turma acolhedora",
      imagem: "/img/beneficio-mulheres.webp",
      itens: [
        "Defesa pessoal para se sentir segura no dia a dia",
        "Ambiente respeitoso e acolhedor, sem julgamentos",
        "Força, flexibilidade e autoestima",
        "Professores que adaptam o treino ao seu ritmo",
      ],
    },
  ],

  clube: {
    titulo: "Treine no clube mais antigo do Brasil.",
    texto:
      "O Clube Cultura está em atividade desde 1857 e ocupa 138 mil m² de área verde em Sousas. Em vez de uma sala apertada em um prédio, você treina cercado de natureza, num ambiente seguro e familiar.",
    destaques: [
      { valor: "1857", texto: "clube em atividade desde a fundação" },
      { valor: "138 mil m²", texto: "de área verde em Sousas" },
      { valor: "+30", texto: "modalidades esportivas no clube" },
      { valor: "Estacionamento", texto: "no local, sem procurar vaga" },
    ],
  },

  acesso: [
    { titulo: "Pela Rod. Heitor Penteado", texto: "Fica no Km 6, com acesso direto pela rodovia." },
    {
      titulo: "Perto de quem mora na região",
      texto: "Fácil de chegar a partir de Campinas, Sousas, Joaquim Egídio, Valinhos, Vinhedo, Paulínia e Jaguariúna.",
    },
    { titulo: "Estacionamento no local", texto: "Chegue, estacione e vá direto para o tatame." },
    { titulo: "Ambiente seguro", texto: "Estrutura de clube, longe do movimento da rua: tranquilidade para as crianças." },
  ],

  // EXEMPLOS PROVISÓRIOS: trocar por depoimentos reais de alunos antes de divulgar o site.
  provaSocial: {
    nota: "4,9",
    avaliacoes: "120 avaliações",
    alunos: "+200 alunos",
    depoimentos: [
      {
        nome: "Fernanda R.",
        detalhe: "mãe da Laura, 8 anos · Judô",
        texto:
          "A Laura era muito tímida e hoje chega da aula contando tudo o que aprendeu. Os professores têm uma paciência enorme com as crianças.",
      },
      {
        nome: "Rodrigo M.",
        detalhe: "aluno há 2 anos · Jiu-Jitsu",
        texto:
          "Comecei aos 38 sem nenhum preparo. Perdi 12 kg, durmo melhor e o treino virou a melhor parte do meu dia.",
      },
      {
        nome: "Camila S.",
        detalhe: "aluna · Muay Thai",
        texto:
          "Eu tinha receio de ser a única mulher na turma, mas fui super bem recebida. Hoje me sinto mais forte e muito mais segura.",
      },
      {
        nome: "Paulo e Lucas",
        detalhe: "pai e filho · Jiu-Jitsu",
        texto:
          "Treinamos juntos no sábado. É o nosso programa de pai e filho, e ainda dá para curtir o clube depois.",
      },
      {
        nome: "Juliana T.",
        detalhe: "mãe do Pedro, 11 anos · Kung Fu",
        texto:
          "O Pedro melhorou o foco na escola. Ter aula de segunda a sábado facilita muito encaixar na nossa rotina.",
      },
      {
        nome: "Beatriz A.",
        detalhe: "16 anos · Jiu-Jitsu",
        texto:
          "Entrei sem saber nada e nunca me senti deixada de lado. A turma é tipo uma família.",
      },
    ],
  },

  experimental: {
    titulo: "Sua primeira aula é experimental.",
    texto:
      "Você treina junto com a turma, no ritmo de quem está chegando. É o jeito mais honesto de conhecer a escola.",
    passos: [
      {
        titulo: "Chame no WhatsApp",
        texto: "Conte quem vai treinar e a idade. A gente responde com as turmas disponíveis.",
      },
      {
        titulo: "Escolha o dia",
        texto: "As aulas acontecem de segunda a sábado. Você escolhe a turma que cabe na sua rotina.",
      },
      {
        titulo: "Venha treinar",
        texto: "Chegue alguns minutos antes, conheça o espaço e participe da aula com a turma.",
      },
    ],
  },

  faq: [
    {
      pergunta: "Posso fazer uma aula experimental?",
      resposta:
        "Sim. A aula experimental acontece junto com a turma, em um dos horários da grade. É só combinar o dia pelo WhatsApp.",
    },
    {
      pergunta: "Quais são os dias e horários?",
      resposta:
        "As aulas acontecem de segunda a sábado. Os horários variam por modalidade e turma; peça a grade atual pelo WhatsApp.",
    },
    {
      pergunta: "Preciso ter experiência ou preparo físico?",
      resposta:
        "Não. As turmas recebem iniciantes e o professor adapta o treino ao ritmo de cada aluno. O preparo vem com os treinos.",
    },
    {
      pergunta: "Tem aula para crianças?",
      resposta:
        "Sim. Há turmas para crianças, adolescentes e adultos. Conte a idade pelo WhatsApp e indicamos a turma certa.",
    },
    {
      pergunta: "Quanto custa?",
      resposta:
        "Os planos e valores são informados pelo WhatsApp, de acordo com a modalidade e a turma escolhida.",
    },
    {
      pergunta: "Onde fica o Hikari Do?",
      resposta:
        "Dentro do Clube Cultura, na Rod. Heitor Penteado, Km 6, em Sousas, Campinas/SP. Há estacionamento no local.",
    },
    {
      pergunta: "Preciso ser sócio do Clube Cultura para treinar?",
      resposta:
        "Fale com a gente pelo WhatsApp e explicamos como funciona o acesso para sócios e não sócios.",
    },
    {
      pergunta: "Posso conhecer o espaço antes?",
      resposta: "Pode. Combine uma visita pelo WhatsApp e venha conhecer o espaço e a turma.",
    },
  ],

  mensagens: {
    experimental: "Olá! Vim pelo site do Hikari Do e quero agendar uma aula experimental.",
    visita: "Olá! Vim pelo site do Hikari Do e quero agendar uma visita para conhecer o espaço.",
    geral: "Olá! Vim pelo site do Hikari Do e quero mais informações.",
  },
};

export type MensagemWhatsApp = keyof typeof site.mensagens;

function wa(texto: string) {
  return `https://wa.me/${site.whatsapp.numero}?text=${encodeURIComponent(texto)}`;
}

export function linkWhatsApp(tipo: MensagemWhatsApp = "geral") {
  return wa(site.mensagens[tipo]);
}

/** WhatsApp já com a modalidade escolhida. */
export function linkWhatsAppModalidade(modalidade: string) {
  return wa(
    `Olá! Vim pelo site do Hikari Do e quero experimentar a aula de ${modalidade}.`,
  );
}

/** WhatsApp gerado pelo quiz de recomendação. */
export function linkWhatsAppQuiz(perfil: string, objetivo: string, modalidade: string) {
  return wa(
    `Olá! Fiz o quiz do site do Hikari Do. Perfil: ${perfil}. Objetivo: ${objetivo}. Quero experimentar ${modalidade}.`,
  );
}

/** Regras simples do quiz: perfil + objetivo => modalidade. */
export function recomendarModalidade(perfil: string, objetivo: string) {
  if (perfil === "crianca") {
    if (objetivo === "condicionamento") return "Muay Thai";
    if (objetivo === "tecnica") return "Kung Fu";
    return "Judô";
  }
  if (perfil === "mulher") {
    if (objetivo === "condicionamento") return "Muay Thai";
    if (objetivo === "disciplina") return "Kung Fu";
    return "Jiu-Jitsu";
  }
  if (objetivo === "condicionamento") return "Muay Thai";
  if (objetivo === "disciplina") return "Kung Fu";
  if (objetivo === "tecnica") return "Jiu-Jitsu";
  return "Jiu-Jitsu";
}

export function enderecoCompleto() {
  const l = site.local;
  return `${l.clube}, ${l.rua}, ${l.bairro}, ${l.cidade}/${l.estado}`;
}

export function urlDoSite() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://hikarido.com.br").replace(/\/$/, "");
}

/** Perfis oficiais preenchidos, para sameAs e llms.txt. */
export function perfisOficiais() {
  return Object.values(site.perfis).filter(Boolean);
}

/** Resumo em texto usado pelo chat de IA e pelo /llms.txt. */
export function resumoEmTexto() {
  const base = urlDoSite();
  const linhas: string[] = [];
  linhas.push(`# ${site.nome}`);
  linhas.push("");
  linhas.push(`> ${site.descricao}`);
  linhas.push("");
  linhas.push("## Informações");
  linhas.push(`- Atividade: ${site.atividade}`);
  linhas.push(`- Endereço: ${enderecoCompleto()}, CEP ${site.local.cep}. ${site.local.observacao}`);
  linhas.push(`- Dias de aula: ${site.dias}`);
  linhas.push(`- Público: crianças, adolescentes e adultos; meninas e meninos; iniciantes bem-vindos`);
  linhas.push(
    `- Região: ${site.regiao.cidade}/${site.regiao.estado}, distritos de ${site.regiao.distritos.join(" e ")}${site.regiao.proximos.length ? `; também atende quem vem de ${site.regiao.proximos.join(" e ")}` : ""}`,
  );
  linhas.push(`- WhatsApp: ${site.whatsapp.exibicao} (https://wa.me/${site.whatsapp.numero})`);
  if (site.perfis.instagram) linhas.push(`- Instagram: ${site.perfis.instagram}`);
  linhas.push(`- Mapa: ${site.local.mapaLink}`);
  linhas.push(
    "- Aula experimental: sim, junto com a turma em um dos horários da grade. O agendamento é feito pelo WhatsApp.",
  );
  linhas.push(`- Temas da prática: ${site.temasPratica.join(", ")}`);
  linhas.push("");
  linhas.push("## Como agendar");
  linhas.push(`- Aula experimental: ${linkWhatsApp("experimental")}`);
  linhas.push(`- Visita ao espaço: ${linkWhatsApp("visita")}`);
  linhas.push(`- Informações gerais: ${linkWhatsApp("geral")}`);
  linhas.push("");
  linhas.push("## Modalidades");
  if (site.modalidades.length === 0) {
    linhas.push("A lista de modalidades e a grade de horários são informadas pelo WhatsApp.");
  } else {
    for (const m of site.modalidades) {
      const extras = [m.publico, m.horarios, m.foco].filter(Boolean).join(" | ");
      linhas.push(`- ${m.nome}: ${m.descricao}${extras ? ` (${extras})` : ""}`);
    }
  }
  if (site.professores.length > 0) {
    linhas.push("");
    linhas.push("## Professores");
    for (const p of site.professores) {
      linhas.push(`- ${p.nome} (${p.titulo}): ${p.curriculo}`);
    }
  }
  linhas.push("");
  linhas.push("## Benefícios");
  for (const b of site.beneficios) {
    linhas.push(`- ${b.publico}: ${b.itens.join("; ")}.`);
  }
  linhas.push("");
  linhas.push("## O clube e o acesso");
  linhas.push(site.clube.texto);
  for (const a of site.acesso) {
    linhas.push(`- ${a.titulo}: ${a.texto}`);
  }
  linhas.push("");
  linhas.push("## Planos e valores");
  if (site.planos.length === 0) {
    linhas.push("Os planos e valores são informados pelo WhatsApp.");
  } else {
    for (const p of site.planos) {
      linhas.push(`- ${p.nome}: ${p.preco}${p.detalhe ? ` (${p.detalhe})` : ""}`);
    }
  }
  linhas.push("");
  linhas.push("## Perguntas frequentes");
  for (const f of site.faq) {
    linhas.push(`- ${f.pergunta} ${f.resposta}`);
  }
  linhas.push("");
  linhas.push("## Seções do site");
  linhas.push(`- [Modalidades](${base}/#modalidades)`);
  linhas.push(`- [Professores](${base}/#professores)`);
  linhas.push(`- [Benefícios](${base}/#beneficios)`);
  linhas.push(`- [O clube](${base}/#clube)`);
  linhas.push(`- [Aula experimental](${base}/#experimental)`);
  linhas.push(`- [Nossa turma](${base}/#turma)`);
  linhas.push(`- [Região](${base}/#regiao)`);
  linhas.push(`- [Localização](${base}/#onde)`);
  linhas.push(`- [Dúvidas](${base}/#duvidas)`);
  linhas.push("");
  linhas.push(`Última atualização: ${new Date().toISOString().slice(0, 10)}`);
  return linhas.join("\n");
}

/** Dados estruturados (JSON-LD) para buscadores e IAs. */
export function dadosEstruturados() {
  const base = urlDoSite();
  const escolaId = `${base}/#escola`;
  const siteId = `${base}/#website`;
  const paginaId = `${base}/#webpage`;
  const clubeId = `${base}/#clube-cultura`;
  const catalogoId = `${base}/#catalogo`;
  const faqId = `${base}/#faq`;
  const sameAs = perfisOficiais();

  const imagens = [
    `${base}/og.jpg`,
    `${base}/img/hero-arte.webp`,
    `${base}/img/turma.webp`,
    `${base}/img/clube.webp`,
    ...site.modalidades.map((m) => (m.imagem ? `${base}${m.imagem}` : null)).filter(Boolean),
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        name: site.nome,
        url: `${base}/`,
        inLanguage: "pt-BR",
        publisher: { "@id": escolaId },
      },
      {
        "@type": "WebPage",
        "@id": paginaId,
        url: `${base}/`,
        name: `Aulas de Jiu-Jitsu, Judô, Kung Fu e Muay Thai em Campinas/SP | ${site.nome}`,
        description: site.descricao,
        isPartOf: { "@id": siteId },
        about: { "@id": escolaId },
        mainEntity: { "@id": faqId },
        inLanguage: "pt-BR",
      },
      {
        "@type": ["SportsActivityLocation", "LocalBusiness"],
        "@id": escolaId,
        name: site.nome,
        description: site.descricao,
        url: `${base}/`,
        image: imagens,
        logo: `${base}/img/logo.webp`,
        telephone: `+${site.whatsapp.numero}`,
        ...(sameAs.length ? { sameAs } : {}),
        address: {
          "@type": "PostalAddress",
          streetAddress: `${site.local.rua} (${site.local.clube})`,
          addressLocality: site.local.cidade,
          addressRegion: site.local.estado,
          postalCode: site.local.cep,
          addressCountry: "BR",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: site.local.latitude,
          longitude: site.local.longitude,
        },
        areaServed: [
          {
            "@type": "City",
            name: `${site.regiao.cidade}`,
            containedInPlace: { "@type": "State", name: site.regiao.estado, addressCountry: "BR" },
          },
          ...site.regiao.distritos.map((nome) => ({
            "@type": "AdministrativeArea",
            name: nome,
            containedInPlace: {
              "@type": "City",
              name: site.regiao.cidade,
              containedInPlace: { "@type": "State", name: site.regiao.estado, addressCountry: "BR" },
            },
          })),
          ...site.regiao.proximos.map((nome) => ({
            "@type": "City",
            name: nome,
            containedInPlace: { "@type": "State", name: site.regiao.estado, addressCountry: "BR" },
          })),
        ],
        containedInPlace: { "@id": clubeId },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: `+${site.whatsapp.numero}`,
          url: `https://wa.me/${site.whatsapp.numero}`,
          availableLanguage: "Portuguese",
        },
        knowsAbout: [...site.modalidades.map((m) => m.nome), ...site.temasPratica],
        hasOfferCatalog: { "@id": catalogoId },
      },
      {
        "@type": "SportsClub",
        "@id": clubeId,
        name: site.local.clube,
        address: {
          "@type": "PostalAddress",
          streetAddress: site.local.rua,
          addressLocality: site.local.cidade,
          addressRegion: site.local.estado,
          postalCode: site.local.cep,
          addressCountry: "BR",
        },
      },
      {
        "@type": "OfferCatalog",
        "@id": catalogoId,
        name: "Modalidades",
        itemListElement: site.modalidades.map((m, i) => ({
          "@type": "Offer",
          position: i + 1,
          itemOffered: {
            "@type": ["Service", "Course"],
            name: m.nome,
            description: m.descricao,
            provider: { "@id": escolaId },
            ...(m.publico ? { audience: m.publico } : {}),
            ...(m.imagem ? { image: `${base}${m.imagem}` } : {}),
          },
        })),
      },
      {
        "@type": "FAQPage",
        "@id": faqId,
        mainEntity: site.faq.map((f) => ({
          "@type": "Question",
          name: f.pergunta,
          acceptedAnswer: { "@type": "Answer", text: f.resposta },
        })),
      },
    ],
  };
}
