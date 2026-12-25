export const HISTORIA_DATA = {
  // Códigos de acesso do ecrã inicial (4 dígitos)
  access: {
    normalCode: '3110', // Abre o site normal para a Amanda (com pergunta "Amas-me?" e música)
    editCode: '9999',   // Abre o site diretamente em Modo Edição para o João
    title: 'Acesso reservado',
    subtitle: 'Introduz o código de 4 dígitos para entrar.'
  },

  startDate: '2025-10-31T00:00:00',

  // Ponte direta para WhatsApp (se phone ficar vazio, abre o WhatsApp para escolher a tua conversa já com o texto pronto)
  whatsapp: {
    phone: '',
    letterReplyText: 'Amor, acabei de ler a tua carta no nosso site e fiquei de coração cheio.'
  },

  audio: {
    // Banda sonora principal guardada em assets/audio/musica.mp3
    src: 'assets/audio/musica.mp3',
    fallbackSrc: '',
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

  // #3 — O Nosso Wrapped (Retrospetiva animada em formato Stories + cartão descarregável)
  wrapped: {
    buttonLabel: 'Ver o Nosso Wrapped',
    badge: 'A Nossa Retrospetiva',
    highlightTitle: 'Momentos dignos de filme',
    highlightBody:
      'Entre girassóis junto ao mar, centenas de velas no Palácio do Freixo, os 516 metros lá no alto em Arouca e a paz de Vila Verde — contigo tudo fica inesquecível.',
    nextWish:
      'Mais viagens improvisadas, muitos pores do sol sem relógio e uma vida inteira a somar capítulos contigo.'
  },

  // #7 — Frasco de Bilhetes Diários ("Um bilhete meu para hoje")
  dailyNotes: [
    'Lembrete de hoje: continuas a ser a minha pessoa favorita no mundo inteiro.',
    'Adoro a paz imediata que sinto sempre que te abraço sem pressa.',
    'Seja num concerto à luz das velas ou numa tarde simples de sofá, o melhor plano é sempre contigo.',
    'Se hoje o dia estiver corrido, respira fundo: estou aqui a torcer por ti em tudo.',
    'Ainda penso naquele pôr do sol de 15 de outubro na Penha e na sorte que tive.',
    'O som da tua gargalhada continua a ser a minha música preferida.',
    'Obrigado por tornares qualquer viagem de carro dez vezes mais divertida.',
    'Orgulho-me tanto da mulher incrível, forte e carinhosa que és.',
    'Qualquer sítio do mapa sabe a férias desde que estejas ao meu lado.',
    'Guardo cada detalhe teu como quem guarda a coisa mais preciosa que tem.',
    'Prometo continuar a escolher-te nos dias grandes de festa e nos dias pequenos de rotina.',
    'Se estiveres a ler isto com saudades: também estou a pensar em ti agora.'
  ],

  interlude:
    'Não foi preciso nenhum grande discurso para perceber que eras tu. Bastou a forma como o tempo abrandou quando ficámos lado a lado e tudo à volta passou a fazer mais sentido.',

  // #4 — O Céu Real da Noite em que Tudo Começou (Mapa Astronómico + Fase da Lua)
  nightSky: {
    moments: [
      {
        id: 'ceu-penha',
        label: '15 out · Penha',
        title: 'O céu sobre a Penha',
        locationLabel: 'Guimarães · 41.44° N, 8.27° W',
        isoDate: '2025-10-15T21:30:00',
        lat: 41.44,
        lon: -8.27,
        caption: 'Na noite em que aquele pôr do sol em Guimarães mudou tudo, estas eram as estrelas e a Lua exatas por cima de nós.'
      },
      {
        id: 'ceu-inicio',
        label: '31 out · O nosso dia',
        title: 'O céu da noite do nosso sim',
        locationLabel: 'Guimarães · 41.44° N, 8.27° W',
        isoDate: '2025-10-31T22:00:00',
        lat: 41.44,
        lon: -8.27,
        caption: 'Sob este céu real de outono e uma Lua crescente luminosa, deixámos de ser acaso e passámos a ser escolha.'
      }
    ]
  },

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
      photos: [],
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
      photos: [],
      gradient: 'linear-gradient(140deg, #272238 0%, #101522 100%)'
    },
    {
      id: 'girassois',
      date: '10 de julho de 2026',
      location: 'Praia da Arda, Viana do Castelo',
      title: 'Entre o mar e um campo de girassóis',
      excerpt: 'Cores de verão junto à Praia da Arda e o teu sorriso no meio dos girassóis.',
      body: 'Junto à Praia da Arda, em Viana do Castelo, fomos visitar o campo de girassóis. Entre a brisa do Atlântico e aquele mar amarelo virado para o sol, a melhor vista do dia continuou a ser a tua felicidade.',
      photoUrl: '',
      photoPosition: 'center',
      photos: [],
      gradient: 'linear-gradient(140deg, #3D3118 0%, #121824 100%)'
    },
    {
      id: 'freixo',
      date: '2 de agosto de 2026',
      location: 'Pestana Palácio do Freixo, Porto',
      title: 'Candlelight: Disney Princess',
      excerpt: 'Centenas de velas, melodias encantadas e o brilho nos teus olhos ao meu lado.',
      body: 'Ver a tua cara iluminada pelas velas no Pestana Palácio do Freixo a ouvir cada música do Candlelight: Disney Princess foi mágico. Uma noite digna de conto de fadas que ficou guardada para sempre na nossa história.',
      photoUrl: '',
      photoPosition: 'center',
      photos: [],
      gradient: 'linear-gradient(140deg, #3B281B 0%, #131624 100%)'
    },
    {
      id: 'ponte516',
      date: '31 de agosto de 2026',
      location: 'Ponte 516 & Passadiços do Paiva',
      title: 'Um sonho teu lá no alto',
      excerpt: 'A travessia da Ponte 516 lado a lado, a cumprir um desejo que guardavas contigo.',
      body: 'Atravessar a Ponte 516 nos Passadiços do Paiva era um sonho teu — e poder vivê-lo contigo tornou cada passo inesquecível. Lá em cima, com o Paiva lá em baixo e o teu sorriso de conquista, percebi mais uma vez como adoro realizar sonhos ao teu lado.',
      photoUrl: '',
      photoPosition: 'center',
      photos: [],
      gradient: 'linear-gradient(140deg, #1E2E36 0%, #101520 100%)'
    },
    {
      id: 'campo',
      date: 'Setembro de 2026',
      location: 'Vila Verde, Braga, Portugal',
      title: 'O nosso refúgio fora da rotina',
      excerpt: 'Manhãs sem pressa, natureza e risos longe do barulho.',
      body: 'Foi daqueles fins de semana em Vila Verde em que o relógio parece parar. Só nós, o bungalow no campo e a certeza de que qualquer sítio contigo sabe a férias.',
      photoUrl: '',
      photoPosition: 'center',
      photos: [],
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
      photos: [],
      gradient: 'linear-gradient(140deg, #2E261C 0%, #111520 100%)'
    }
  ],

  // Mapa Noturno de Portugal (coordenadas num plano SVG 240x460)
  places: [
    {
      id: 'lugar-penha',
      name: 'Penha, Guimarães',
      date: '15 de outubro de 2025',
      x: 98,
      y: 82,
      note: 'Onde o pôr do sol e o nosso primeiro beijo mudaram o rumo de tudo.',
      chapterId: 'penha'
    },
    {
      id: 'lugar-viana',
      name: 'Praia da Arda, Viana do Castelo',
      date: '10 de julho de 2026',
      x: 65,
      y: 56,
      note: 'Junto à Praia da Arda, onde fomos visitar o campo de girassóis num dia cheio de cor.',
      chapterId: 'girassois'
    },
    {
      id: 'lugar-freixo',
      name: 'Palácio do Freixo, Porto',
      date: '2 de agosto de 2026',
      x: 81,
      y: 105,
      note: 'A nossa noite mágica a assistir ao concerto Candlelight: Disney Princess no Pestana Palácio do Freixo.',
      chapterId: 'freixo'
    },
    {
      id: 'lugar-paiva',
      name: 'Ponte 516, Passadiços do Paiva',
      date: '31 de agosto de 2026',
      x: 103,
      y: 119,
      note: 'A travessia da Ponte 516 nos Passadiços do Paiva — um sonho teu cumprido lado a lado.',
      chapterId: 'ponte516'
    },
    {
      id: 'lugar-campo',
      name: 'Vila Verde, Braga',
      date: 'Setembro de 2026',
      x: 89,
      y: 65,
      note: 'O nosso bungalow de refúgio no campo em Vila Verde, Braga, onde qualquer manhã simples soube a férias.',
      chapterId: 'campo'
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

  // #9 — Toque de Batimento Cardíaco ("Mantém premido")
  heartbeat: {
    prompt: 'Mantém o dedo encostado ao coração para sentires o ritmo com que ele bate por ti.',
    secretTitle: 'O meu lugar favorito',
    secretMessage:
      'É exatamente assim — entre a maior paz do mundo e o coração acelerado — que eu fico sempre que te vejo chegar, Amanda.'
  },

  // #1 — Raspadinhas Douradas de Encontros (Scratch-to-Reveal)
  scratchCards: [
    {
      id: 'rasp-jantar',
      category: 'Noite Especial',
      title: 'Jantar Surpresa às Escuras',
      detail: 'Só tens de escolher a roupa: o restaurante, a boleia e a sobremesa ficam 100% por minha conta.'
    },
    {
      id: 'rasp-pordosol',
      category: 'Ao Ar Livre',
      title: 'Piquenique ao Pôr do Sol',
      detail: 'Uma manta num miradouro bonito, os teus petiscos preferidos e nós os dois até acenderem as estrelas.'
    },
    {
      id: 'rasp-chef',
      category: 'Em Casa',
      title: 'Noite de Chef a Quatro Mãos',
      detail: 'Escolhemos um prato novo para cozinhar juntos com música calma, luz baixa e zero pressa.'
    },
    {
      id: 'rasp-estrada',
      category: 'Aventura',
      title: 'Passeio Sem Destino no Mapa',
      detail: 'Saímos de manhã sem roteiro fixo: tu dizes se viramos à esquerda ou à direita até descobrirmos um sítio novo.'
    }
  ],

  // Lista de Sonhos e Promessas a Dois
  dreams: [
    {
      id: 'sonho-velas',
      title: 'Ouvir um concerto inteiro à luz das velas lado a lado',
      done: true,
      note: '2 de agosto de 2026 — Candlelight: Disney Princess no Pestana Palácio do Freixo.'
    },
    {
      id: 'sonho-ponte516',
      title: 'Atravessar a Ponte 516 nos Passadiços do Paiva',
      done: true,
      note: '31 de agosto de 2026 — um grande sonho teu que cumprimos juntos lá no alto.'
    },
    {
      id: 'sonho-bungalow',
      title: 'Fugir um fim de semana para um bungalow no meio da natureza',
      done: true,
      note: 'Setembro de 2026 — o nosso refúgio sem relógio em Vila Verde, Braga.'
    },
    {
      id: 'sonho-viagem',
      title: 'Fazer a nossa primeira grande viagem de avião só os dois',
      done: false,
      note: 'Escolhemos o destino e vamos colecionar memórias novas.'
    },
    {
      id: 'sonho-roadtrip',
      title: 'Ir numa roadtrip pela costa sem horas marcadas e com a nossa música',
      done: false,
      note: 'Parar em todos os miradouros que nos apetecer.'
    },
    {
      id: 'sonho-nascer-sol',
      title: 'Ver o nascer do sol embrulhados numa manta junto ao mar',
      done: false,
      note: 'Com café quente e o mundo ainda em silêncio.'
    },
    {
      id: 'sonho-casa',
      title: 'Construir um canto nosso, com a nossa paz e a nossa cara',
      done: false,
      note: 'O melhor capítulo que ainda vamos escrever juntos.'
    }
  ],

  letter: {
    greeting: 'Minha Amanda,',
    paragraphs: [
      'Fiz este pequeno canto só para ti porque às vezes as palavras ditas à pressa no meio da rotina não chegam para mostrar o tamanho do que sinto.',
      'Desde 31 de outubro de 2025 que me ensinas o que é amar com calma, cumplicidade e verdade. Contigo até os dias mais cansativos ficam leves mal ouço a tua voz.',
      'Obrigado por cada sorriso, por cada conversa até tarde e por escolheres caminhar ao meu lado. Prometo continuar a cuidar de nós nos grandes dias e, sobretudo, nos pequenos.'
    ],
    signature: 'Sempre teu, João',
    // #2 — P.S. escondido em tinta invisível (revelado ao passar o dedo à luz da vela)
    ps: 'P.S. — Se pudesse voltar atrás àquele dia 15 de outubro na Penha, voltaria a escolher-te mil vezes seguidas sem mudar um único segundo.',
    voiceUrl: '',
    voiceLabel: 'Ouvir a minha voz'
  },

  // Cartas "Abre Quando..." e Cápsulas do Tempo
  capsules: [
    {
      id: 'cap-saudades',
      type: 'mood',
      unlockDate: '',
      label: 'Abre quando tiveres saudades minhas',
      tag: 'Para qualquer hora',
      greeting: 'Meu amor,',
      body: 'Se estás a abrir este envelope agora, queria só que soubesses que provavelmente também estou a pensar em ti neste exato momento.\n\nFecha os olhos por dois segundos e lembra-te do nosso abraço sem pressa. Falta sempre menos um bocadinho para estarmos juntos outra vez — e mal te vir, compenso cada minuto de saudade.',
      signature: 'Um beijo apertado, João'
    },
    {
      id: 'cap-cansada',
      type: 'mood',
      unlockDate: '',
      label: 'Abre quando tiveres tido um dia cansativo',
      tag: 'Respira fundo',
      greeting: 'Minha Amanda,',
      body: 'Nem todos os dias têm de correr na perfeição e não tens de carregar o mundo inteiro sozinha.\n\nOrgulho-me tanto da tua força e de tudo o que fazes, mesmo nos dias pesados. Hoje só tens uma missão: descansar, desligar a cabeça e deixar que eu cuide de ti. Estou sempre do teu lado.',
      signature: 'O teu porto seguro, João'
    },
    {
      id: 'cap-sorrir',
      type: 'mood',
      unlockDate: '',
      label: 'Abre quando precisares de sorrir',
      tag: 'Dose extra de carinho',
      greeting: 'Sabias de uma coisa?',
      body: 'Entre milhões de sítios e pessoas, a minha sorte grande foi aquele pôr do sol em Guimarães contigo.\n\nAdoro o teu riso quando uma piada parva nos apanha desprevenidos, a forma como os teus olhos brilham quando estás entusiasmada e a paz que me dás só por estares perto. Nunca te esqueças da mulher incrível que és.',
      signature: 'Completamente apaixonado por ti, João'
    },
    {
      id: 'cap-namorados',
      type: 'date',
      unlockDate: '2027-02-14',
      label: 'Para o nosso Dia dos Namorados',
      tag: 'Cápsula do Tempo',
      greeting: 'Feliz Dia dos Namorados, meu amor,',
      body: 'Deixei esta carta guardada com antecedência só para te lembrar que amar-te não é coisa de uma data no calendário — é a minha parte favorita de todos os dias.\n\nObrigado por seres minha namorada, minha melhor amiga e o meu lugar favorito.',
      signature: 'Para sempre teu, João'
    },
    {
      id: 'cap-aniversario-2',
      type: 'date',
      unlockDate: '2027-10-31',
      label: 'Para os nossos 2 anos juntos',
      tag: 'Cápsula do Tempo',
      greeting: 'Dois anos de nós, Amanda,',
      body: 'Se já chegámos a este dia e estás finalmente a quebrar este selo, olha para trás e vê tudo o que já construímos desde 31 de outubro de 2025.\n\nQue continuemos a colecionar viagens, concertos, fins de semana fora da rotina e uma vida inteira lado a lado.',
      signature: 'Com todo o meu amor, João'
    }
  ],

  vault: {
    vouchers: [
      {
        id: 'vale-3110',
        code: '3110',
        hint: 'Dia e mês em que tudo começou oficialmente entre nós (DDMM).',
        title: 'Vale Jantar ou Passeio Especial',
        body: 'Este vale dá direito a um jantar ou passeio escolhido por ti, sem olhar para o relógio e com tudo tratado por mim. Só tens de me mostrar este ecrã e dizer quando.'
      },
      {
        id: 'vale-1510',
        code: '1510',
        hint: 'Dia e mês daquele pôr do sol inesquecível na Penha, em Guimarães (DDMM).',
        title: 'Vale Pôr do Sol & Tarde Sem Pressa',
        body: 'Vale uma escapadinha ao final da tarde para vermos o pôr do sol juntos num sítio bonito, com a tua comida ou lanche favorito incluído.'
      },
      {
        id: 'vale-2025',
        code: '2025',
        hint: 'O ano de 4 dígitos em que os meus dias passaram a ter o teu nome.',
        title: 'Vale Noite de Cinema & Massagem',
        body: 'Tu escolhes o filme (sem direito a protestos meus), as pipocas e ainda tens direito a massagem relaxante garantida.'
      }
    ]
  }
};
