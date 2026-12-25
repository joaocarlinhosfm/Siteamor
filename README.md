# João & Amanda — Site Interativo (v4)

Estrutura modular em HTML5, CSS3 e JavaScript (ES Modules) otimizada para telemóvel e publicada na **Vercel** (`https://siteamanda-pied.vercel.app`).

## Códigos do ecrã inicial (`js/data.js`)
- **Código normal (`3110`):** abre a pergunta *"Amanda, amas-me?"* (dupla confirmação) e inicia a música diretamente no gesto de toque (compatível com iOS Safari e Android).
- **Código de edição (`9999`):** entra diretamente no **Módulo de Edição** (`js/editor.js`) para adicionar/reordenar painéis, pré-visualizar fotos de capa e capítulos, editar textos/códigos e exportar o novo `js/data.js`.

## Como publicar alterações feitas no telemóvel
1. Entra no site com o código de edição (`9999`).
2. Edita textos ou adiciona novos painéis e toca em **Guardar → Descarregar js/data.js**.
3. Substitui `js/data.js` no repositório GitHub e faz commit/push para atualizar automaticamente na Vercel.

## Música, ícones e fotos
- Banda sonora principal em `assets/audio/musica.mp3`.
- Favicon em `assets/favicon.svg` e imagem de partilha social (OpenGraph) em `assets/og-cover.png`.
- Coloca fotografias em `assets/photos/` (opcional; também podes carregar e comprimir diretamente pela galeria no editor).

## Testar localmente
```bash
python3 -m http.server 8000
```
