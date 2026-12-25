# João & Amanda — Site Interativo (v5)

Estrutura modular em HTML5, CSS3 e JavaScript (ES Modules) otimizada para telemóvel e publicada na **Vercel** (`https://siteamanda-pied.vercel.app`).

## O que inclui a `v5`
- **Abertura reservada (`3110`):** PIN animado, dupla confirmação romântica/irónica e arranque síncrono da música (compatível com iOS Safari e Android).
- **Contador Vivo & Interlúdio Poético:** contagem exata desde `31 de outubro de 2025` (sem desvio de horário de verão) e texto iluminado palavra a palavra no scroll.
- **Capítulos com Galeria Polaroid:** suporte a múltiplas fotografias deslizáveis (`scroll-snap`) com legendas individuais em cada capítulo.
- **Mapa Noturno de Portugal:** contorno minimalista em SVG com pins dourados nos vossos lugares especiais e ligação direta aos capítulos.
- **Constelação *"Porque te amo"*:** 12 estrelas interativas em SVG com mensagem secreta ao iluminar o céu completo.
- **Sonhos a Dois (*"O que ainda vamos viver"*):** lista filtrável entre promessas futuras (*Prometido*) e memórias cumpridas (*Já vivemos*).
- **Carta Selada a Cera 3D + Nota de Voz:** envelope 3D com selo quebrável e leitor de nota de voz opcional com redução suave do volume da música (*audio ducking*).
- **Cartas *"Abre Quando..."* & Cápsulas do Tempo:** envelopes abertos por estado de espírito e cápsulas bloqueadas até uma data específica.
- **Cofre Secreto Multi-Vales:** múltiplos códigos de 4 dígitos (`3110`, `1510`, `2025`, etc.) que desbloqueiam uma carteira de Vales Surpresa dourados.

## Modo de Edição no telemóvel (`9999`)
1. Introduz `9999` no ecrã inicial.
2. Usa a barra inferior (**História** · **Textos** · **Cofre** · **Guardar**) para gerir capítulos/fotos Polaroid, tocar no mapa para marcar novos lugares, atualizar sonhos, gravar nota de voz pelo microfone, criar novas cartas/cápsulas ou vales secretos.
3. Toca em **Guardar → Descarregar js/data.js**, substitui `js/data.js` no repositório GitHub e faz `git push` para publicar na Vercel.

## Testar localmente
```bash
python3 -m http.server 8000
```
