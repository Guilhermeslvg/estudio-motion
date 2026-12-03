# Modelo: historinha em motion puro (celular → lista → painéis → robô → pódio → marca)

Mesma estrutura dos bonequinhos de feltro, mas tudo desenhado em código (sem IA, custo zero).
Primeiro uso: Conversa Hub, 2026-12-03. 1920x1080, 30 fps, 21 s.

## Cenas (`tipo` da trilha CENA, em `src/cenas.tsx`)
- `zap`: celular tremendo, contador 1 → 99+, balões de mensagem pipocando, ondas vermelhas.
- `lista`: lista infinita de mensagens "sem resposta" rolando em perspectiva + contador vermelho.
- `paineis`: painéis de vidro verdes (WhatsApp conectado, Chatbot ligado, Fila 12 → 0, Agenda enchendo, CRM, Campanha).
- `robo`: robô de formas com a conversa "tem horário amanhã?" → "Marcado ✓", com digitando…
- `podio`: pódio #1 verde, agenda da semana enchendo, gráfico subindo, confete.
- `marca`: C em gradiente + "conversa." + frase + "Chama no zap".

## Reusar
Copiar `projeto.json` pra `src/projeto.json` e as vozes `modelos/_vozes/conversa-b-*.wav` pra `public/voz/`. Pra outro cliente: trocar os textos dentro das cenas e as cores do objeto `V`.
