# estúdio · motion

Editor de vídeo que roda **no seu computador**, em cima do [Remotion](https://www.remotion.dev). Você monta o vídeo numa timeline (vídeo, motion, texto, personagem e som) e pode pedir edições pra um agente de IA (Claude Code), que mexe no projeto enquanto você vê as setinhas trabalhando.

Nada fica na nuvem: o editor abre em `localhost`, os vídeos ficam nas suas pastas e o render sai no seu Mac/PC.

## Rodar

Precisa de Node 20+ e do Google Chrome.

```bash
git clone https://github.com/Guilhermeslvg/estudio-motion.git
cd estudio-motion
npm install
npm run editor
```

Abre http://localhost:5190. Na primeira vez o editor começa com um vídeo de exemplo.

## Pastas

| pasta | o que vai nela |
|---|---|
| `public/brutos/` | seus vídeos gravados (aparecem na aba Vídeos) |
| `public/sfx/` | efeitos sonoros (.mp3/.wav) |
| `public/personagens/` | personagens (.svg/.png) |
| `src/projeto.json` | o seu vídeo; o editor salva aqui sozinho |
| `saida/` | os MP4 renderizados |

## O que dá pra fazer

- Trilhas: **vídeo**, **voz** (narração), **motion**, **texto**, **personagem** e **som**.
- Motion: zoom, título animado, etiqueta, e transições chicote, flash, fade preto e vazamento de luz.
- Agentes ao vivo: Montador, Legendas, Transições, Motion, Som, Narrador e Diretor editam juntos, cada um com sua setinha (roteiro em `pedidos/show.json`).
- `tools/preparar.py <vídeo>` converte o vídeo, transcreve a fala (faster-whisper) e acha as pausas.

## Atalhos

Espaço toca/pausa · `S` corta na agulha · `⌫` apaga · `⌘Z` desfaz · setas andam quadro a quadro.

## Agentes

Escreva o pedido na caixa **Agente** e, no Claude Code aberto na pasta do projeto, diga "faz os pedidos do estúdio". As regras estão no `CLAUDE.md`.

## Render

O botão **Renderizar** gera o MP4 em `saida/`. O render usa o Google Chrome instalado (`remotion.config.ts`); no Windows, troque o caminho do Chrome nesse arquivo.

O Remotion tem licença própria: uso grátis para pessoas e empresas pequenas; veja https://www.remotion.dev/license.
