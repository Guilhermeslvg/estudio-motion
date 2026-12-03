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
