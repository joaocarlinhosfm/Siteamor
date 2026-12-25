# Arquitetura do Projeto — João & Amanda (`v6`)

Este documento descreve a arquitetura técnica, o fluxo de dados e a organização modular do site interativo **João & Amanda**, desenvolvido 100% em **HTML5, CSS3 e JavaScript Vanilla (ES Modules)** para alojamento estático na **Vercel**, com foco total em utilização **mobile-first**.

---

## 1. Estrutura de Pastas e Ficheiros (`v6`)

```text
Siteamor/
├── index.html               # Estrutura semântica, OpenGraph, secções interativas e modais
├── README.md                # Guia rápido de utilização e publicação
├── architecture.md          # Documentação técnica (este ficheiro)
├── assets/
│   ├── favicon.svg          # Ícone vetorial do site
│   ├── og-cover.png         # Cartão 1200x630 para pré-visualização social
│   ├── audio/
│   │   └── musica.mp3       # Banda sonora principal (+ voz.mp3 opcional)
│   └── photos/              # Fotografias otimizadas (.webp / .jpg) para capa e álbuns Polaroid
├── css/
│   ├── tokens.css           # Design tokens (:root), tipografia, cores e reset
│   ├── layout.css           # Ecrãs de entrada, header, hero e bottom-sheets
│   ├── components.css       # Todos os componentes visuais v6 (incluindo @property para tinta invisível)
│   └── editor.css           # Estilos isolados do Modo Edição (dock, sub-abas, multi-foto e mapa por toque)
└── js/
    ├── main.js              # Ponto de entrada e orquestração reativa dos módulos
    ├── data.js              # Fonte de verdade única de todo o conteúdo
    ├── store.js             # Estado em memória (structuredClone), migração automática e rascunho localStorage
    ├── utils.js             # Utilitários partilhados (escapeHtml, safeCssUrl e buildWhatsAppUrl)
    ├── access.js            # Ecrã inicial de PIN (Normal vs. Modo Edição)
    ├── gate.js              # Dupla confirmação "Amanda, amas-me?" com desbloqueio síncrono de áudio
    ├── audio.js             # Motor de áudio MP3 + Web Audio fallback + audio ducking para nota de voz
    ├── starfield.js         # Céu estrelado interativo em <canvas>
    ├── counter.js           # Contador vivo em 3 modos (imune a desvios de horário de verão)
    ├── wrapped.js           # Retrospetiva "O Nosso Wrapped" em 5 slides Stories + exportação PNG 1080x1920
    ├── dailynote.js         # Frasco de Bilhetes Diários ("O teu bilhete de hoje" + sorteio)
    ├── nightsky.js          # Mapa estelar astronómico real (J2000 -> Hora Sideral Local) + Fase da Lua em SVG
    ├── timeline.js          # Scroll progress, interlúdio palavra-a-palavra e capítulos com carrossel Polaroid
    ├── places.js            # Mapa noturno minimalista de Portugal em SVG com pins luminosos
    ├── constellation.js     # Constelação SVG interativa de 12 razões + botão de reinício + segredo final
    ├── heartbeat.js         # Experiência sensorial "Mantém premido" a 72 bpm com vibração háptica
    ├── scratch.js           # Raspadinhas douradas em <canvas> (destination-out) + atalho WhatsApp
    ├── dreams.js            # Lista filtrável de sonhos e promessas a dois (Prometido / Já vivemos)
    ├── letter.js            # Envelope 3D, selo de cera, P.S. em tinta invisível, nota de voz e cofre multi-vales
    ├── capsules.js          # Cartas "Abre Quando..." e Cápsulas do Tempo bloqueadas por data + WhatsApp
    └── editor.js            # Editor mobile completo (História · Surpresas · Textos · Guardar)
```