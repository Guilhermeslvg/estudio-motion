"""Prepara um vídeo pros agentes editarem.

uso: python tools/preparar.py /caminho/do/video.mov [nome]

1. converte pra MP4 H.264 1080p (já desvira vídeo de iPhone) em public/brutos/<nome>.mp4
2. transcreve a fala com tempo por palavra (faster-whisper, se tiver) em pedidos/transcricoes/<nome>.json
3. acha os silêncios maiores que 0,6 s
4. começa um projeto novo em src/projeto.json no formato do vídeo (deitado ou em pé)
"""
import json, os, re, subprocess, sys, shutil, pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
entrada = pathlib.Path(sys.argv[1]).expanduser()
nome = sys.argv[2] if len(sys.argv) > 2 else re.sub(r"[^a-z0-9-]+", "-", entrada.stem.lower()).strip("-")
saida = RAIZ / "public/brutos" / f"{nome}.mp4"
saida.parent.mkdir(parents=True, exist_ok=True)

def sonda(caminho):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration",
                        "-of", "json", str(caminho)], capture_output=True, text=True)
    d = json.loads(r.stdout)
    return d["streams"][0]["width"], d["streams"][0]["height"], float(d.get("format", {}).get("duration", 0) or 0)

# o ffmpeg já aplica a rotação do celular; descobre o formato final convertendo um quadro
tmp = RAIZ / "pedidos" / "_quadro.png"
tmp.parent.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(entrada), "-frames:v", "1", str(tmp)], check=True)
w, h, _ = sonda(tmp)
tmp.unlink()
deitado = w >= h
escala = "scale=1920:1080" if deitado else "scale=1080:1920"
print(f"convertendo ({'deitado' if deitado else 'em pé'})…", flush=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(entrada), "-map", "0:v:0", "-map", "0:a:0?", "-vf",
                f"{escala}:force_original_aspect_ratio=increase,crop={'1920:1080' if deitado else '1080:1920'},fps=30",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", str(saida)], check=True)
_, _, dur = sonda(saida)

# silêncios
r = subprocess.run(["ffmpeg", "-v", "info", "-i", str(saida), "-af", "silencedetect=n=-32dB:d=0.6", "-f", "null", "-"],
                   capture_output=True, text=True)
ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
silencios = [{"de": round(a, 2), "ate": round(b, 2)} for a, b in zip(ini, fim + [dur])]

# fala
palavras, idioma = [], None
try:
    from faster_whisper import WhisperModel
    print("transcrevendo…", flush=True)
    m = WhisperModel(os.environ.get("WHISPER_MODELO", "mobiuslabsgmbh/faster-whisper-large-v3-turbo"), device="cpu", compute_type="int8")
    segs, info = m.transcribe(str(saida), word_timestamps=True, language=os.environ.get("WHISPER_IDIOMA", "pt"))
    idioma = info.language
    palavras = [{"t": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for s in segs for w in s.words]
except ImportError:
    print("sem faster-whisper: pulei a transcrição (pip install faster-whisper)")

# lugar com barulho de fundo não "silencia": usa os buracos entre as palavras
if palavras:
    buracos = [{"de": round(a["e"] + 0.1, 2), "ate": round(b["s"] - 0.1, 2)} for a, b in zip(palavras, palavras[1:]) if b["s"] - a["e"] > 0.8]
    if palavras[-1]["e"] < dur - 0.8:
        buracos.append({"de": round(palavras[-1]["e"] + 0.2, 2), "ate": round(dur, 2)})
    silencios = sorted(silencios + [b for b in buracos if not any(x["de"] <= b["de"] <= x["ate"] for x in silencios)], key=lambda x: x["de"])

trans = RAIZ / "pedidos/transcricoes" / f"{nome}.json"
trans.parent.mkdir(parents=True, exist_ok=True)
trans.write_text(json.dumps({"video": saida.name, "dur": round(dur, 2), "idioma": idioma, "palavras": palavras,
                             "silencios": silencios}, ensure_ascii=False, indent=1))

# projeto novo, guardando o anterior
proj = RAIZ / "src/projeto.json"
if proj.exists():
    (RAIZ / "pedidos/backups").mkdir(parents=True, exist_ok=True)
    shutil.copy(proj, RAIZ / "pedidos/backups" / f"antes-de-{nome}.json")
base = json.loads((RAIZ / "src/projeto.exemplo.json").read_text())
base.update({"nome": nome, "largura": 1920 if deitado else 1080, "altura": 1080 if deitado else 1920, "duracao": 30,
             "videos": [], "motion": [], "cenas": [], "textos": [], "personagens": [], "sons": []})
proj.write_text(json.dumps(base, ensure_ascii=False, indent=2) + "\n")

print(json.dumps({"video": f"brutos/{saida.name}", "dur": round(dur, 2), "formato": "deitado" if deitado else "em pé",
                  "fala": " ".join(p["t"] for p in palavras), "silencios": silencios, "transcricao": str(trans)}, ensure_ascii=False, indent=1))
