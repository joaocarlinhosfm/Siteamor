export const HISTORIA_DATA = {
  // Códigos de acesso do ecrã inicial (4 dígitos)
  access: {
    normalCode: '3110', // Abre o site normal para a Amanda (com pergunta "Amas-me?" e música)
    editCode: '9999',   // Abre o site diretamente em Modo Edição para o João
    title: 'Acesso reservado',
    subtitle: 'Introduz o código de 4 dígitos para entrar.'
  },

  startDate: '2025-10-31T00:00:00',

  audio: {
    // Coloca a tua música em assets/audio/musica.mp3 (também deteta musica.mp3 na raiz)
    src: 'assets/audio/musica.mp3',
    fallbackSrc: 'musica.mp3',
    startTimeSeconds: 0
  },

  gate: {
    step1Title: 'Amanda, amas-me?',
    step1Subtitle: 'Aumenta o volume do telemóvel antes de responder.',
    step1Yes: 'Sim',
    step1No: 'Não',
    step1NoReplies: [
      'Acho que carregaste sem querer.',
      'Esse botão não funciona muito bem hoje.',
      'Tenta o outro, vá lá.',
      'Sabes perfeitamente qual é a resposta certa.'
    ],
    step2Title: 'Tens mesmo a certeza que me amas?',
    step2Subtitle: 'Pensa bem, depois disto não há livro de reclamações nem devoluções.',
    step2Yes: 'Sim, tenho a certeza absoluta',
    step2No: 'Espera, deixa-me pensar',
    step2NoReplies: [
      'Demasiado tarde para desistir agora.',
      'O contrato é vitalício, desculpa.',
      'Já passaste da fase de pensar.',
      'Carrega no sim antes que eu fique amuado.'
    ]
  },

  hero: {
    title: 'João & Amanda',
    subtitle: 'Desde 31 de outubro de 2025, os meus dias têm o teu nome.',
    cta: 'Entrar na nossa história',
    photoUrl: '',
    photoPosition: 'center'
  },

  interlude:
    'Não foi preciso nenhum grande discurso para perceber que eras tu. Bastou a forma como o tempo abrandou quando ficámos lado a lado e tudo à volta passou a fazer mais sentido.',

  chapters: [
    {
      id: 'penha',
      date: '15 de outubro de 2025',
      location: 'Penha, Guimarães',
      title: 'O pôr do sol que mudou tudo',
      excerpt: 'O momento em que o silêncio deixou de ser estranho e passou a ser casa.',
      body: 'Foi lá em cima, com a luz a cair sobre Guimarães, que percebi que não queria ir embora daquela tarde. Esse primeiro beijo ficou guardado como o verdadeiro prólogo da nossa história.',
      photoUrl: '',
      photoPosition: 'center',
      gradient: 'linear-gradient(140deg, #3A2520 0%, #171B2A 100%)'
    },
    {
      id: 'inicio',
      date: '31 de outubro de 2025',
      location: 'O nosso dia',
      title: 'Oficialmente nós',
      excerpt: 'O dia em que deixámos de ser acaso e passámos a ser escolha.',
      body: 'Desde este dia, cada plano pequeno ou grande ganhou outra graça só por te incluir. Escolher-te foi a decisão mais fácil que alguma vez tomei.',
      photoUrl: '',
      photoPosition: 'center',
      gradient: 'linear-gradient(140deg, #272238 0%, #101522 100%)'
    },
    {
      id: 'verao',
      date: 'Agosto de 2026',
      location: 'Luz de velas e Vidago',
      title: 'Música calma e descanso a dois',
      excerpt: 'Entre cordas à luz das velas e água quente para desligar do mundo.',
      body: 'Guardar a tua cara a ouvir o concerto e aqueles dias tranquilos em Vidago lembra-me sempre de como é fácil ser feliz contigo sem precisar de grandes complicações.',
      photoUrl: '',
      photoPosition: 'center',
      gradient: 'linear-gradient(140deg, #1E2E36 0%, #101520 100%)'
    },
    {
      id: 'campo',
      date: 'Setembro de 2026',
      location: 'Bungalow no campo',
      title: 'O nosso refúgio fora da rotina',
      excerpt: 'Manhãs sem pressa, natureza e risos longe do barulho.',
      body: 'Foi daqueles fins de semana em que o relógio parece parar. Só nós, o campo e a certeza de que qualquer sítio contigo sabe a férias.',
      photoUrl: '',
      photoPosition: 'center',
      gradient: 'linear-gradient(140deg, #213026 0%, #10161D 100%)'
    },
    {
      id: 'futuro',
      date: 'O que ainda vem aí',
      location: 'Onde quisermos ir',
      title: 'Capítulos por escrever',
      excerpt: 'Todas as viagens, domingos preguiçosos e conquistas que ainda faltam.',
      body: 'Este cartão fica aberto de propósito. Quero continuar a enchê-lo de memórias novas, viagens improvisadas e tardes simples contigo.',
      photoUrl: '',
      photoPosition: 'center',
      gradient: 'linear-gradient(140deg, #2E261C 0%, #111520 100%)'
    }
  ],

  reasons: [
    'Pelo sorriso que te escapa antes de contares uma coisa boa.',
    'Pela paz imediata que sinto quando te abraço ao fim do dia.',
    'Por transformares programas simples nos meus momentos favoritos.',
    'Pelo teu olhar atento nos pequenos detalhes que quase ninguém repara.',
    'Por seres a primeira pessoa a quem quero contar qualquer novidade.',
    'Pelo som da tua gargalhada quando algo nos apanha desprevenidos.',
    'Pela forma como tornas qualquer viagem de carro melhor.',
    'Por me apoiares nos meus projetos e ideias malucas.',
    'Pelo conforto de podermos estar em silêncio sem precisar de preencher nada.',
    'Por me fazeres querer ser uma versão melhor de mim todos os dias.',
    'Pelo jeito único com que cuidas de quem amas.',
    'Por seres exatamente quem és, sem precisar de mudar nada.'
  ],

  constellationSecret: {
    title: 'Acendeste o céu inteiro',
    body: 'Doze estrelas são poucas para tudo o que admiro em ti. Obrigado por iluminares a minha vida todos os dias, Amanda.'
  },

  letter: {
    greeting: 'Minha Amanda,',
    paragraphs: [
      'Fiz este pequeno canto só para ti porque às vezes as palavras ditas à pressa no meio da rotina não chegam para mostrar o tamanho do que sinto.',
      'Desde 31 de outubro de 2025 que me ensinas o que é amar com calma, cumplicidade e verdade. Contigo até os dias mais cansativos ficam leves mal ouço a tua voz.',
      'Obrigado por cada sorriso, por cada conversa até tarde e por escolheres caminhar ao meu lado. Prometo continuar a cuidar de nós nos grandes dias e, sobretudo, nos pequenos.'
    ],
    signature: 'Sempre teu, João'
  },

  vault: {
    code: '3110',
    rewardTitle: 'Vale Surpresa Especial',
    rewardBody: 'Este vale dá direito a um jantar ou passeio escolhido por ti, sem olhar para o relógio e com tudo tratado por mim. Só tens de me mostrar este ecrã e dizer quando.'
  }
};
