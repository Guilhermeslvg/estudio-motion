import { Player, type PlayerRef } from "@remotion/player";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Video } from "../src/Video";
import type { Projeto } from "../src/tipos";

type Trilha = "videos" | "voz" | "motion" | "cenas" | "textos" | "personagens" | "sons";
type Sel = { trilha: Trilha; id: string } | null;
type InfoSom = { dur: number; picos: number[] };
type Pedido = { id: string; texto: string; frame: number; criado: string; status: string; resposta?: string };
type Render = { status: "parado" | "rodando" | "pronto" | "erro"; progresso: number; arquivo?: string; log: string };

const TRILHAS: { chave: Trilha; nome: string; cor: string }[] = [
  { chave: "videos", nome: "VÍDEO", cor: "#6cb8ff" },
  { chave: "voz", nome: "VOZ", cor: "#e9e3d3" },
  { chave: "motion", nome: "MOTION", cor: "#ffb547" },
  { chave: "cenas", nome: "CENA", cor: "var(--t-cena)" },
  { chave: "textos", nome: "TEXTO", cor: "var(--t-texto)" },
  { chave: "personagens", nome: "PERSONAGEM", cor: "var(--t-personagem)" },
  { chave: "sons", nome: "SOM", cor: "var(--t-som)" },
];

const NOMES_COR: Record<string, string> = { fundo: "Fundo", destaque: "Destaque", texto: "Texto", roxo: "Roxo", rosa: "Rosa" };

const novoId = (p: string) => `${p}${Date.now().toString(36)}`;

const timecode = (frame: number, fps: number) => {
  const s = Math.floor(frame / fps);
  const f = Math.floor(frame % fps);
  const dd = (n: number) => String(n).padStart(2, "0");
  return `${dd(Math.floor(s / 60))}:${dd(s % 60)}:${dd(f)}`;
};

// lê o arquivo de som uma vez e guarda duração + desenho da onda
const cacheSom = new Map<string, Promise<InfoSom>>();
const lerSom = (arquivo: string) => {
  if (!cacheSom.has(arquivo)) {
    cacheSom.set(
      arquivo,
      fetch(arquivo.includes("/") ? `/${arquivo}` : `/sfx/${arquivo}`)
        .then((r) => r.arrayBuffer())
        .then((b) => new AudioContext().decodeAudioData(b))
        .then((buf) => {
          const dados = buf.getChannelData(0);
          const n = 60;
          const passo = Math.floor(dados.length / n) || 1;
          const picos = Array.from({ length: n }, (_, i) => {
            let max = 0;
            for (let j = i * passo; j < Math.min(dados.length, (i + 1) * passo); j += 16) max = Math.max(max, Math.abs(dados[j]));
            return max;
          });
          const topo = Math.max(...picos, 0.01);
          return { dur: buf.duration, picos: picos.map((p) => p / topo) };
        }),
    );
  }
  return cacheSom.get(arquivo)!;
};

