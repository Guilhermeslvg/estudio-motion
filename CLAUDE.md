# estúdio · motion

Editor de vídeo próprio do Guilherme, no estilo do "levilab motion": menus Arquivo · Editar · Ver · Cena · Personagem · Som · Agentes, biblioteca, prévia, propriedades, agente, cores e timeline.

- `npm run editor` abre o editor em http://localhost:5190 (Vite + @remotion/player).
- `npm run studio` abre o Remotion Studio na porta 5191, se precisar.
- O vídeo inteiro vive em `src/projeto.json` (cenas, textos, personagens, sons, cores). A composição é `src/Video.tsx`.
- O editor salva sozinho no `projeto.json` (com backup em `pedidos/backups/`) e puxa sozinho a cada 2 s qualquer mudança feita no arquivo.
- Sons ficam em `public/sfx/` e personagens em `public/personagens/`: o que entrar nessas pastas aparece na biblioteca.
- O render usa o Google Chrome do Mac (`remotion.config.ts`), porque o Chrome Headless Shell cai neste Mac.

## Pedidos do agente

Quando o Guilherme falar "faz os pedidos do estúdio" (ou parecido):
1. Ler `pedidos/pedidos.json` e pegar os que estão com `status: "novo"`.
2. Pôr `status: "fazendo"`, fazer a mudança em `src/projeto.json` (ou em `src/Video.tsx` se precisar de efeito novo). O campo `frame` diz em que ponto do vídeo ele estava.
3. Pôr `status: "feito"` e uma `resposta` curta dizendo o que mudou. O editor mostra na hora.

## Editar um vídeo com os agentes na tela (o jeito principal)

Quando o Guilherme mandar um vídeo + o que quer ("edita esse", "põe legenda e motion"):
1. Conferir que o editor tá aberto (`npm run editor`, porta 5190) e abrir http://localhost:5190 no Chrome dele.
2. `~/.local/tools/whisper/bin/python tools/preparar.py <video>` (o Python do Whisper do Mac dele): converte, transcreve, acha silêncios e zera o projeto no formato certo. Recarregar a aba.
3. Escrever `pedidos/show.json` com um `id` novo e os `passos` de cada agente (Montador, Legendas, Motion, Som, Diretor). O editor roda sozinho e mostra as setinhas. Operações: add, set, remove, split, move, seek, play, nada (ver `Op` em editor/App.tsx). Ids de clipes são escolhidos no show.
   - Montador: add do vídeo (css `[data-video="<arquivo>"] button`), split/remove/move pra cortar silêncio e erro.
   - Legendas: textos de 2 a 6 palavras nos tempos da transcrição (já descontando os cortes), com `destaque` na palavra-chave.
   - Motion: zoom (forca 0.08 a 0.26) nas palavras fortes, flash nos cortes, título com *palavra* no fim.
   - Som: clique.wav nos zooms, swoosh.wav nos cortes, subida.wav antes do ponto alto, sino.wav no final (volume 0.4 a 0.6).
   - Transições: chicote, flash, preto ou luz em cada corte (tipo no motion, centrado no corte).
   - Narrador (se pedirem voz): gerar as falas com `say -v Luciana -r 185` (grátis) em public/voz/, normalizar com ffmpeg (loudnorm) e pôr na trilha `voz` (arquivo `voz/<nome>.wav`, campo `texto`). Abaixar o volume do vídeo pra ~0.3. Voz realista (ElevenLabs/Higgsfield) é paga: explicar o custo antes.
   - Legendas acompanham a narração quando tiver voz.
   - Use `aguardar: ["Montador"]` no primeiro passo dos agentes que dependem do corte; o Diretor aguarda todos e dá play.
4. Acompanhar com print e depois perguntar se renderiza.

## Cérebro de modelos (`modelos/CEREBRO.md`)
- Antes de criar vídeo, ler `modelos/CEREBRO.md`: pode já ter um modelo pronto (bonequinhos de feltro, cards neon, historinha em motion).
- Todo vídeo novo num estilo novo vira modelo: pasta em `modelos/<nome>/` com MODELO.md (referência, cenas, prompts, tempos, custo), projeto.json e show/script; e uma linha na tabela do CEREBRO.md.
- `pedidos/backups/` só guarda os 30 últimos automáticos (`projeto-<número>.json`). Projeto que importa vai pra `modelos/`.
- Antes de zerar o projeto pra um vídeo novo, guardar o atual em `modelos/_backups/` com nome.
- Só rodar os agentes na tela com o ok do Guilherme: o pessoal dele assiste ao vivo.
