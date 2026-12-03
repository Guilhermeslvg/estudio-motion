# Modelo: bonequinhos de feltro + telas reais do sistema (explicativo)

Evolução do `bonequinhos-feltro`: a historinha de lã abre e fecha, e no meio entram as **telas reais do produto** numa moldura de vidro, com zoom no ponto certo, destaque verde e etiqueta explicando. Voz realista (ElevenLabs, Amanda Kelly).
Primeiro uso: Conversa Hub (sistema do zap do Lukas), 2026-12-03. 1920x1080, 30 fps, 36 s.

## Sequência
1. feltro-1 dor (celular apitando) · 2. feltro-2 papelão de mensagens · 3. feltro-6 ela feliz no notebook ("tudo num lugar só")
4. tela visão geral ("Tudo num painel só") · 5. tela conversa com chatbot agendando ("Chatbot agenda sozinho ✓")
6. feltro-4 robô de joinha (respiro) · 7. tela chatbots ("4 tipos de bot no automático") · 8. tela relatórios ("Resposta em 6 min ⚡")
9. feltro-5 pódio #1 · 10. marca

## Telas reais (`telas/`, vão em `public/telas/`)
- Tiradas do sistema online, já logado pelo Guilherme, na aba do Chrome dele, print de 1470x716.
- **Dados de cliente nunca aparecem**: antes do print, script no console troca só na tela (DOM) nomes, mensagens, telefones, e-mails e empresa por fictícios (Clínica Sorriso, Mariana Alves...). O sistema é ao vivo e redesenha: usar MutationObserver pra reaplicar. A conversa é remontada inteira (cliente pede horário → bot oferece → confirma). Recolher o painel da direita (integração mostra dado real). F5 desfaz tudo.
- Não clicar em conversa não lida nem em botões de ação (Atender, Encerrar, enviar).
- Abrir a conversa pela aba "Bot" (filtro) pegando uma já lida.

## Cena `tela` (src/cenas.tsx → TelaReal)
Campos na trilha CENA: `tipo: "tela"`, `arquivo` (em public/telas), `foco: [x, y, w, h]` em pixels do print, `rotulo` (etiqueta). Entra inclinada, endireita, zoom no foco a partir de 28% da cena, escurece o resto e acende borda verde a 35–50%, etiqueta no topo a 45%.

## Voz
ElevenLabs, voz "Amanda Kelly" (id oi8rgjIfLgJRsQ6rbZh3), eleven_multilingual_v2, stability 0.45, similarity 0.8, style 0.25; cortar silêncio e loudnorm -16. A chave o Guilherme passa no chat; não salvar em arquivo. Falas em `modelos/_vozes/kelly-*.wav`.

## Legenda
Manrope 800 (fonte de título do Conversa Hub), 66 px, destaque na cor da marca com brilho (sem itálico). Grupos de 4 palavras.

## Montar
`python3 modelos/bonequinhos-telas-reais/show_telas.py` da raiz do estúdio (clipes feltro-1..6 em public/brutos, telas em public/telas, vozes kelly em public/voz).
Custo: 60 créditos Flow (6 vídeos Lite) + ~600 caracteres ElevenLabs.