const useInfoSom = (arquivo: string) => {
  const [info, setInfo] = useState<InfoSom | null>(null);
  useEffect(() => {
    let vivo = true;
    lerSom(arquivo).then((i) => vivo && setInfo(i)).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [arquivo]);
  return info;
};

const Onda: React.FC<{ picos: number[]; cor?: string }> = ({ picos, cor = "currentColor" }) => (
  <svg className="onda" viewBox={`0 0 ${picos.length} 20`} preserveAspectRatio="none">
    {picos.map((p, i) => (
      <rect key={i} x={i + 0.15} width={0.7} y={10 - Math.max(0.6, p * 9)} height={Math.max(1.2, p * 18)} fill={cor} />
    ))}
  </svg>
);

const fimDe = (p: Projeto, _info?: Map<string, number>) => {
  const fins = [
    ...p.cenas.map((c) => c.inicio + c.dur),
    ...p.textos.map((c) => c.inicio + c.dur),
    ...p.personagens.map((c) => c.inicio + c.dur),
    ...(p.videos ?? []).map((c) => c.inicio + c.dur),
    ...(p.motion ?? []).map((c) => c.inicio + c.dur),
  ];
  return Math.max(30, ...fins);
};

/* ---------------- agentes ao vivo (setinhas) ---------------- */

type Cursor = { x: number; y: number; fala: string; cor: string; clique: number };
type Op =
  | { op: "add"; trilha: Trilha; item: Record<string, any> }
  | { op: "set"; trilha: Trilha; id: string; campos: Record<string, any> }
  | { op: "remove"; trilha: Trilha; id: string }
  | { op: "split"; trilha: Trilha; id: string; frame: number; novo: string }
  | { op: "move"; trilha: Trilha; id: string; inicio: number }
  | { op: "seek"; frame: number }
  | { op: "play" }
  | { op: "zoomtl"; valor: number }
  | { op: "nada" };
type Passo = { agente: string; fala?: string; css?: string; id?: string; trilha?: Trilha; frame?: number; espera?: number; aguardar?: string[] } & Op;

const COR_AGENTE: Record<string, string> = {
  Montador: "#6cb8ff",
  Legendas: "#ff6b9a",
  Motion: "#ffb547",
  Som: "#c6f432",
  Diretor: "#b89bff",
};
const corAgente = (n: string) => COR_AGENTE[n] ?? "#2ec4b6";
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const dividirEm = (p: Projeto, trilha: Trilha, id: string, frame: number, novo: string) => {
  const lista = (p[trilha] ?? []) as Record<string, any>[];
  const a = lista.find((x) => x.id === id);
  if (!a || frame <= a.inicio || frame >= a.inicio + a.dur) return p;
  const corte = frame - a.inicio;
  const b = { ...a, id: novo, inicio: frame, dur: a.dur - corte, ...(trilha === "videos" ? { de: a.de + corte } : {}) };
  a.dur = corte;
  lista.splice(lista.indexOf(a) + 1, 0, b);
  return p;
};

const SetaAgente: React.FC<{ nome: string; c: Cursor }> = ({ nome, c }) => (
  <div className="seta" style={{ transform: `translate(${c.x}px, ${c.y}px)` }}>
    <svg width="22" height="22" viewBox="0 0 22 22">
      <path d="M2 2l7.5 18 2.6-7.4L19.5 10z" fill={c.cor} stroke="#0b0c0f" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
    {c.clique > 0 && <i key={c.clique} className="clique" style={{ borderColor: c.cor }} />}
    <span className="crachá" style={{ background: c.cor }}>
      <b>{nome}</b>
      {c.fala && <em>{c.fala}</em>}
    </span>
  </div>
);

/* ---------------- menu de cima ---------------- */

type ItemMenu = { rotulo: string; tecla?: string; acao?: () => void; desligado?: boolean } | "linha";

const Menu: React.FC<{ nome: string; itens: ItemMenu[]; aberto: boolean; aceso?: boolean; abrir: (n: string | null) => void }> = ({
  nome,
  itens,
  aberto,
  aceso,
  abrir,
}) => (
  <div className={`menu ${aberto ? "aberto" : ""} ${aceso ? "aceso" : ""}`}>
    <button onClick={(e) => (e.stopPropagation(), abrir(aberto ? null : nome))}>
      {nome}
    </button>
    {aberto && (
      <div className="lista-menu" onClick={(e) => e.stopPropagation()}>
        {itens.map((it, i) =>
          it === "linha" ? (
            <hr key={i} />
          ) : (
            <button
              key={i}
              disabled={it.desligado}
              onClick={() => {
                abrir(null);
                it.acao?.();
              }}
            >
              {it.rotulo}
              {it.tecla && <kbd>{it.tecla}</kbd>}
            </button>
          ),
        )}
      </div>
    )}
  </div>
);

/* ---------------- app ---------------- */

export const App: React.FC = () => {
  const [projeto, setProjetoBruto] = useState<Projeto | null>(null);
  const [erroCarga, setErroCarga] = useState("");
  const [sel, setSel] = useState<Sel>(null);
  const [frame, setFrame] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [zoom, setZoom] = useState(4);
  const [menuAberto, setMenuAberto] = useState<string | null>(null);
  const [abaBib, setAbaBib] = useState<"videos" | "personagens" | "sons">("videos");
  const [sons, setSons] = useState<{ arquivo: string }[]>([]);
  const [personagens, setPersonagens] = useState<{ arquivo: string }[]>([]);
  const [brutos, setBrutos] = useState<{ arquivo: string; dur: number }[]>([]);
  const [cursores, setCursores] = useState<Record<string, Cursor>>({});
  const [showRodando, setShowRodando] = useState(0);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [textoPedido, setTextoPedido] = useState("");
  const [erroPedido, setErroPedido] = useState("");
  const [render, setRender] = useState<Render>({ status: "parado", progresso: 0, log: "" });
  const [aviso, setAviso] = useState("");
  const [salvo, setSalvo] = useState("salvo");
  const [durSons, setDurSons] = useState(new Map<string, number>());
  const [somTocando, setSomTocando] = useState<string | null>(null);

  const player = useRef<PlayerRef>(null);
  const historico = useRef<Projeto[]>([]);
  const futuro = useRef<Projeto[]>([]);
  const ultimoSalvo = useRef("");
  const timerSalvar = useRef<number>(0);
  const audioPrevia = useRef<HTMLAudioElement | null>(null);
  const campoPedido = useRef<HTMLTextAreaElement>(null);
  const areaTl = useRef<HTMLDivElement>(null);

  const mostrarAviso = (t: string) => {
    setAviso(t);
    window.setTimeout(() => setAviso((a) => (a === t ? "" : a)), 2200);
  };

  /* carregar e salvar */
  useEffect(() => {
    fetch("/api/projeto")
      .then((r) => r.json())
      .then((p: Projeto) => {
        ultimoSalvo.current = JSON.stringify(p);
        setProjetoBruto(p);
      })
      .catch(() => setErroCarga("Não consegui ler src/projeto.json. Confere se o arquivo existe e se o JSON tá certinho."));
    fetch("/api/sons").then((r) => r.json()).then(setSons);
    fetch("/api/personagens").then((r) => r.json()).then(setPersonagens);
    fetch("/api/videos").then((r) => r.json()).then(setBrutos);
  }, []);

  // o agente (Claude no terminal) mexe no projeto.json: o editor puxa a mudança sozinho
  useEffect(() => {
    const t = window.setInterval(async () => {
      if (salvo !== "salvo") return;
      const p = await fetch("/api/projeto").then((r) => r.json()).catch(() => null);
      if (!p) return;
      const s = JSON.stringify(p);
      if (s !== ultimoSalvo.current) {
        ultimoSalvo.current = s;
        setProjetoBruto(p);
        mostrarAviso("O agente mudou o vídeo");
      }
    }, 2000);
    return () => window.clearInterval(t);
  }, [salvo]);

  useEffect(() => {
    const puxar = () => fetch("/api/pedidos").then((r) => r.json()).then(setPedidos).catch(() => {});
    puxar();
    const t = window.setInterval(puxar, 3000);
    return () => window.clearInterval(t);
  }, []);

  // duração de cada som, pra desenhar o tamanho certo na timeline
  useEffect(() => {
    const nomes = new Set([...sons.map((s) => s.arquivo), ...(projeto?.sons.map((s) => s.arquivo) ?? []), ...(projeto?.voz?.map((s) => s.arquivo) ?? [])]);
    nomes.forEach((n) => {
      if (durSons.has(n)) return;
      lerSom(n)
        .then((i) => setDurSons((m) => new Map(m).set(n, i.dur)))
        .catch(() => {});
    });
  }, [sons, projeto, durSons]);

  const salvar = useCallback((p: Projeto) => {
    setSalvo("salvando…");
    window.clearTimeout(timerSalvar.current);
    timerSalvar.current = window.setTimeout(async () => {
      const corpo = JSON.stringify(p);
      const r = await fetch("/api/projeto", { method: "PUT", body: corpo }).catch(() => null);
      if (r?.ok) {
        ultimoSalvo.current = corpo;
        setSalvo("salvo");
      } else setSalvo("erro ao salvar");
    }, 400);
  }, []);

  const mudar = useCallback(
    (fn: (p: Projeto) => Projeto, guardar = true) => {
      setProjetoBruto((atual) => {
        if (!atual) return atual;
        const novo = fn(structuredClone(atual));
        novo.duracao = fimDe(novo, durSons);
        if (guardar) {
          historico.current.push(atual);
          if (historico.current.length > 80) historico.current.shift();
          futuro.current = [];
        }
        salvar(novo);
        return novo;
      });
    },
    [salvar, durSons],
  );

  const desfazer = () => {
    const ant = historico.current.pop();
    if (!ant || !projeto) return;
    futuro.current.push(projeto);
    setProjetoBruto(ant);
    salvar(ant);
  };
  const refazer = () => {
    const prox = futuro.current.pop();
    if (!prox || !projeto) return;
    historico.current.push(projeto);
    setProjetoBruto(prox);
    salvar(prox);
  };

  /* player */
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const f = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    const play = () => setTocando(true);
    const pause = () => setTocando(false);
    p.addEventListener("frameupdate", f);
    p.addEventListener("play", play);
    p.addEventListener("pause", pause);
    return () => {
      p.removeEventListener("frameupdate", f);
      p.removeEventListener("play", play);
      p.removeEventListener("pause", pause);
    };
  }, [projeto !== null]);

  const irPara = (f: number) => {
    const max = (projeto?.duracao ?? 1) - 1;
    const alvo = Math.max(0, Math.min(max, Math.round(f)));
    player.current?.seekTo(alvo);
    setFrame(alvo);
  };

  /* adicionar coisas */
  const adicionarSom = (arquivo: string) => {
    const id = novoId("s");
    mudar((p) => ({ ...p, sons: [...p.sons, { id, inicio: frame, arquivo, volume: 1 }] }));
    setSel({ trilha: "sons", id });
    mostrarAviso(`Som "${arquivo}" entrou em ${timecode(frame, projeto!.fps)}`);
  };
  const adicionarPersonagem = (arquivo: string) => {
    const id = novoId("p");
    mudar((p) => ({ ...p, personagens: [...p.personagens, { id, inicio: frame, dur: 60, arquivo }] }));
    setSel({ trilha: "personagens", id });
    mostrarAviso(`Personagem entrou em ${timecode(frame, projeto!.fps)}`);
  };
  const adicionarTexto = () => {
    const id = novoId("t");
    mudar((p) => ({ ...p, textos: [...p.textos, { id, inicio: frame, dur: 60, texto: "escreve a legenda aqui", destaque: "legenda" }] }));
    setSel({ trilha: "textos", id });
  };
  const adicionarCena = () => {
    const id = novoId("c");
    mudar((p) => {
      const fim = Math.max(0, ...p.cenas.map((c) => c.inicio + c.dur));
      return { ...p, cenas: [...p.cenas, { id, inicio: fim, dur: 90, titulo: "nova cena", fundo: "fundo" }] };
    });
    setSel({ trilha: "cenas", id });
  };
  const adicionarVideo = (arquivo: string, durSeg: number) => {
    const id = novoId("v");
    mudar((p) => {
      const fim = Math.max(0, ...(p.videos ?? []).map((v) => v.inicio + v.dur));
      return { ...p, videos: [...(p.videos ?? []), { id, inicio: fim, dur: Math.floor(durSeg * p.fps), arquivo, de: 0 }] };
    });
    setSel({ trilha: "videos", id });
    mostrarAviso(`Vídeo ${arquivo} entrou na timeline`);
  };
  const adicionarMotion = (tipo: "zoom" | "titulo" | "flash" | "chicote" | "preto" | "luz" | "etiqueta", texto?: string) => {
    const id = novoId("m");
    const dur = tipo === "zoom" ? 45 : tipo === "titulo" ? 40 : tipo === "etiqueta" ? 70 : tipo === "preto" ? 16 : tipo === "luz" ? 24 : tipo === "chicote" ? 12 : 8;
    mudar((p) => ({ ...p, motion: [...(p.motion ?? []), { id, inicio: frame, dur, tipo, ...(tipo === "titulo" ? { texto: texto ?? "título *aqui*" } : tipo === "etiqueta" ? { texto: texto ?? "01 · etiqueta" } : {}), ...(tipo === "zoom" ? { forca: 0.18 } : {}) }] }));
    setSel({ trilha: "motion", id });
  };
  // divide o bloco selecionado na agulha (tecla S)
  const dividir = () => {
    if (!sel || sel.trilha === "sons") return mostrarAviso("Seleciona um bloco que passa pela agulha pra dividir");
    const item = ((projeto?.[sel.trilha] ?? []) as Record<string, any>[]).find((x) => x.id === sel.id);
    if (!item || frame <= item.inicio || frame >= item.inicio + item.dur) return mostrarAviso("A agulha precisa estar em cima do bloco selecionado");
    const id = novoId("x");
    mudar((p) => dividirEm(p, sel.trilha, sel.id, frame, id));
    setSel({ trilha: sel.trilha, id });
    mostrarAviso(`Cortado em ${timecode(frame, projeto!.fps)}`);
  };
  const apagarSel = () => {
    if (!sel) return;
    mudar((p) => ({ ...p, [sel.trilha]: ((p[sel.trilha] ?? []) as { id: string }[]).filter((x) => x.id !== sel.id) }));
    setSel(null);
  };

  const tocarPrevia = (arquivo: string) => {
    audioPrevia.current?.pause();
    if (somTocando === arquivo) return setSomTocando(null);
    const a = new Audio(`/sfx/${arquivo}`);
    a.onended = () => setSomTocando(null);
    a.play();
    audioPrevia.current = a;
    setSomTocando(arquivo);
  };

  /* agente */
  const mandarPedido = async () => {
    setErroPedido("");
    const r = await fetch("/api/pedidos", { method: "POST", body: JSON.stringify({ texto: textoPedido, frame }) }).catch(() => null);
    if (!r?.ok) {
      const e = await r?.json().catch(() => null);
      return setErroPedido(e?.erro ?? "O editor não respondeu. Confere se o npm run editor ainda tá rodando no terminal.");
    }
    const novo = await r.json();
    setPedidos((l) => [...l, novo]);
    setTextoPedido("");
    mostrarAviso("Pedido mandado pro agente");
  };

  /* render */
  const renderizar = async () => {
    const r = await fetch("/api/render", { method: "POST" }).then((x) => x.json());
    setRender(r);
  };
  useEffect(() => {
    if (render.status !== "rodando") return;
    const t = window.setInterval(async () => {
      const r: Render = await fetch("/api/render").then((x) => x.json());
      setRender(r);
      if (r.status === "pronto") mostrarAviso("Vídeo pronto na pasta saida/");
      if (r.status === "erro") mostrarAviso("O render deu erro. Me chama no terminal que eu vejo o log.");
    }, 1000);
    return () => window.clearInterval(t);
  }, [render.status]);

  /* agentes ao vivo: o Claude escreve pedidos/show.json e cada agente executa a sua parte com a setinha */
  const mudarRef = useRef(mudar);
  mudarRef.current = mudar;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const alvoDe = (ps: Passo): { x: number; y: number } | null => {
    if (ps.css) {
      const el = document.querySelector(ps.css);
      if (el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    }
    if (ps.id && ps.frame === undefined) {
      const el = document.querySelector(`[data-id="${ps.id}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + Math.min(36, r.width / 2), y: r.top + r.height / 2 };
      }
    }
    if (ps.trilha) {
      const f = document.querySelector(`.faixa[data-trilha="${ps.trilha}"]`);
      if (f) {
        const r = f.getBoundingClientRect();
        const area = areaTl.current;
        const x = r.left + (ps.frame ?? 0) * zoomRef.current;
        if (area) {
          const ar = area.getBoundingClientRect();
          if (x > ar.right - 40) area.scrollLeft += x - ar.right + 120;
          if (x < ar.left + 20) area.scrollLeft -= ar.left + 120 - x;
        }
        return { x: r.left + (ps.frame ?? 0) * zoomRef.current, y: r.top + r.height / 2 };
      }
    }
    return null;
  };

  const aplicar = (ps: Passo) => {
    const m = mudarRef.current;
    switch (ps.op) {
      case "add":
        m((p) => ({ ...p, [ps.trilha]: [...((p[ps.trilha] ?? []) as unknown[]), ps.item] }));
        setSel({ trilha: ps.trilha, id: ps.item.id });
        break;
      case "set":
        m((p) => {
          const a = ((p[ps.trilha] ?? []) as Record<string, any>[]).find((x) => x.id === ps.id);
          if (a) Object.assign(a, ps.campos);
          return p;
        });
        setSel({ trilha: ps.trilha, id: ps.id });
        break;
      case "remove":
        m((p) => ({ ...p, [ps.trilha]: ((p[ps.trilha] ?? []) as { id: string }[]).filter((x) => x.id !== ps.id) }));
        break;
      case "split":
        player.current?.seekTo(ps.frame);
        m((p) => dividirEm(p, ps.trilha, ps.id, ps.frame, ps.novo));
        setSel({ trilha: ps.trilha, id: ps.novo });
        break;
      case "move":
        m((p) => {
          const a = ((p[ps.trilha] ?? []) as Record<string, any>[]).find((x) => x.id === ps.id);
          if (a) a.inicio = ps.inicio;
          return p;
        });
        setSel({ trilha: ps.trilha, id: ps.id });
        break;
      case "seek":
        player.current?.seekTo(ps.frame);
        break;
      case "zoomtl":
        setZoom(ps.valor);
        zoomRef.current = ps.valor;
        if (areaTl.current) areaTl.current.scrollLeft = 0;
        break;
      case "play":
        player.current?.seekTo(0);
        player.current?.play();
        break;
    }
  };

  const rodarShow = async (passos: Passo[]) => {
    const porAgente = new Map<string, Passo[]>();
    passos.forEach((ps) => porAgente.set(ps.agente, [...(porAgente.get(ps.agente) ?? []), ps]));
    setShowRodando(porAgente.size);
    const inicio: Record<string, Cursor> = {};
    // quem tá esperando fica estacionado no painel da direita, sem tampar o vídeo
    [...porAgente.keys()].forEach((n, i) => (inicio[n] = { x: window.innerWidth - 300, y: 90 + i * 46, fala: "entrando…", cor: corAgente(n), clique: 0 }));
    setCursores(inicio);
    const mexer = (n: string, c: Partial<Cursor>) => setCursores((cs) => ({ ...cs, [n]: { ...cs[n], ...c } }));
    const terminou: Record<string, () => void> = {};
    const fim: Record<string, Promise<void>> = {};
    [...porAgente.keys()].forEach((n) => (fim[n] = new Promise<void>((ok) => (terminou[n] = ok))));
    await Promise.all(
      [...porAgente.entries()].map(async ([nome, lista]) => {
        for (const ps of lista) {
          if (ps.aguardar?.length) {
            const i = [...porAgente.keys()].indexOf(nome);
            mexer(nome, { x: window.innerWidth - 300, y: 90 + i * 46, fala: `esperando ${ps.aguardar.join(", ")}…` });
            await Promise.all(ps.aguardar.map((a) => fim[a]).filter(Boolean));
          }
          await dormir(80);
          const alvo = alvoDe(ps);
          mexer(nome, { ...(alvo ?? {}), fala: ps.fala ?? "" });
          await dormir(alvo ? 750 : 250);
          if (ps.op === "move") {
            const destino = alvoDe({ agente: nome, op: "nada", trilha: ps.trilha, frame: ps.inicio });
            if (destino) mexer(nome, { ...destino });
            await dormir(650);
          }
          setCursores((cs) => ({ ...cs, [nome]: { ...cs[nome], clique: cs[nome].clique + 1 } }));
          aplicar(ps);
          await dormir(ps.espera ?? 450);
        }
        mexer(nome, { fala: "pronto ✓" });
        terminou[nome]();
      }),
    );
    setShowRodando(0);
    await dormir(2500);
    setCursores({});
  };

  useEffect(() => {
    if (!projeto) return;
    const t = window.setInterval(async () => {
      if (showRodando) return;
      const sh = await fetch("/api/show").then((r) => r.json()).catch(() => null);
      if (!sh?.id || localStorage.getItem("show-feito") === sh.id) return;
      localStorage.setItem("show-feito", sh.id);
      rodarShow(sh.passos);
    }, 1000);
    return () => window.clearInterval(t);
  }, [projeto !== null, showRodando]);

  /* teclado */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName)) return;
      if (e.code === "Space") (e.preventDefault(), player.current?.toggle());
      else if (e.key === "Backspace" || e.key === "Delete") apagarSel();
      else if (e.key.toLowerCase() === "s" && !e.metaKey && !e.ctrlKey) dividir();
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") (e.preventDefault(), e.shiftKey ? refazer() : desfazer());
      else if (e.key === "ArrowLeft") irPara(frame - (e.shiftKey ? 10 : 1));
      else if (e.key === "ArrowRight") irPara(frame + (e.shiftKey ? 10 : 1));
      else if (e.key === "Escape") (setSel(null), setMenuAberto(null));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useEffect(() => {
    const fechar = () => setMenuAberto(null);
    window.addEventListener("click", fechar);
    return () => window.removeEventListener("click", fechar);
  }, []);

  /* arrastar clipes na timeline */
  const arrastar = (e: React.PointerEvent, trilha: Trilha, id: string, modo: "mover" | "esticar") => {
    e.stopPropagation();
    if (!projeto) return;
    setSel({ trilha, id });
    const item = ((projeto[trilha] ?? []) as { id: string; inicio: number; dur?: number }[]).find((x) => x.id === id)!;
    const x0 = e.clientX;
    const ini0 = item.inicio;
    const dur0 = item.dur ?? 0;
    let mexeu = false;
    const mover = (ev: PointerEvent) => {
      const df = Math.round((ev.clientX - x0) / zoom);
      if (!mexeu && Math.abs(ev.clientX - x0) < 3) return;
      mudar((p) => {
        const lista = (p[trilha] ?? []) as { id: string; inicio: number; dur?: number }[];
        const alvo = lista.find((x) => x.id === id)!;
        if (modo === "mover") alvo.inicio = Math.max(0, ini0 + df);
        else alvo.dur = Math.max(5, dur0 + df);
        return p;
      }, !mexeu);
      mexeu = true;
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  const selecionado = useMemo(() => {
    if (!projeto || !sel) return null;
    return ((projeto[sel.trilha] ?? []) as { id: string }[]).find((x) => x.id === sel.id) ?? null;
  }, [projeto, sel]);

  if (erroCarga) return <div style={{ padding: 40 }}>{erroCarga}</div>;
  if (!projeto) return <div style={{ padding: 40, color: "var(--apagado)" }}>Abrindo o projeto…</div>;

  const fps = projeto.fps;
  const largura = projeto.duracao * zoom + 200;
  const passoRegua = zoom >= 6 ? fps / 2 : zoom >= 2 ? fps : fps * 2;
  // sons que se encostam vão pra linhas diferentes dentro da trilha SOM
  const linhaDoSom = new Map<string, number>();
  const fimDasLinhas: number[] = [];
  [...projeto.sons]
    .sort((a, b) => a.inicio - b.inicio)
    .forEach((s) => {
      const fim = s.inicio + Math.round((durSons.get(s.arquivo) ?? 1) * fps);
      let l = fimDasLinhas.findIndex((f) => f <= s.inicio);
      if (l === -1) l = fimDasLinhas.push(0) - 1;
      fimDasLinhas[l] = fim;
      linhaDoSom.set(s.id, l);
    });
  const linhasSom = Math.max(1, fimDasLinhas.length);
  const alturaTrilha = (t: Trilha) => (t === "sons" ? 12 + linhasSom * 34 : 46);
  const trilhasVisiveis = TRILHAS.filter((t) => t.chave === "voz" ? (projeto.voz ?? []).length > 0 || projeto.videos !== undefined : t.chave === "videos" || t.chave === "motion" ? projeto.videos !== undefined : t.chave === "textos" || t.chave === "sons" || ((projeto[t.chave] ?? []) as unknown[]).length > 0 || projeto.videos === undefined);
  const pedidosAbertos = pedidos.filter((p) => p.status !== "feito").length;

  const mudarSel = (campo: string, valor: string | number) =>
    sel && mudar((p) => {
      const alvo = (p[sel.trilha] as Record<string, unknown>[]).find((x) => x.id === sel.id);
      if (alvo) alvo[campo] = valor;
      return p;
    });

  const abrirAgente = (texto?: string) => {
    if (texto) setTextoPedido(texto);
    window.setTimeout(() => campoPedido.current?.focus(), 30);
  };

  const rotuloClipe = (trilha: Trilha, x: Record<string, any>) =>
    trilha === "voz" ? `“${x.texto ?? x.arquivo}”` : trilha === "videos" ? `${x.arquivo} · ${(x.de / fps).toFixed(1)}s` : trilha === "motion" ? (x.tipo === "titulo" ? `título · ${String(x.texto).replace(/\*/g, "")}` : x.tipo === "etiqueta" ? `etiqueta · ${x.texto}` : x.tipo === "zoom" ? "zoom in" : x.tipo === "chicote" ? "↔ chicote" : x.tipo === "preto" ? "fade preto" : x.tipo === "luz" ? "luz" : "flash") : trilha === "cenas" ? x.titulo : trilha === "textos" ? x.texto : trilha === "personagens" ? x.arquivo.replace(/\.\w+$/, "") : x.arquivo;

  return (
    <div className="app">
      {/* ------------ topo ------------ */}
      <header className="topo">
        <div className="marca">
          <i /> estúdio <span>motion</span>
        </div>
        <Menu
          nome="Arquivo"
          aberto={menuAberto === "Arquivo"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Renderizar vídeo em MP4", acao: renderizar, desligado: render.status === "rodando" },
            { rotulo: "Abrir pasta saida/", acao: () => fetch("/api/abrir-saida") },
            "linha",
            { rotulo: "Salva sozinho a cada mudança", desligado: true },
          ]}
        />
        <Menu
          nome="Editar"
          aberto={menuAberto === "Editar"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Desfazer", tecla: "⌘Z", acao: desfazer, desligado: !historico.current.length },
            { rotulo: "Refazer", tecla: "⇧⌘Z", acao: refazer, desligado: !futuro.current.length },
            "linha",
            { rotulo: "Dividir na agulha", tecla: "S", acao: dividir, desligado: !sel },
            { rotulo: "Apagar selecionado", tecla: "⌫", acao: apagarSel, desligado: !sel },
          ]}
        />
        <Menu
          nome="Ver"
          aberto={menuAberto === "Ver"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Aproximar timeline", acao: () => setZoom((z) => Math.min(12, z + 1)) },
            { rotulo: "Afastar timeline", acao: () => setZoom((z) => Math.max(1, z - 1)) },
            "linha",
            { rotulo: "Voltar pro começo", acao: () => irPara(0) },
          ]}
        />
        <Menu
          nome="Cena"
          aberto={menuAberto === "Cena"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Nova cena no fim", acao: adicionarCena },
            { rotulo: "Nova legenda no cursor", acao: adicionarTexto },
          ]}
        />
        <Menu
          nome="Motion"
          aberto={menuAberto === "Motion"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Zoom in na agulha", acao: () => adicionarMotion("zoom") },
            { rotulo: "Título animado na agulha", acao: () => adicionarMotion("titulo") },
            { rotulo: "Etiqueta animada na agulha", acao: () => adicionarMotion("etiqueta") },
            "linha",
            { rotulo: "Transição chicote", acao: () => adicionarMotion("chicote") },
            { rotulo: "Transição flash", acao: () => adicionarMotion("flash") },
            { rotulo: "Transição fade preto", acao: () => adicionarMotion("preto") },
            { rotulo: "Transição vazamento de luz", acao: () => adicionarMotion("luz") },
          ]}
        />
        <Menu
          nome="Personagem"
          aberto={menuAberto === "Personagem"}
          abrir={setMenuAberto}
          itens={[
            ...personagens.map((p) => ({ rotulo: `Pôr ${p.arquivo.replace(/\.\w+$/, "")} no cursor`, acao: () => adicionarPersonagem(p.arquivo) })),
            "linha" as const,
            { rotulo: "Ver todos na biblioteca", acao: () => setAbaBib("personagens") },
          ]}
        />
        <Menu
          nome="Som"
          aberto={menuAberto === "Som"}
          abrir={setMenuAberto}
          itens={[
            ...sons.map((s) => ({ rotulo: `Pôr ${s.arquivo} no cursor`, acao: () => adicionarSom(s.arquivo) })),
            "linha" as const,
            { rotulo: "Ver todos na biblioteca", acao: () => setAbaBib("sons") },
          ]}
        />
        <Menu
          nome={pedidosAbertos ? `Agentes · ${pedidosAbertos}` : "Agentes"}
          aceso={pedidosAbertos > 0}
          aberto={menuAberto === "Agentes"}
          abrir={setMenuAberto}
          itens={[
            { rotulo: "Escrever pedido pro agente", acao: () => abrirAgente() },
            { rotulo: "Cortar silêncios e respiros", acao: () => abrirAgente("corta os silêncios e respiros do vídeo") },
            { rotulo: "Pôr som em cada entrada", acao: () => abrirAgente("põe um efeito sonoro sutil em cada cena e personagem que entra") },
            { rotulo: "Legendar a fala", acao: () => abrirAgente("transcreve a fala e cria as legendas com a palavra-chave em destaque") },
          ]}
        />
        <div className="nome-projeto">
          <b>{projeto.nome}</b> · {projeto.largura}×{projeto.altura} · {fps} fps
        </div>
        <span className="salvo">{salvo}</span>
        {render.status === "pronto" ? (
          <button className="btn-render" onClick={() => fetch("/api/abrir-saida")}>
            Abrir vídeo pronto
          </button>
        ) : (
          <button className="btn-render" onClick={renderizar} disabled={render.status === "rodando"}>
            {render.status === "rodando" ? `Renderizando ${render.progresso}%` : render.status === "erro" ? "Tentar renderizar de novo" : "Renderizar"}
          </button>
        )}
      </header>

      {/* ------------ biblioteca ------------ */}
      <aside className="biblioteca">
        <div className="rotulo">Biblioteca</div>
        <div className="abas">
          <button className={abaBib === "videos" ? "ativa" : ""} onClick={() => setAbaBib("videos")}>
            Vídeos
          </button>
          <button className={abaBib === "sons" ? "ativa" : ""} onClick={() => setAbaBib("sons")}>
            Sons
          </button>
          <button className={abaBib === "personagens" ? "ativa" : ""} onClick={() => setAbaBib("personagens")}>
            Personagens
          </button>
        </div>
        <div className="rolagem">
          {abaBib === "videos" ? (
            brutos.length ? (
              brutos.map((v) => (
                <div className="som" key={v.arquivo} data-video={v.arquivo}>
                  <span className="icone">▶</span>
                  <div>
                    <div className="nome">{v.arquivo}</div>
                    <div className="dur">{v.dur.toFixed(1)} s</div>
                  </div>
                  <button className="icone" onClick={() => adicionarVideo(v.arquivo, v.dur)} title="Pôr na timeline">
                    +
                  </button>
                </div>
              ))
            ) : (
              <p className="dica">Põe o vídeo bruto na pasta public/brutos que ele aparece aqui.</p>
            )
          ) : abaBib === "sons" ? (
            sons.length ? (
              sons.map((s) => <LinhaSom key={s.arquivo} arquivo={s.arquivo} tocando={somTocando === s.arquivo} tocar={tocarPrevia} pôr={adicionarSom} />)
            ) : (
              <p className="dica">Nenhum som ainda. Joga arquivos .mp3 ou .wav na pasta public/sfx que eles aparecem aqui.</p>
            )
          ) : personagens.length ? (
            <>
              <div className="grade-personagens">
                {personagens.map((p) => (
                  <button key={p.arquivo} title={`Pôr ${p.arquivo} no cursor`} onClick={() => adicionarPersonagem(p.arquivo)}>
                    <img src={`/personagens/${p.arquivo}`} alt={p.arquivo} />
                  </button>
                ))}
              </div>
              <p className="dica">Clica num personagem pra ele entrar onde tá a agulha verde da timeline.</p>
            </>
          ) : (
            <p className="dica">Nenhum personagem. Põe imagens .svg ou .png em public/personagens.</p>
          )}
        </div>
      </aside>

      {/* ------------ centro ------------ */}
      <main className="centro">
        <section className="palco">
          <div className="palco-video">
            <div>
              <Player
                ref={player}
                component={Video}
                inputProps={projeto}
                durationInFrames={projeto.duracao}
                compositionWidth={projeto.largura}
                compositionHeight={projeto.altura}
                fps={fps}
                initialFrame={Math.min(45, projeto.duracao - 1)}
                style={{ width: "100%", height: "100%" }}
                clickToPlay
                numberOfSharedAudioTags={48}
                acknowledgeRemotionLicense
              />
            </div>
          </div>
        </section>
        <section className="propriedades">
          <div className="rotulo">Propriedades</div>
          {sel && selecionado ? (
            <Propriedades trilha={sel.trilha} item={selecionado as any} projeto={projeto} sons={sons} personagens={personagens} mudar={mudarSel} apagar={apagarSel} />
          ) : (
            <p className="dica" style={{ padding: "0 12px" }}>
              Clica num bloco da timeline pra editar o texto, a cor, o tempo ou o volume.
            </p>
          )}
        </section>
      </main>

      {/* ------------ agente + cores ------------ */}
      <aside className="lateral">
        <section className="agente">
          <div className="rotulo">
            Agente <span>{showRodando ? `${showRodando} agentes editando agora` : pedidosAbertos ? `${pedidosAbertos} na fila` : "fila vazia"}</span>
          </div>
          <div className="pedidos">
            {pedidos.length === 0 && <p className="dica">Escreve o que tu quer mudar no vídeo. O pedido vai pra fila e o Claude faz no terminal.</p>}
            {[...pedidos].reverse().map((p) => (
              <article className="pedido" key={p.id}>
                <p>{p.texto}</p>
                {p.resposta && <p style={{ color: "var(--apagado)" }}>{p.resposta}</p>}
                <footer>
                  <span>em {timecode(p.frame ?? 0, fps)}</span>
                  <span className={`status-${p.status}`}>{p.status}</span>
                </footer>
              </article>
            ))}
          </div>
          <div className="escrever">
            <textarea
              ref={campoPedido}
              value={textoPedido}
              placeholder="ex.: troca a legenda da cena 2 e põe um whoosh quando a moeda entra"
              onChange={(e) => setTextoPedido(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) mandarPedido();
              }}
            />
            {erroPedido && <span className="erro">{erroPedido}</span>}
            <div className="linha-btn">
              <small>⌘↵ manda · vai junto o tempo {timecode(frame, fps)}</small>
              <button className="btn-mandar" disabled={!textoPedido.trim()} onClick={mandarPedido}>
                Mandar
              </button>
            </div>
          </div>
        </section>
        <section>
          <div className="rotulo">Cores do projeto</div>
          <div className="cores">
            {Object.entries(projeto.cores).map(([nome, valor]) => (
              <label className="cor" key={nome} title={`${NOMES_COR[nome] ?? nome} · ${valor.toUpperCase()} · clica pra trocar`}>
                <i style={{ background: valor }} />
                <span>{NOMES_COR[nome] ?? nome}</span>
                <input type="color" value={valor} onChange={(e) => mudar((p) => ((p.cores[nome] = e.target.value), p))} />
              </label>
            ))}
          </div>
        </section>
      </aside>

      {/* ------------ timeline ------------ */}
      <section className="timeline">
        <div className="barra-tl">
          <button className="icone" onClick={() => player.current?.toggle()} title="Tocar ou pausar (espaço)">
            {tocando ? "❚❚" : "▶"}
          </button>
          <span className="tempo">
            {timecode(frame, fps)} <small>/ {timecode(projeto.duracao, fps)}</small>
          </span>
          <button className="adicionar" onClick={adicionarCena}>
            + cena
          </button>
          <button className="adicionar" onClick={adicionarTexto}>
            + legenda
          </button>
          <span className="espaco" />
          <span className="zoom">
            zoom
            <input type="range" min={0.3} max={12} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          </span>
        </div>
        <div className="trilhas">
          <div className="cabecas">
            {trilhasVisiveis.map((t) => (
              <div className="cabeca" key={t.chave} style={{ height: alturaTrilha(t.chave) }}>
                <i style={{ background: t.cor }} /> {t.nome}
              </div>
            ))}
          </div>
          <div className="area" ref={areaTl}>
            <div style={{ width: largura, position: "relative" }}>
              <div
                className="regua"
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  irPara((e.clientX - r.left) / zoom);
                  const mover = (ev: PointerEvent) => irPara((ev.clientX - r.left) / zoom);
                  const soltar = () => (window.removeEventListener("pointermove", mover), window.removeEventListener("pointerup", soltar));
                  window.addEventListener("pointermove", mover);
                  window.addEventListener("pointerup", soltar);
                }}
              >
                {Array.from({ length: Math.ceil(projeto.duracao / passoRegua) + 4 }, (_, i) => (
                  <div key={i}>
                    <i style={{ left: i * passoRegua * zoom }} />
                    {i % 2 === 0 && <span style={{ left: i * passoRegua * zoom }}>{timecode(i * passoRegua, fps).slice(0, 5)}</span>}
                  </div>
                ))}
              </div>
              {trilhasVisiveis.map((t) => (
                <div className="faixa" data-trilha={t.chave} key={t.chave} style={{ height: alturaTrilha(t.chave) }} onPointerDown={() => setSel(null)}>
                  {((projeto[t.chave] ?? []) as Record<string, any>[]).map((x) => {
                    const dur = t.chave === "sons" || t.chave === "voz" ? Math.round((durSons.get(x.arquivo) ?? 1) * fps) : x.dur;
                    return (
                      <div
                        key={x.id}
                        data-id={x.id}
                        className={`clipe c-${t.chave === "voz" ? "voz" : t.chave === "videos" ? "video" : t.chave === "motion" ? "motion" : t.chave === "cenas" ? "cena" : t.chave === "textos" ? "texto" : t.chave === "personagens" ? "personagem" : "som"} ${sel?.id === x.id ? "sel" : ""}`}
                        style={{
                          left: x.inicio * zoom,
                          width: Math.max(14, dur * zoom),
                          ...(t.chave === "sons" ? { top: 6 + (linhaDoSom.get(x.id) ?? 0) * 34, height: 30 } : {}),
                        }}
                        onPointerDown={(e) => arrastar(e, t.chave, x.id, "mover")}
                        onDoubleClick={() => irPara(x.inicio)}
                        title={rotuloClipe(t.chave, x)}
                      >
                        {(t.chave === "sons" || t.chave === "voz") && <OndaClipe arquivo={x.arquivo} />}
                        {t.chave === "personagens" && <img src={`/personagens/${x.arquivo}`} alt="" />}
                        <b>{rotuloClipe(t.chave, x)}</b>
                        {t.chave !== "sons" && t.chave !== "voz" && <span className="alca" onPointerDown={(e) => arrastar(e, t.chave, x.id, "esticar")} />}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="fim" style={{ left: projeto.duracao * zoom, right: 0, top: 22 }} />
              <div className="agulha" style={{ left: frame * zoom }} />
            </div>
          </div>
        </div>
      </section>

      {aviso && <div className="aviso">{aviso}</div>}
      {Object.entries(cursores).map(([n, c]) => (
        <SetaAgente key={n} nome={n} c={c} />
      ))}
    </div>
  );
};

/* ---------------- peças menores ---------------- */

const LinhaSom: React.FC<{ arquivo: string; tocando: boolean; tocar: (a: string) => void; pôr: (a: string) => void }> = ({ arquivo, tocando, tocar, pôr }) => {
  const info = useInfoSom(arquivo);
  return (
    <div className="som">
      <button className={`icone ${tocando ? "tocando" : ""}`} onClick={() => tocar(arquivo)} title="Ouvir">
        {tocando ? "■" : "▶"}
      </button>
      <div>
        <div className="nome">{arquivo.replace(/\.\w+$/, "")}</div>
        {info ? <Onda picos={info.picos} cor="var(--t-som)" /> : <div className="onda" />}
        <div className="dur">{info ? `${info.dur.toFixed(1)} s` : "lendo…"}</div>
      </div>
      <button className="icone" onClick={() => pôr(arquivo)} title="Pôr no vídeo onde tá a agulha">
        +
      </button>
    </div>
  );
};

const OndaClipe: React.FC<{ arquivo: string }> = ({ arquivo }) => {
  const info = useInfoSom(arquivo);
  return info ? <Onda picos={info.picos} /> : null;
};

const Propriedades: React.FC<{
  trilha: Trilha;
  item: Record<string, any>;
  projeto: Projeto;
  sons: { arquivo: string }[];
  personagens: { arquivo: string }[];
  mudar: (campo: string, v: string | number) => void;
  apagar: () => void;
}> = ({ trilha, item, projeto, sons, personagens, mudar, apagar }) => {
  const fps = projeto.fps;
  const seg = (f: number) => (f / fps).toFixed(2);
  const t = TRILHAS.find((x) => x.chave === trilha)!;
  const num = (campo: string, rotulo: string) => (
    <label className="campo">
      <span>{rotulo} (s)</span>
      <input type="number" step={0.1} min={0} value={seg(item[campo])} onChange={(e) => mudar(campo, Math.max(0, Math.round(Number(e.target.value) * fps)))} />
    </label>
  );
  return (
    <>
      <div className="campos">
        <span className="tag">
          <i style={{ background: t.cor }} /> {t.nome}
        </span>
        {trilha === "cenas" && (
          <>
            <label className="campo">
              <span>título</span>
              <textarea value={item.titulo} onChange={(e) => mudar("titulo", e.target.value)} />
            </label>
            <label className="campo">
              <span>fundo</span>
              <select value={item.fundo} onChange={(e) => mudar("fundo", e.target.value)}>
                {Object.keys(projeto.cores).map((c) => (
                  <option key={c} value={c}>
                    {NOMES_COR[c] ?? c}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {trilha === "textos" && (
          <>
            <label className="campo">
              <span>legenda</span>
              <textarea value={item.texto} onChange={(e) => mudar("texto", e.target.value)} />
            </label>
            <label className="campo">
              <span>palavra em destaque</span>
              <input value={item.destaque} onChange={(e) => mudar("destaque", e.target.value)} />
            </label>
          </>
        )}
        {trilha === "motion" && item.tipo === "etiqueta" && (
          <label className="campo">
            <span>etiqueta (número · texto)</span>
            <input value={item.texto} onChange={(e) => mudar("texto", e.target.value)} />
          </label>
        )}
        {trilha === "motion" && item.tipo === "titulo" && (
          <label className="campo">
            <span>título (palavra entre *asteriscos* fica em destaque)</span>
            <textarea value={item.texto} onChange={(e) => mudar("texto", e.target.value)} />
          </label>
        )}
        {trilha === "motion" && item.tipo === "zoom" && (
          <label className="campo">
            <span>força do zoom · {Math.round((item.forca ?? 0.18) * 100)}%</span>
            <input type="range" min={0.05} max={0.6} step={0.01} value={item.forca ?? 0.18} onChange={(e) => mudar("forca", Number(e.target.value))} />
          </label>
        )}
        {trilha === "videos" && (
          <label className="campo">
            <span>volume da fala · {Math.round((item.volume ?? 1) * 100)}%</span>
            <input type="range" min={0} max={2} step={0.05} value={item.volume ?? 1} onChange={(e) => mudar("volume", Number(e.target.value))} />
          </label>
        )}
        {trilha === "personagens" && (
          <label className="campo">
            <span>personagem</span>
            <select value={item.arquivo} onChange={(e) => mudar("arquivo", e.target.value)}>
              {personagens.map((p) => (
                <option key={p.arquivo}>{p.arquivo}</option>
              ))}
            </select>
          </label>
        )}
        {trilha === "sons" && (
          <>
            <label className="campo">
              <span>arquivo</span>
              <select value={item.arquivo} onChange={(e) => mudar("arquivo", e.target.value)}>
                {sons.map((s) => (
                  <option key={s.arquivo}>{s.arquivo}</option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>volume · {Math.round(item.volume * 100)}%</span>
              <input type="range" min={0} max={1} step={0.05} value={item.volume} onChange={(e) => mudar("volume", Number(e.target.value))} />
            </label>
          </>
        )}
        <div className="dupla">
          {num("inicio", "começa em")}
          {trilha !== "sons" && num("dur", "duração")}
        </div>
        <button className="btn-apagar" onClick={apagar}>
          Apagar da timeline
        </button>
      </div>
      <pre className="codigo">
        {Object.entries(item)
          .map(([k, v]) => `${k}: `)
          .map((k, i) => (
            <span key={i}>
              <b>{k}</b>
              {JSON.stringify(Object.values(item)[i])}
              {"\n"}
            </span>
          ))}
      </pre>
    </>
  );
};
