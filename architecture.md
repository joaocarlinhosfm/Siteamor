# Arquitetura do Projeto — João & Amanda (`v4`)

Este documento descreve a arquitetura técnica, o fluxo de dados e a organização modular do site interativo **João & Amanda**, desenvolvido 100% em **HTML5, CSS3 e JavaScript Vanilla (ES Modules)** para alojamento estático na **Vercel** (ou GitHub Pages), com foco total em utilização **mobile-first**.

---

## 1. Visão Geral e Princípios

* **Zero dependências de build:** Não requer Webpack, Vite nem Node.js em produção. Todos os módulos JavaScript são carregados nativamente pelo browser com `<script type="module">`.
* **Mobile-first real:** Interface desenhada para uso com um dedo (`100dvh`, `env(safe-area-inset-*)`, modais em *bottom-sheet*, alvos táteis >= `44px`, sem dependência de *hover* e início síncrono de áudio compatível com iOS Safari).
* **Separação entre conteúdo e código:** Todos os textos, datas, caminhos de fotografias, música e códigos de acesso vivem num único ficheiro (`js/data.js`).
* **Edição isolada (carregamento diferido):** O módulo de edição (`js/editor.js`) só é importado dinamicamente (`import('./editor.js')`) quando o utilizador introduz o código de edição no ecrã inicial, mantendo a experiência da Amanda limpa e leve.

---

## 2. Estrutura de Pastas e Ficheiros

```text
Siteamor/
├── index.html               # Estrutura semântica, meta OpenGraph, ecrãs de entrada, secções e modais
├── README.md                # Guia rápido de utilização e publicação
├── architecture.md          # Documentação da arquitetura (este ficheiro)
├── assets/
│   ├── favicon.svg          # Ícone vetorial do site
│   ├── og-cover.png         # Cartão 1200x630 para pré-visualização em partilhas (WhatsApp/Instagram)
│   ├── audio/
│   │   └── musica.mp3       # Banda sonora principal
│   └── photos/              # Fotografias otimizadas (.webp / .jpg) para capa e painéis
├── css/
│   ├── tokens.css           # Design tokens (:root), tipografia, cores e reset
│   ├── layout.css           # Ecrã de acesso, ecrã inicial, header, hero e bottom-sheets
│   ├── components.css       # Contador, interlúdio, painéis, constelação e carta 3D
│   └── editor.css           # Estilos isolados do Modo Edição (dock flutuante, animações e formulários)
└── js/
    ├── main.js              # Ponto de entrada e orquestração dos módulos
    ├── data.js              # Fonte de verdade (textos, capítulos, razões, carta, códigos)
    ├── store.js             # Gestão de estado em memória (structuredClone) + rascunho em localStorage
    ├── utils.js             # Utilitários partilhados de segurança (escapeHtml e safeCssUrl)
    ├── access.js            # Ecrã inicial de código (Normal vs. Modo Edição)
    ├── gate.js              # Ecrã opaco "Amanda, amas-me?" (dupla confirmação irónica)
    ├── audio.js             # Motor de áudio (MP3 + fallback Web Audio API)
    ├── starfield.js         # Céu estrelado interativo em <canvas>
    ├── counter.js           # Contador vivo em 3 modos (imune a mudanças de horário de verão)
    ├── timeline.js          # Scroll fluído, interlúdio poético e painéis de capítulos
    ├── constellation.js     # Constelação SVG interativa de razões + progresso guardado
    ├── letter.js            # Selo de cera 3D, envelope, carta e cofre secreto
    └── editor.js            # Módulo dedicado à criação/edição de painéis, capa, textos e exportação
```

---

## 3. Fluxo de Entrada e Controlo de Acesso

O site arranca sempre com o `<body>` bloqueado (`gate-locked`) e coberto pelo ecrã de código (`#access-gate`, 100% opaco):

```text
Abertura do Link
       │
       ▼
[js/access.js] Ecrã de Código (4 dígitos)
       │
       ├── Código Normal (ex: 3110)
       │        │
       │        ▼
       │   [js/gate.js] Pergunta 1: "Amanda, amas-me?"
       │        │ (Sim)
       │        ▼
       │   [js/gate.js] Pergunta 2 (irónica): "Tens mesmo a certeza?"
       │        │ (Sim — gesto síncrono)
       │        ▼
       │   [js/audio.js] Inicia assets/audio/musica.mp3 no mesmo evento de toque
       │        │
       │        ▼
       │   Acesso ao Site Completo (Modo Leitura)
       │
       └── Código de Edição (ex: 9999)
                │
                ▼
           Salta o gate.js → Importa dinamicamente [js/editor.js]
                │
                ▼
           Site em Modo Edição (Dock flutuante + Edição direta nos painéis)
```

