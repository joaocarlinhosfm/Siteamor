# Arquitetura do Projeto — João & Amanda (`v5`)

Este documento descreve a arquitetura técnica, o fluxo de dados e a organização modular do site interativo **João & Amanda**, desenvolvido 100% em **HTML5, CSS3 e JavaScript Vanilla (ES Modules)** para alojamento estático na **Vercel**, com foco total em utilização **mobile-first**.

---

## 1. Estrutura de Pastas e Ficheiros (`v5`)

```text
Siteamor/
├── index.html               # Estrutura semântica, meta OpenGraph, 9 secções e 3 modais bottom-sheet
├── README.md                # Guia rápido de utilização e publicação
├── architecture.md          # Documentação técnica (este ficheiro)
├── assets/
│   ├── favicon.svg          # Ícone vetorial do site
│   ├── og-cover.png         # Cartão 1200x630 para pré-visualização social (WhatsApp/Instagram)
│   ├── audio/
│   │   └── musica.mp3       # Banda sonora principal (+ voz.mp3 opcional)
│   └── photos/              # Fotografias otimizadas (.webp / .jpg) para capa e álbuns Polaroid
├── css/
│   ├── tokens.css           # Design tokens (:root), tipografia, cores e reset
│   ├── layout.css           # Ecrãs de entrada, header, hero e bottom-sheets
│   ├── components.css       # Contador, Polaroids, mapa SVG, constelação, sonhos, carta/voz, cápsulas e cofre
│   └── editor.css           # Estilos isolados do Modo Edição (dock, sub-abas, gestor multi-foto e mapa por toque)
└── js/
    ├── main.js              # Ponto de entrada e orquestração reativa de todos os módulos
    ├── data.js              # Fonte de verdade (textos, capítulos, mapa, sonhos, carta/voz, cápsulas, vales)
    ├── store.js             # Estado em memória (structuredClone), migração automática e rascunho localStorage
    ├── utils.js             # Utilitários partilhados (escapeHtml e safeCssUrl)
    ├── access.js            # Ecrã inicial de PIN (Normal vs. Modo Edição)
    ├── gate.js              # Dupla confirmação "Amanda, amas-me?" com desbloqueio síncrono de áudio
    ├── audio.js             # Motor de áudio MP3 + Web Audio fallback + audio ducking para nota de voz
    ├── starfield.js         # Céu estrelado interativo em <canvas>
    ├── counter.js           # Contador vivo em 3 modos (imune a desvios de horário de verão)
    ├── timeline.js          # Scroll progress, interlúdio palavra-a-palavra e capítulos com carrossel Polaroid
    ├── places.js            # Mapa noturno minimalista de Portugal em SVG com pins luminosos
    ├── constellation.js     # Constelação SVG interativa de 12 razões + segredo final
    ├── dreams.js            # Lista filtrável de sonhos e promessas a dois (Prometido / Já vivemos)
    ├── letter.js            # Envelope 3D, selo de cera, leitor de nota de voz e cofre multi-vales
    ├── capsules.js          # Cartas "Abre Quando..." e Cápsulas do Tempo bloqueadas por data
    └── editor.js            # Editor mobile completo (importado dinamicamente apenas com código 9999)
```

---

## 2. Responsabilidade dos Novos Módulos `v5`

| Módulo | Responsabilidade Principal |
| :--- | :--- |
| `timeline.js` | Suporta `chapters[].photos` com carrossel horizontal nativo (`scroll-snap-type: x mandatory`), controlos acessíveis e legendas Polaroid. |
| `places.js` | Desenha o contorno minimalista de Portugal Continental (`viewBox="0 0 240 460"`), rota tracejada dourada, pins interativos e ligação opcional a capítulos. |
| `dreams.js` | Filtra promessas (`Todos`, `Prometido`, `Já vivemos`) com indicador deslizante e resumo dinâmico. |
| `audio.js` + `letter.js` | Reproduz nota de voz (`letter.voiceUrl`) baixando suavemente a música principal para `16%` (*ducking*, ou pausa temporária automática no iOS Safari onde o volume é de hardware). |
| `capsules.js` | Gere envelopes `mood` (sempre abertos) e `date` (bloqueados até meia-noite local de `unlockDate`), persistindo cartas já lidas em `localStorage`. |
| `letter.js` (Cofre) | Suporta múltiplos códigos de 4 dígitos (`vault.vouchers`), dicas progressivas e carteira persistente de vales desbloqueados. |
| `editor.js` | Organiza toda a gestão em 4 botões na dock (**História**, **Textos**, **Cofre**, **Guardar**), incluindo upload multi-foto WebP, toque direto no mapa SVG e gravação de voz via `MediaRecorder`. |