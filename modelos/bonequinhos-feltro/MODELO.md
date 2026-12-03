# Modelo: bonequinhos de feltro (historinha de 5 cenas + marca)

Referência: pin do Pinterest 686939749463536475 (anúncio de SEO com bonequinho de lã, 8 s).
Primeiro uso: Conversa Hub (sistema do zap do Lukas), 2026-12-03. 1920x1080, 30 fps, 20 s.

## Estrutura (o que faz ele funcionar)
1. **Dor**: personagem no trabalho, de cara feia (celular vibrando).
2. **Problema exagerado**: ela no chão desenrolando um papelão gigante (mensagens sem resposta).
3. **Ferramenta**: fundo azul-escuro, painéis de vidro brilhando em volta, ela toca num e acende.
4. **Mascote/produto**: robozinho de lã com raios atrás, de triste pra joinha.
5. **Resultado**: ela de braço cruzado no pódio #1 numa cidadezinha de lã, confete.
6. **Marca**: cena `marca` do nosso editor (logo + frase + "Chama no zap").

## Custo
Imagens (Nano Banana 2.1, 16:9) = 0 crédito. Vídeos Veo 3.1 Lite, Frames, 16:9, 8 s, x1 = 10 créditos cada → 50 no total.
Projeto do Flow: https://flow.google.com/project/ff619976-b837-4fad-9892-697bf83cb594

## Como fazer no Flow
1. Imagem 16:9 da cena 1 (cria a personagem). As outras: `+` → buscar a imagem da cena 1 → "Incluir no comando" → prompt começando com "Same exact felt woman character from the reference (...)". A referência some depois de enviar: anexar de novo a cada cena.
2. Vídeo → Frames → Veo 3.1 - Lite → Início = imagem da cena. Prompt sempre termina com "No speech, no dialogue, no music, only <som ambiente>. No on-screen text, no subtitles." (a voz é a nossa).
3. Baixar: abrir o vídeo → ícone de download no topo → 720p. O botão de download da lista não baixa. Pra pular entre vídeos, usar a faixa de miniaturas do topo.
4. Conferir com folha de quadros (ffmpeg fps=0.5, tile=4x1) antes de montar.

## Prompts usados (trocar só o que for do cliente)
Estilo fixo: "Cute 3D felt and wool stop-motion style, handmade needle-felted miniature ... highly detailed wool fibers texture ... Horizontal 16:9. No readable text, no letters, no logos."

- **Cena 1 (imagem)**: young adult woman clinic receptionist made of soft wool felt: curly dark brown yarn hair in a bun, round black glasses, mint green knitted cardigan over white blouse, felt name badge with no text; cozy wooden desk, grey felt laptop, felt smartphone with glowing red notification dot; stressed and annoyed, frowning, hand on forehead; cozy felt clinic reception, plant, shelves, warm lamp light.
- **Cena 2 (imagem + ref)**: kneels on beige felt carpet unrolling an extremely long paper scroll across the floor, covered with rows of small grey chat bubbles (no text); overwhelmed, mouth open; low three-quarter angle; sofa, plant, bookshelf, window light.
- **Cena 3 (imagem + ref)**: full body, stands calm and smiling on dark navy felt floor, navy studio, surrounded by floating translucent holographic glass panels glowing emerald green and mint (chat bubbles, calendar with checks, upward charts, toggle, connected dot; no text/numbers).
- **Cena 4 (imagem, sem ref)**: friendly small robot of cream white wool felt, grey knitted arms/legs, dark felt screen face with big glowing mint eyes and smile, antenna with glowing emerald ball, green speech-bubble badge on chest; thumbs up, holds a felt card with no text; bright radiating sunburst rays in emerald and mint with felt stars.
- **Cena 5 (imagem + ref)**: full body, arms crossed, big smile on top of the tallest middle block of a cream felt podium (1 no meio, 2 à esquerda, 3 à direita); miniature felt town, red roofs, round trees, little road, light blue felt sky with clouds. "Only the numbers 1, 2 and 3, no other text".
- **Animações**: 1 celular vibrando, ela revira os olhos e esfrega a testa, push in lento · 2 continua desenrolando, balança a cabeça · 3 painéis flutuam, ela toca um e ele brilha, órbita lenta · 4 robô de preocupado pra sorriso, pula, joinha, raios girando · 5 sorri, acena com a cabeça, pisca, confete verde caindo.

## Montagem no editor
`python3 modelos/bonequinhos-feltro/show_feltro.py` (rodar da raiz do estúdio; os clipes precisam estar em `public/brutos/feltro-1..5.mp4`, cópia em `clipes/`).
Cortes usados (início no clipe, duração): 1 → 0 s, 2,8 s · 2 → 0,5 s, 3,4 s · 3 → 2 s, 3,9 s · 4 → 1,5 s, 3,4 s · 5 → 0 s, 3,5 s · marca 3 s.
Vídeo com volume 0,25 (som ambiente do Veo), voz da Luciana, legenda em 2–3 pedaços por fala, chicote nos cortes 1–3, flash nos cortes 4–5, zoom 0,12 no joinha e 0,1 no pódio, swoosh/clique/subida/sino.
O play do Diretor às vezes não pega (o Chrome bloqueia áudio sem clique): apertar o play.
