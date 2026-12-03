"""Monta o vídeo de bonequinhos de feltro do Conversa Hub com os agentes na tela.
Uso: python3 tools/show_feltro.py  (precisa de public/brutos/feltro-1..5.mp4 e public/voz/conversa-b-0N.wav)"""
import json, time, subprocess

def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())

# (arquivo, início no vídeo, duração em frames, nome)
cortes = [
    ("feltro-1.mp4", 0, 84, "estressada no notebook"),
    ("feltro-2.mp4", 15, 102, "papelão de mensagens"),
    ("feltro-3.mp4", 60, 116, "painéis do Conversa Hub"),
    ("feltro-4.mp4", 45, 102, "robô de joinha"),
    ("feltro-5.mp4", 0, 106, "pódio #1"),
]
FIM = 90  # cena da marca
falas = [
    ("Teu WhatsApp não para de apitar?", ["Teu WhatsApp|whatsapp", "não para de apitar?|apitar"]),
    ("Cliente pedindo horário... e ficando sem resposta.", ["Cliente pedindo horário…|horário", "e ficando sem resposta.|resposta"]),
    ("Com o Conversa Hub, todo atendimento cai num lugar só.", ["Com o Conversa Hub,|conversa", "todo atendimento|atendimento", "cai num lugar só.|só"]),
    ("O chatbot responde na hora e já marca o horário.", ["O chatbot responde na hora|chatbot", "e já marca o horário.|marca"]),
    ("Agenda cheia, e você na frente da concorrência.", ["Agenda cheia,|cheia", "e você na frente|frente", "da concorrência.|concorrência"]),
    ("Conversa Hub. Ninguém fica esperando.", []),
]

inicios, t = [], 0
for c in cortes:
    inicios.append(t)
    t += c[2]
inicios.append(t)
total = t + FIM

base = {"nome": "conversa-hub · bonequinhos de feltro", "fps": 30, "largura": 1920, "altura": 1080, "duracao": total,
        "cores": {"fundo": "#08150f", "texto": "#ffffff", "destaque": "#22c98a"},
        "videos": [], "motion": [], "voz": [], "cenas": [], "textos": [], "personagens": [], "sons": []}
json.dump(base, open("src/projeto.json", "w"), ensure_ascii=False, indent=1)
time.sleep(2.5)

P = [{"agente": "Diretor", "op": "nada", "css": ".nome-projeto", "fala": "bonequinhos de feltro · Conversa Hub", "espera": 1300},
     {"agente": "Montador", "op": "zoomtl", "valor": 1.7, "css": ".barra-tl .zoom input", "fala": "timeline no tamanho", "espera": 400}]
for i, (arq, de, d, nome) in enumerate(cortes):
    P.append({"agente": "Montador", "op": "add", "trilha": "videos", "css": f'[data-video="{arq}"] button', "fala": f"clipe {i+1}: {nome}", "espera": 900,
              "item": {"id": f"v{i+1}", "inicio": inicios[i], "dur": d, "arquivo": arq, "de": de, "volume": 0.25}})
P.append({"agente": "Montador", "op": "add", "trilha": "cenas", "frame": inicios[5], "fala": "fecho com a marca", "espera": 900,
          "item": {"id": "c-marca", "inicio": inicios[5], "dur": FIM, "titulo": "conversa.", "fundo": "fundo", "tipo": "marca"}})
for k, (txt, partes) in enumerate(falas):
    ini = inicios[k] + 6
    n = round(dur(f"public/voz/conversa-b-{k+1:02d}.wav") * 30)
    s = {"agente": "Narrador", "op": "add", "trilha": "voz", "frame": ini, "fala": f"“{txt}”", "espera": 450,
         "item": {"id": f"vz{k+1}", "inicio": ini, "arquivo": f"voz/conversa-b-{k+1:02d}.wav", "volume": 1, "texto": txt, "dur": n}}
    if k == 0:
        s["aguardar"] = ["Montador"]
    P.append(s)
    if not partes:
        continue
    words = [len(p.split("|")[0].split()) for p in partes]
    W, acc = sum(words), 0
    for j, p in enumerate(partes):
        tx, dest = p.split("|")
        a = ini + round(n * acc / W); acc += words[j]; b = ini + round(n * acc / W) + (10 if j == len(partes) - 1 else 0)
        P.append({"agente": "Legendas", "op": "add", "trilha": "textos", "frame": a, "fala": tx, "espera": 300,
                  **({"aguardar": ["Montador"]} if k == 0 and j == 0 else {}),
                  "item": {"id": f"t{k}{j}", "inicio": a, "dur": b - a, "texto": tx, "destaque": dest}})
for n, c in enumerate(inicios[1:]):
    tipo = "flash" if n in (2, 5 - 1) else "chicote"
    P.append({"agente": "Motion", "op": "add", "trilha": "motion", "frame": c - 6, "fala": f"{tipo} no corte · {c/30:.1f}s", "espera": 400,
              **({"aguardar": ["Montador"]} if n == 0 else {}), "item": {"id": f"m{n}", "inicio": c - 6, "dur": 12, "tipo": tipo}})
P.append({"agente": "Motion", "op": "add", "trilha": "motion", "frame": inicios[3] + 40, "fala": "zoom no joinha do robô", "espera": 400,
          "item": {"id": "mz1", "inicio": inicios[3] + 40, "dur": 50, "tipo": "zoom", "forca": 0.12}})
P.append({"agente": "Motion", "op": "add", "trilha": "motion", "frame": inicios[4] + 20, "fala": "zoom no pódio", "espera": 400,
          "item": {"id": "mz2", "inicio": inicios[4] + 20, "dur": 80, "tipo": "zoom", "forca": 0.1}})
sons = [(inicios[1] - 5, "swoosh.wav", 0.5, "swoosh no corte"), (inicios[2] - 5, "swoosh.wav", 0.5, None), (inicios[3] - 5, "swoosh.wav", 0.5, None),
        (inicios[3] + 40, "clique.wav", 0.5, "clique no joinha"), (inicios[4] - 12, "subida.wav", 0.5, "subida antes do pódio"),
        (inicios[5] - 5, "swoosh.wav", 0.5, None), (inicios[5] + 12, "sino.wav", 0.55, "sino no logo")]
for n, (f, a, vol, fala) in enumerate(sons):
    P.append({"agente": "Som", "op": "add", "trilha": "sons", "frame": f, "fala": fala or a.split(".")[0], "espera": 300,
              **({"aguardar": ["Montador"]} if n == 0 else {}), "item": {"id": f"s{n}", "inicio": f, "arquivo": a, "volume": vol}})
P.append({"agente": "Diretor", "op": "play", "aguardar": ["Montador", "Narrador", "Legendas", "Motion", "Som"], "fala": "pronto ▶", "espera": 500})
json.dump({"id": f"feltro-{int(time.time())}", "passos": P}, open("pedidos/show.json", "w"), ensure_ascii=False, indent=1)
print(len(P), "passos ·", total / 30, "s")
