# Arquitetura do Projeto — João & Amanda (`v2`)

Este documento descreve a arquitetura técnica, o fluxo de dados e a organização modular do site interativo **João & Amanda**, desenvolvido 100% em **HTML5, CSS3 e JavaScript Vanilla (ES Modules)** para alojamento estático no **GitHub Pages**, com foco total em utilização **mobile-first**.

---

## 1. Visão Geral e Princípios

* **Zero dependências de build:** Não requer Webpack, Vite nem Node.js em produção. Todos os módulos JavaScript são carregados nativamente pelo browser com `<script type="module">`.
* **Mobile-first real:** Interface desenhada para uso com um dedo (`100dvh`, `env(safe-area-inset-*)`, modais em *bottom-sheet*, alvos táteis >= `44px`, sem dependência de *hover*).
* **Separação entre conteúdo e código:** Todos os textos, datas, caminhos de fotografias, música e códigos de acesso vivem num único ficheiro (`js/data.js`).
* **Edição isolada:** O módulo de edição (`js/editor.js` + `css/editor.css`) só é ativado quando o utilizador introduz o código de edição no ecrã inicial, mantendo a experiência da Amanda limpa e sem botões administrativos.

---

## 2. Estrutura de Pastas e Ficheiros

```text
joao-e-amanda/
├── index.html               # Estrutura semântica, ecrãs de entrada, secções e modais
├── README.md                # Guia rápido de utilização e publicação
├── architecture.md          # Documentação da arquitetura (este ficheiro)
├── assets/
│   ├── audio/
│   │   └── musica.mp3       # Banda sonora principal
│   └── photos/              # Fotografias otimizadas (.webp / .jpg) para capa e painéis
├── css/
│   ├── tokens.css           # Design tokens (:root), tipografia, cores e reset
│   ├── layout.css           # Ecrã de acesso, ecrã inicial, header, hero e bottom-sheets
│   ├── components.css       # Contador, interlúdio, painéis, constelação e carta 3D
│   └── editor.css           # Estilos isolados do Modo Edição (dock flutuante e formulários)
└── js/
    ├── main.js              # Ponto de entrada e orquestração dos módulos
    ├── data.js              # Fonte de verdade (textos, capítulos, razões, carta, códigos)
    ├── store.js             # Gestão de estado em memória + rascunho em localStorage
    ├── access.js            # Ecrã inicial de código (Normal vs. Modo Edição)
    ├── gate.js              # Ecrã opaco "Amanda, amas-me?" (dupla confirmação irónica)
    ├── audio.js             # Motor de áudio (MP3 + fallback Web Audio API)
    ├── starfield.js         # Céu estrelado interativo em <canvas>
    ├── counter.js           # Contador vivo em 3 modos (Tempo, Sinais, Contagem decrescente)
    ├── timeline.js          # Scroll fluído, interlúdio poético e painéis de capítulos
    ├── constellation.js     # Constelação SVG interativa de razões + progresso guardado
    ├── letter.js            # Selo de cera 3D, envelope, carta e cofre secreto
    └── editor.js            # Módulo dedicado à criação/edição de painéis, textos e exportação
```

---

## 3. Fluxo de Entrada e Controlo de Acesso

O site arranca sempre com o `<body>` bloqueado (`gate-locked`) e coberto pelo ecrã de código (`#access-screen`, 100% opaco):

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
       │        │ (Sim)
       │        ▼
       │   [js/audio.js] Inicia musica.mp3 (volume 100%)
       │        │
       │        ▼
       │   Acesso ao Site Completo (Modo Leitura)
       │
       └── Código de Edição (ex: 9999)
                │
                ▼
           Salta o gate.js → Ativa [js/editor.js]
                │
                ▼
           Site em Modo Edição (Dock flutuante + Edição direta nos painéis)
```

> **Nota de segurança:** Como o GitHub Pages serve ficheiros estáticos públicos, o ecrã de código funciona como uma camada de experiência e organização (separar a visita romântica da gestão de conteúdos), não como encriptação criptográfica.

---

## 4. Arquitetura de Estado e Persistência

Como não existe base de dados nem backend no GitHub Pages, o fluxo de dados segue o modelo **Static-First com Rascunho Local**:

1. **Fonte de Verdade (`js/data.js`):** Exporta o objeto `HISTORIA_DATA` com toda a configuração publicada.
2. **Store Reativo (`js/store.js`):**
   * Carrega `HISTORIA_DATA` no arranque.
   * No Modo Edição, funde automaticamente qualquer rascunho guardado em `localStorage` para não perderes alterações ao recarregar o telemóvel.
   * Notifica os módulos de UI (`timeline.js`, `constellation.js`, `letter.js`, `main.js`) para re-renderizarem em tempo real sempre que editas um texto ou painel.
3. **Publicação (`js/editor.js`):**
   * Ao terminar a edição, o botão **Guardar** gera um ficheiro `js/data.js` atualizado (para download ou cópia direta).
   * Basta substituir `js/data.js` no repositório (e colocar novas fotos em `assets/photos/`) e fazer `git push`.

---

## 5. Responsabilidade de Cada Módulo JavaScript

| Módulo | Responsabilidade Principal | Dependências |
| :--- | :--- | :--- |
| `main.js` | Inicializa o store, aplica o Hero, configura o scroll do header e liga todos os módulos. | Todos os módulos |
| `store.js` | Gere o estado atual, subscrições de atualização (`subscribe`) e persistência de rascunho. | `data.js` |
| `access.js` | Teclado numérico mobile + teclado físico; valida o código Normal vs. Edição. | `store.js` |
| `gate.js` | Gere os 2 passos da pergunta inicial e o comportamento fugidio do botão *"Não"*. | `store.js` |
| `audio.js` | Reproduz `assets/audio/musica.mp3` após interação do utilizador; usa Web Audio API como reserva caso o MP3 não exista. | `store.js` |
| `starfield.js` | Renderiza e anima o céu estrelado em `<canvas>` com reação ao toque/cursor e `devicePixelRatio`. | Nenhuma |
| `counter.js` | Calcula diferença de calendário exata desde `startDate`, sinais simbólicos e contagem decrescente. | `store.js` |
| `timeline.js` | Barra de progresso de leitura, animação palavra-a-palavra do interlúdio no scroll e cartazes de capítulos + modal. | `store.js` |
| `constellation.js` | Renderiza estrelas e ligações em SVG, guarda progresso em `localStorage` e desbloqueia a nota secreta final. | `store.js` |
| `letter.js` | Animação de fissura/partículas do selo de cera, abertura 3D do envelope, revelação da carta e cofre secreto. | `store.js` |
| `editor.js` | Interface de gestão de painéis (criar, editar, reordenar, apagar, carregar fotos), textos, códigos e exportação de `data.js`. | `store.js` |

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

## 7. Fluxo de Desenvolvimento no GitHub Codespaces

1. **Testar localmente (obrigatório servidor HTTP devido a ES Modules):**
   ```bash
   python3 -m http.server 8000
   ```
2. **Atualizar conteúdo:**
   * Entrar com o código de edição (`9999`), editar no browser e exportar o novo `js/data.js`, **ou** editar `js/data.js` diretamente no Codespaces.
3. **Publicar no GitHub Pages:**
   ```bash
   git add .
   git commit -m "Atualização de conteúdos"
   git push
   ```