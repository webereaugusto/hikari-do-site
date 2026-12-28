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
  /** Currículo completo, mostrado no popup "Ver currículo". Tudo opcional. */
  bio?: string;
  experiencia?: string[];
  formacao?: string[];
  cursos?: string[];
  conquistas?: string[];
};

export const LIMITES_PROFESSOR = { nome: 60, titulo: 80, curriculo: 320, bio: 1500, item: 220, itens: 20 };

/**
 * Listas do currículo completo. No painel, cada linha vira um item; o que vier depois de " — "
 * aparece como detalhe (ex.: "Professora de Ballet — Prodança Ballet · 2013 – atual").
 */
export const SECOES_CURRICULO = [
  { chave: "experiencia", titulo: "Experiência", exemplo: "Professora de Ballet — Prodança Ballet · 2013 – atual" },
  { chave: "formacao", titulo: "Formação", exemplo: "Licenciatura em Educação Física — UniCV, 2024" },
  { chave: "cursos", titulo: "Cursos", exemplo: "Metodologia Vaganova · 30h — Escola do Teatro Bolshoi (2025)" },
  { chave: "conquistas", titulo: "Conquistas", exemplo: "Campeão Sul-Americano IBJJF, faixa azul (2015)" },
] as const;

export type SecaoCurriculo = (typeof SECOES_CURRICULO)[number]["chave"];

export const SEPARADOR_DETALHE = " — ";