> **Nota de privacidade:** Num repositório público ou alojamento estático, o ecrã de código funciona como uma camada de experiência e organização (separar a visita romântica da gestão de conteúdos), não como encriptação criptográfica. Para ocultar o código-fonte de terceiros, basta manter o repositório privado no GitHub ligado à Vercel.

---

## 4. Arquitetura de Estado e Persistência

Como não existe base de dados nem backend, o fluxo de dados segue o modelo **Static-First com Rascunho Local**:

1. **Fonte de Verdade (`js/data.js`):** Exporta o objeto `HISTORIA_DATA` com toda a configuração publicada.
2. **Store Reativo (`js/store.js`):**
   * Carrega `HISTORIA_DATA` no arranque usando `structuredClone`.
   * Funde qualquer rascunho guardado em `localStorage` para preservar alterações locais.
   * Deteta automaticamente caso o limite de quota do `localStorage` (~5 MB com várias fotos Base64) seja atingido, mantendo o estado em memória e avisando no editor para exportar `data.js` antes de fechar a página.
   * Notifica os módulos de UI (`timeline.js`, `constellation.js`, `letter.js`, `counter.js`, `main.js`) para re-renderizarem em tempo real.
3. **Publicação (`js/editor.js`):**
   * Ao terminar a edição, o botão **Guardar** gera um ficheiro `js/data.js` atualizado (para download ou cópia direta).
   * Basta substituir `js/data.js` no repositório (e colocar novas fotos em `assets/photos/`) e fazer `git push` para `main`.

---

## 5. Responsabilidade de Cada Módulo JavaScript

| Módulo | Responsabilidade Principal | Dependências |
| :--- | :--- | :--- |
| `main.js` | Inicializa o store, aplica o Hero, configura o scroll do header e liga todos os módulos. | Todos os módulos |
| `store.js` | Gere o estado atual, subscrições (`subscribe`), persistência de rascunho e deteção de quota cheia. | `data.js` |
| `utils.js` | Sanitização consistente de atributos/texto HTML (`escapeHtml`) e URLs CSS (`safeCssUrl`). | Nenhuma |
| `access.js` | Teclado numérico mobile + teclado físico; valida o código Normal vs. Edição. | `store.js` |
| `gate.js` | Gere os 2 passos da pergunta inicial, o botão *"Não"* fugidio e o disparo síncrono do áudio. | `store.js` |
| `audio.js` | Reproduz `assets/audio/musica.mp3` após interação do utilizador; usa Web Audio API como reserva. | `store.js` |
| `starfield.js` | Renderiza e anima o céu estrelado em `<canvas>` com reação ao toque/cursor e `devicePixelRatio`. | Nenhuma |
| `counter.js` | Calcula diferença de calendário local exata desde `startDate` (sem desfasamento DST) e formata datas via `Intl.DateTimeFormat`. | `store.js` |
| `timeline.js` | Barra de progresso de leitura, animação palavra-a-palavra do interlúdio no scroll e cartazes de capítulos + modal. | `store.js`, `utils.js` |
| `constellation.js` | Renderiza estrelas e ligações em SVG, guarda progresso em `localStorage` e desbloqueia a nota secreta final. | `store.js` |
| `letter.js` | Animação de fissura/partículas do selo de cera, abertura 3D do envelope, revelação da carta e cofre secreto. | `store.js`, `utils.js` |
| `editor.js` | Interface de gestão de painéis, pré-visualização de capa e capítulos, textos, códigos e exportação de `data.js`. | `store.js`, `utils.js` |

---

## 6. Design System e Performance

* **Paleta "Pôr do Sol e Luz de Velas" (`css/tokens.css`):**
  * Fundo base: `#07090E`
  * Superfícies: `#10141F` / `#161C2B`
  * Texto principal: `#F5F2EB` | Secundário: `#9EA6B8`
  * Destaque único: `#E5B474` (âmbar dourado)
* **Tipografia:** `Cormorant Garamond` (títulos editoriais) + `Plus Jakarta Sans` (leitura e controlos), com `font-variant-numeric: tabular-nums` no contador.
* **Acessibilidade e Movimento:**
  * Todas as animações usam propriedades compostas pela GPU (`transform`, `opacity`) e `requestAnimationFrame` no scroll.
  * Respeita `@media (prefers-reduced-motion: reduce)` desligando animações contínuas e transições longas.

---

## 7. Fluxo de Desenvolvimento e Publicação

1. **Testar localmente (obrigatório servidor HTTP devido a ES Modules):**
   ```bash
   python3 -m http.server 8000
   ```
2. **Atualizar conteúdo:**
   * Entrar com o código de edição (`9999`), editar no browser e exportar o novo `js/data.js`, **ou** editar `js/data.js` diretamente.
3. **Publicar na Vercel (via GitHub `main`):**
   ```bash
   git add .
   git commit -m "Atualização de conteúdos"
   git push origin main
   ```