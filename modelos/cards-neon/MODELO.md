# Modelo: cards de vidro neon (dor → virada → solução)

Referência: pin do Pinterest 909023506061744820 ("Motion is the new first impression", anúncio de trading, 46 s, 9:16): cards de vidro com borda neon empilhando, gráfico de velas, fundo preto, logo no fim com setas.
Primeiro uso: Conversa Hub, 2026-12-03. 1920x1080, 30 fps, 23,5 s. Tudo em código (sem IA de imagem), custo zero.

## Estrutura
1. `abertura`: bola de luz estoura + título grande com a palavra da dor em vermelho.
2. `dor1`, `dor2`, `dor3`: um card vermelho por dor, entra pela direita e os anteriores ficam apagados à esquerda (fileira horizontal). Gráfico de velas caindo.
3. `virada`: os cards giram e viram verdes ("Respondido", "Cliente voltou"...) + "isso muda."
4. `solucoes`: 5 cards verdes (funções reais do produto) entrando em sequência com gráfico subindo + "Tudo num lugar só."
5. `marca`: logo + frase + "Chama no zap".

## Onde mexer
- Textos das dores e soluções: `DORES` e `SOLUCOES` em `src/cenas.tsx`. Cores: objeto `V` (verde do Conversa Hub).
- Projeto pronto: `projeto.json` (copiar pra `src/projeto.json`). Vozes: `modelos/_vozes/conversa-a-*.wav` → `public/voz/`.

## Pendência
A cena `solucoes` ficou preta na prévia (por volta de 15 s). Investigar antes de reusar.
