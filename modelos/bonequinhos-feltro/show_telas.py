"""Bonequinhos de feltro + telas reais do Conversa Hub + voz da Kelly (ElevenLabs).
Rodar da raiz do estúdio: python3 modelos/bonequinhos-feltro/show_telas.py"""
import json, time, subprocess

def dur(f):
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode()) * 30)

# (tipo, arquivo, de, frames, nome, voz, fala, rótulo, foco)
seq = [
    ("video", "feltro-1.mp4", 0, 54, "estressada", "kelly-01", "Teu WhatsApp não para de apitar?", None, None),
    ("video", "feltro-2.mp4", 15, 84, "papelão de mensagens", "kelly-02", "Cliente pedindo horário... e ficando sem resposta.", None, None),
    ("video", "feltro-6.mp4", 0, 90, "feliz no notebook", "kelly-03", "Com o Conversa Hub, todo atendimento cai num lugar só.", None, None),
    ("tela", "visao-geral.jpg", 0, 177, "tela: visão geral", "kelly-t1", "Num painel só, você vê tudo: conversas abertas, quem tá esperando e o que já foi resolvido.", "Tudo num painel só", [897, 92, 543, 306]),
    ("tela", "conversa.jpg", 0, 185, "tela: conversa", "kelly-t2", "O cliente chama, o chatbot responde na hora, oferece os horários e já confirma o agendamento.", "Chatbot agenda sozinho ✓", [408, 170, 980, 330]),
    ("video", "feltro-4.mp4", 60, 50, "robô de joinha", None, None, None, None),
    ("tela", "chatbot.jpg", 0, 155, "tela: chatbots", "kelly-t3", "Bots de atendimento, campanha, pós-venda e reengajamento, trabalhando sozinhos.", "4 tipos de bot no automático", [295, 224, 1120, 440]),
    ("tela", "relatorios.jpg", 0, 140, "tela: relatórios", "kelly-t4", "E os relatórios mostram o tempo de resposta e o desempenho de cada atendente.", "Resposta em 6 min ⚡", [270, 484, 280, 205]),
    ("video", "feltro-5.mp4", 0, 83, "pódio #1", "kelly-05", "Agenda cheia, e você na frente da concorrência.", None, None),
    ("marca", None, 0, 72, "conversa.", "kelly-06", "Conversa Hub. Ninguém fica esperando.", None, None),
]
ini, t = [], 0
for s in seq:
    ini.append(t); t += s[3]
total = t
base = {"nome": "conversa-hub · feltro + telas reais", "fps": 30, "largura": 1920, "altura": 1080, "duracao": total,
        "cores": {"fundo": "#08150f", "texto": "#ffffff", "destaque": "#22c98a"},
        "videos": [], "motion": [], "voz": [], "cenas": [], "textos": [], "personagens": [], "sons": []}
json.dump(base, open("src/projeto.json", "w"), ensure_ascii=False, indent=1)
time.sleep(2.5)
P = [{"agente": "Diretor", "op": "nada", "css": ".nome-projeto", "fala": "feltro + telas reais do Conversa Hub · voz da Kelly", "espera": 1300},
     {"agente": "Montador", "op": "zoomtl", "valor": 1.05, "css": ".barra-tl .zoom input", "fala": "timeline no tamanho", "espera": 400}]
for i, (tipo, arq, de, d, nome, *_r) in enumerate(seq):
    if tipo == "video":
        P.append({"agente": "Montador", "op": "add", "trilha": "videos", "css": f'[data-video="{arq}"] button', "fala": f"clipe: {nome}", "espera": 700,
                  "item": {"id": f"v{i}", "inicio": ini[i], "dur": d, "arquivo": arq, "de": de, "volume": 0.22}})
    else:
        item = {"id": f"c{i}", "inicio": ini[i], "dur": d, "titulo": nome, "fundo": "fundo", "tipo": tipo}
        if tipo == "tela":
            item.update({"arquivo": arq, "rotulo": seq[i][7], "foco": seq[i][8]})
        P.append({"agente": "Montador", "op": "add", "trilha": "cenas", "frame": ini[i], "fala": nome, "espera": 700, "item": item})
