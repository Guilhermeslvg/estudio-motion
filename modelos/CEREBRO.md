# Cérebro de modelos de vídeo

Todo vídeo que vira modelo fica aqui, numa pasta própria, pra refazer com outro tema sem começar do zero.
LER ESTE ARQUIVO antes de criar qualquer vídeo no estúdio: talvez já exista um modelo que serve.

## Modelos

| Modelo | Pasta | Estilo | Custo | Duração | Primeiro uso |
|---|---|---|---|---|---|
| Bonequinhos de feltro | `bonequinhos-feltro/` | personagem de lã (Flow) + motion por cima | ~50 créditos Flow | 20 s | Conversa Hub, 2026-12-03 |
| Cards de vidro neon | `cards-neon/` | cards neon dor → virada → solução, só código | 0 | 23,5 s | Conversa Hub, 2026-12-03 |
| Feltro + telas reais (explicativo) | `bonequinhos-telas-reais/` | historinha de lã + prints reais do sistema com zoom e etiqueta, voz ElevenLabs | ~60 créditos Flow + ElevenLabs | 36 s | Conversa Hub, 2026-12-03 |
| Historinha em motion | `historinha-motion/` | celular, lista, painéis, robô, pódio, só código | 0 | 21 s | Conversa Hub, 2026-12-03 |

## O que cada pasta tem
- `MODELO.md`: referência (link), estrutura cena por cena, prompts, tempos, custo e pendências.
- `projeto.json`: o projeto final do editor (copiar pra `src/projeto.json` pra abrir).
- `show.json` / script `.py`: os passos dos agentes, pra montar de novo ao vivo.
- `clipes/`: vídeos gerados (quando tem IA).

## Compartilhado
- `_vozes/`: narrações já geradas (Luciana do Mac).
- `_backups/`: projetos antigos guardados com nome (ISS olimpíadas, Lucas, Cobro).
- As cenas de motion ficam em `src/cenas.tsx` (tipos: zap, lista, paineis, robo, podio, marca, abertura, dor1-3, virada, solucoes, tela).
- Legenda padrão: Manrope 800, destaque na cor da marca com brilho (o Guilherme pediu fonte que combine; a antiga era Bricolage + serifa itálica).

## Regra
Fez um vídeo novo num estilo que ainda não está aqui → criar a pasta do modelo com MODELO.md, projeto.json e show/script, e acrescentar uma linha na tabela.