export function temCurriculoCompleto(p: Professor) {
  return Boolean(p.bio?.trim()) || SECOES_CURRICULO.some((s) => (p[s.chave]?.length ?? 0) > 0);
}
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
  atividade: "Escola de artes marciais e atividades coletivas",
  descricao:
    "Jiu-Jitsu, Judô, Kung Fu e Tai Chi, e também Ballet e Jazz, no Jardim Garcia, em Campinas/SP. Aulas na Associação de Moradores do Jardim Garcia, de segunda a sábado, com aula experimental.",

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
    atividades: true,
    semana: true,
    professores: true,
    beneficios: true,
    inclusao: true,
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
    distritos: ["Jardim Garcia"],
    // Cidades vizinhas que a escola também quer atender (SEO). Deixe vazio se não fizer sentido.
    proximos: [] as string[],
    eyebrow: "Obrigado pela visita",
    titulo: "Agora que você já nos conhece, vem treinar com a gente.",
    subtitulo: "A aula experimental é o próximo passo! Venha nos conhecer!",
    texto:
      "A Hikari Do fica no Jardim Garcia, em Campinas, na Associação de Moradores do bairro, perto de quem mora no Jardim Garcia e nos bairros vizinhos. Professores e alunos de verdade, no tatame e na dança.",
    imagem: "/img/professores.webp",
    imagemAlt:
      "Professores de faixa preta e aluno do Hikari Do com certificado, após graduação de Jiu-Jitsu em Campinas",
  },

  // Faixa fotográfica da turma (todas as idades e faixas).
  turma: {
    eyebrow: "Nossa turma",
    titulo: "Várias faixas. Um só tatame.",
    subtitulo: "Crianças, jovens e adultos · do iniciante ao avançado",
    texto:
      "No Hikari Do treinam juntos crianças, jovens e adultos, com faixas de várias cores e evolução de verdade no tatame, no Jardim Garcia, em Campinas.",
    imagem: "/img/atletas-sol.webp",
    imagemAlt:
      "Turma do Hikari Do com quimonos brancos e azuis e faixas de várias cores, reunida sob o sol do logo da escola",
  },

  local: {
    /** Onde as aulas acontecem; o site completa com "do <bairro>". */
    espaco: "Associação de Moradores",
    rua: "R. Jorge Whiteman, 283",
    bairro: "Jardim Garcia",
    cidade: "Campinas",
    estado: "SP",
    cep: "13061-085",
    latitude: -22.912563,
    longitude: -47.109444,
    observacao: "",
    mapaLink:
      "https://www.google.com/maps/search/?api=1&query=R.+Jorge+Whiteman,+283+-+Jardim+Garcia,+Campinas+-+SP,+13061-085",
    mapaEmbed:
      "https://www.google.com/maps?q=R.+Jorge+Whiteman,+283+-+Jardim+Garcia,+Campinas+-+SP,+13061-085&hl=pt-BR&output=embed",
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
    "dança",
    "ballet infantil",
    "atividades coletivas",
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
      nome: "Tai Chi",
      descricao:
        "Movimentos lentos e contínuos do Taijiquan (Tai Chi Chuan). Trabalha equilíbrio, respiração, postura e concentração, para todas as idades.",
      imagem: "/img/tai-chi.webp",
      tags: ["Equilíbrio", "Respiração", "Bem-estar"],
      foco: "Calma, equilíbrio e corpo em movimento.",
    },
  ] as Modalidade[],

  // Atividades coletivas (dança e fitness), mostradas em um bloco próprio após as artes marciais.
  atividadesColetivas: [
    {
      nome: "Ballet",
      descricao:
        "Postura, alongamento e técnica clássica pela metodologia Vaganova, com turmas de baby class, infantil, juvenil e adulto.",
      tags: ["Postura", "Flexibilidade", "Técnica"],
      foco: "Base clássica, graça e disciplina.",
    },
    {
      nome: "Jazz",
      descricao:
        "Coreografias cheias de energia, giros e saltos, com muita expressão e musicalidade.",
      tags: ["Coreografia", "Expressão", "Ritmo"],
      foco: "Energia, estilo e presença.",
    },
  ] as Modalidade[],

  // Cabeçalho da seção. A lista e as colunas são gerenciadas no painel (/admin).
  professoresTexto: {
    eyebrow: "Quem te ensina",
    titulo: "Professores de verdade,",
    destaque: "do tatame ao palco.",
    texto:
      "Faixas pretas, árbitros federados e professora de ballet capacitada na metodologia Vaganova. Gente que acompanha cada aluno de perto, do primeiro treino à próxima faixa ou à próxima apresentação.",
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

  // Seção "Quem somos": a história da escola, um parágrafo por item.
  sobre: {
    eyebrow: "Quem somos",
    titulo: "Onde tudo começou:",
    destaque: "a luz que virou caminho.",
    paragrafos: [
      "Em 1º de novembro de 2021, no coração do Jardim Garcia, em Campinas, nasceu uma semente simples e urgente: usar o movimento para cuidar de pessoas. Antes de ser marca, grade ou vitrine, a história da Hikari Do começou como um projeto social movido por uma certeza — saúde, bem-estar e prazer não podem ser privilégio, e uma escola tem o poder de se tornar uma segunda família.",
      "O tempo cobra maturidade. As mudanças de gestão, os desafios do dia a dia e a própria responsabilidade de sustentar um trabalho sério pediram um passo à frente. Foi dessa travessia que nasceu a Hikari Do — o caminho de luz. Não para apagar as origens, mas para honrá-las com estrutura, constância e visão de futuro: formar cidadãos por meio de filosofia, respeito, disciplina e valores que resistem a qualquer moda.",
      "O que começou com a firmeza do Jiu-Jitsu e do Judô agora se abre para um espectro ainda mais vivo. Ao somar Kung Fu, Tai Chi, Ballet e Jazz, a escola amplia o convite para as famílias do Jardim Garcia e de toda a região de Campinas: do rigor técnico à respiração que acalma, da força que protege à expressão que liberta.",
      "Esse compromisso continua vivo na prática. Mesmo com a evolução para escola, a Hikari Do preserva o espírito comunitário que a fundou — por meio de bolsas de estudo (integrais ou parciais) para alunos em situação de vulnerabilidade, contrapartidas sociais e ações comunitárias abertas ao bairro, como oficinas, eventos solidários e encontros de saúde e movimento. Quando o aluno conquista espaço aqui, a comunidade inteira ganha.",
      "Porque, no fim, o tatame e o palco falam a mesma língua quando há verdade. E quem entra na Hikari Do logo percebe que não está apenas escolhendo uma aula — está entrando em uma história que continua sendo escrita.",
    ],
  },

  // Chamada inclusiva: deixa claro que a escola acolhe e adapta o treino.
  inclusao: {
    eyebrow: "Escola inclusiva",
    titulo: "O tatame é pra todos,",
    destaque: "sem exceção.",
    texto:
      "Acreditamos que artes marciais e dança fazem bem para qualquer pessoa. Por isso recebemos alunos neurodivergentes e pessoas com deficiência física ou intelectual, adaptando o treino para cada um evoluir no seu ritmo, com respeito, paciência e acolhimento.",
    itens: [
      {
        titulo: "Neurodivergentes",
        texto: "Autismo, TDAH e outros perfis são bem-vindos, com aulas previsíveis e estímulo no ritmo certo.",
      },
      {
        titulo: "Deficiência física",
        texto: "Movimentos e exercícios adaptados às possibilidades de cada aluno, sempre com segurança.",
      },
      {
        titulo: "Deficiência intelectual",
        texto: "Instruções claras e acompanhamento próximo, celebrando cada conquista no tatame ou na dança.",
      },
    ],
    nota: "Conte um pouco sobre o aluno pelo WhatsApp e orientamos a melhor turma e os cuidados necessários.",
    botao: "Falar sobre inclusão no WhatsApp",
  },

  beneficios: [
    {
      id: "criancas",
      publico: "Crianças",
      destaque: "Disciplina e foco que aparecem em casa e na escola.",
      badge: "Kids · todas as modalidades",
      imagem: "/img/kids.webp",
      itens: [
        "Disciplina, foco e respeito que aparecem em casa e na escola",
        "Coordenação motora, equilíbrio, ritmo e gasto de energia",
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
        "Força, flexibilidade e autoestima, no tatame ou na dança",
        "Professores que adaptam o treino ao seu ritmo",
      ],
    },
  ],

  acesso: [
    {
      titulo: "Na Associação de Moradores",
      texto: "As aulas acontecem na Associação de Moradores do Jardim Garcia, na R. Jorge Whiteman, 283.",
    },
    {
      titulo: "Perto de casa",
      texto: "Fácil de chegar para quem mora no Jardim Garcia e nos bairros vizinhos de Campinas.",
    },
    { titulo: "Ambiente de bairro", texto: "Um espaço da comunidade, familiar e acolhedor para crianças e adultos." },
    { titulo: "Aula experimental", texto: "Venha conhecer o espaço e a turma antes de começar." },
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
        detalhe: "aluna",
        texto:
          "Eu tinha receio de ser a única mulher na turma, mas fui super bem recebida. Hoje me sinto mais forte e muito mais segura.",
      },
      {
        nome: "Paulo e Lucas",
        detalhe: "pai e filho · Jiu-Jitsu",
        texto:
          "Treinamos juntos no sábado. É o nosso programa de pai e filho.",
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
        "Na Associação de Moradores do Jardim Garcia: R. Jorge Whiteman, 283, Jardim Garcia, Campinas/SP, CEP 13061-085.",
    },
    {
      pergunta: "Vocês têm aulas de dança?",
      resposta:
        "Sim. Temos Ballet e Jazz, com turmas de baby class, infantil, juvenil e adulto. Peça os horários pelo WhatsApp.",
    },
    {
      pergunta: "Vocês atendem pessoas neurodivergentes ou com deficiência?",
      resposta:
        "Sim. Recebemos alunos neurodivergentes (como autismo e TDAH) e pessoas com deficiência física ou intelectual, adaptando o treino ao ritmo de cada um. Conte sobre o aluno pelo WhatsApp e orientamos a melhor turma e os cuidados necessários.",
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
    inclusao:
      "Olá! Vim pelo site do Hikari Do. Quero saber sobre aulas para uma pessoa neurodivergente ou com deficiência.",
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
  if (objetivo === "danca") return perfil === "adulto" ? "Jazz" : "Ballet";
  if (perfil === "crianca") {
    if (objetivo === "condicionamento") return "Jiu-Jitsu";
    if (objetivo === "tecnica") return "Kung Fu";
    return "Judô";
  }
  if (perfil === "mulher") {
    if (objetivo === "condicionamento") return "Jiu-Jitsu";
    if (objetivo === "disciplina") return "Kung Fu";
    return "Jiu-Jitsu";
  }
  if (objetivo === "condicionamento") return "Jiu-Jitsu";
  if (objetivo === "disciplina") return "Tai Chi";
  if (objetivo === "tecnica") return "Jiu-Jitsu";
  return "Jiu-Jitsu";
}

/** Ex.: "Associação de Moradores do Jardim Garcia". */
export function nomeDoLocal() {
  return `${site.local.espaco} do ${site.local.bairro}`;
}

export function enderecoCompleto() {
  const l = site.local;
  return `${nomeDoLocal()}, ${l.rua}, ${l.bairro}, ${l.cidade}/${l.estado}`;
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
  linhas.push(`- Endereço: ${enderecoCompleto()}, CEP ${site.local.cep}.${site.local.observacao ? ` ${site.local.observacao}` : ""}`);
  linhas.push(`- Dias de aula: ${site.dias}`);
  linhas.push(`- Público: crianças, adolescentes e adultos; meninas e meninos; iniciantes bem-vindos`);
  linhas.push(
    `- Região: ${site.regiao.cidade}/${site.regiao.estado}, ${site.regiao.distritos.join(" e ")}${site.regiao.proximos.length ? `; também atende quem vem de ${site.regiao.proximos.join(" e ")}` : ""}`,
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
  linhas.push("## Modalidades (artes marciais)");
  if (site.modalidades.length === 0) {
    linhas.push("A lista de modalidades e a grade de horários são informadas pelo WhatsApp.");
  } else {
    for (const m of site.modalidades) {
      const extras = [m.publico, m.horarios, m.foco].filter(Boolean).join(" | ");
      linhas.push(`- ${m.nome}: ${m.descricao}${extras ? ` (${extras})` : ""}`);
    }
  }
  linhas.push("");
  linhas.push("## Atividades coletivas (dança e fitness)");
  for (const m of site.atividadesColetivas) {
    const extras = [m.publico, m.horarios, m.foco].filter(Boolean).join(" | ");
    linhas.push(`- ${m.nome}: ${m.descricao}${extras ? ` (${extras})` : ""}`);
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
  linhas.push("## Inclusão");
  linhas.push(`- ${site.inclusao.texto}`);
  for (const it of site.inclusao.itens) {
    linhas.push(`- ${it.titulo}: ${it.texto}`);
  }
  linhas.push("");
  linhas.push("## Local e acesso");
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
  linhas.push(`- [Atividades coletivas](${base}/#atividades)`);
  linhas.push(`- [Professores](${base}/#professores)`);
  linhas.push(`- [Benefícios](${base}/#beneficios)`);
  linhas.push(`- [Inclusão](${base}/#inclusao)`);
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
  const catalogoId = `${base}/#catalogo`;
  const faqId = `${base}/#faq`;
  const sameAs = perfisOficiais();

  const imagens = [
    `${base}/og.jpg`,
    `${base}/img/hero-arte.webp`,
    `${base}/img/turma.webp`,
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
        name: `Artes marciais, Ballet e Jazz no Jardim Garcia, Campinas/SP | ${site.nome}`,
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
          streetAddress: `${site.local.rua} (${nomeDoLocal()})`,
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
        knowsAbout: [
          ...site.modalidades.map((m) => m.nome),
          ...site.atividadesColetivas.map((m) => m.nome),
          ...site.temasPratica,
        ],
        hasOfferCatalog: { "@id": catalogoId },
      },
      {
        "@type": "OfferCatalog",
        "@id": catalogoId,
        name: "Modalidades",
        itemListElement: [...site.modalidades, ...site.atividadesColetivas].map((m, i) => ({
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