primeiro = {"Narrador": True, "Legendas": True, "Motion": True, "Som": True}
def add(ag, ps):
    if primeiro[ag]:
        ps["aguardar"] = ["Montador"]; primeiro[ag] = False
    P.append(ps)
for i, s in enumerate(seq):
    voz, fala = s[5], s[6]
    if not voz:
        continue
    a0 = ini[i] + 4; n = dur(f"public/voz/{voz}.wav")
    add("Narrador", {"agente": "Narrador", "op": "add", "trilha": "voz", "frame": a0, "fala": f"“{fala}”", "espera": 400,
                     "item": {"id": f"vz{i}", "inicio": a0, "arquivo": f"voz/{voz}.wav", "volume": 1, "texto": fala, "dur": n}})
    if s[0] == "marca":
        continue
    pal = fala.replace("...", "…").split()
    grupos = [pal[j:j + 4] for j in range(0, len(pal), 4)]
    if len(grupos) > 1 and len(grupos[-1]) == 1:
        grupos[-2] += grupos.pop()
    W, acc = len(pal), 0
    for j, g in enumerate(grupos):
        a = a0 + round(n * acc / W); acc += len(g); b = a0 + round(n * acc / W) + (8 if j == len(grupos) - 1 else 0)
        dest = max(g, key=lambda w: len(w.strip(",.?!:…"))).strip(",.?!:…")
        add("Legendas", {"agente": "Legendas", "op": "add", "trilha": "textos", "frame": a, "fala": " ".join(g), "espera": 220,
                         "item": {"id": f"t{i}{j}", "inicio": a, "dur": b - a, "texto": " ".join(g), "destaque": dest}})
for i in range(1, len(seq)):
    c = ini[i]; tipo = "flash" if seq[i][0] != "video" or seq[i - 1][0] != "video" else "chicote"
    add("Motion", {"agente": "Motion", "op": "add", "trilha": "motion", "frame": c - 6, "fala": f"{tipo} · {c/30:.1f}s", "espera": 300,
                   "item": {"id": f"m{i}", "inicio": c - 6, "dur": 12, "tipo": tipo}})
    add("Som", {"agente": "Som", "op": "add", "trilha": "sons", "frame": c - 5, "fala": "swoosh no corte", "espera": 220,
                "item": {"id": f"sw{i}", "inicio": c - 5, "arquivo": "swoosh.wav", "volume": 0.45}})
    if seq[i][0] == "tela":
        f = ini[i] + round(seq[i][3] * 0.45)
        add("Som", {"agente": "Som", "op": "add", "trilha": "sons", "frame": f, "fala": "clique na etiqueta", "espera": 220,
                    "item": {"id": f"ck{i}", "inicio": f, "arquivo": "clique.wav", "volume": 0.5}})
r = [i for i, s in enumerate(seq) if s[1] == "feltro-4.mp4"][0]
add("Motion", {"agente": "Motion", "op": "add", "trilha": "motion", "frame": ini[r] + 8, "fala": "zoom no joinha", "espera": 300,
               "item": {"id": "mz", "inicio": ini[r] + 8, "dur": 40, "tipo": "zoom", "forca": 0.14}})
p = [i for i, s in enumerate(seq) if s[1] == "feltro-5.mp4"][0]
add("Som", {"agente": "Som", "op": "add", "trilha": "sons", "frame": ini[p] - 14, "fala": "subida pro pódio", "espera": 220,
            "item": {"id": "sub", "inicio": ini[p] - 14, "arquivo": "subida.wav", "volume": 0.5}})
add("Som", {"agente": "Som", "op": "add", "trilha": "sons", "frame": ini[-1] + 12, "fala": "sino no logo", "espera": 220,
            "item": {"id": "sino", "inicio": ini[-1] + 12, "arquivo": "sino.wav", "volume": 0.55}})
P.append({"agente": "Diretor", "op": "play", "aguardar": ["Montador", "Narrador", "Legendas", "Motion", "Som"], "fala": "pronto ▶", "espera": 500})
json.dump({"id": f"feltro-telas-{int(time.time())}", "passos": P}, open("pedidos/show.json", "w"), ensure_ascii=False, indent=1)
print(len(P), "passos ·", round(total / 30, 1), "s")
