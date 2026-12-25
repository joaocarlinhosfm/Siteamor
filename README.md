# João & Amanda — Site Interativo (v2)

Estrutura modular em HTML5, CSS3 e JavaScript (ES Modules) otimizada para telemóvel e GitHub Pages.

## Códigos do ecrã inicial (`js/data.js`)
- **Código normal (`3110`):** abre a pergunta "Amanda, amas-me?" (dupla confirmação) e inicia a música ao entrar no site.
- **Código de edição (`9999`):** entra diretamente no **Módulo de Edição** (`js/editor.js`) para adicionar novos painéis, editar fotos, textos, códigos e exportar o novo `js/data.js`.

## Como publicar alterações feitas no telemóvel
1. Entra no site com o código de edição (`9999`).
2. Edita textos ou adiciona novos painéis e toca em **Guardar → Descarregar js/data.js**.
3. Substitui `js/data.js` no repositório GitHub e faz commit/push.

## Música e fotos
- Coloca a música em `assets/audio/musica.mp3` (ou `musica.mp3` na raiz).
- Coloca fotografias em `assets/photos/` (opcional, também podes carregar diretamente pela galeria no editor).

## Testar no GitHub Codespaces
```bash
python3 -m http.server 8000
```
