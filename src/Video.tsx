import React from "react";
import {
  AbsoluteFill,
  Html5Audio,
  Html5Video,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as loadSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadLegenda } from "@remotion/google-fonts/Manrope";
import { CenaMotion } from "./cenas";
import type { Cena, Clipe, Motion, Personagem, Projeto, Texto } from "./tipos";

const { fontFamily: DISPLAY } = loadFont("normal", { weights: ["700", "800"], subsets: ["latin", "latin-ext"] });
const { fontFamily: SERIF } = loadSerif("italic", { subsets: ["latin", "latin-ext"] });
const { fontFamily: LEGENDA } = loadLegenda("normal", { weights: ["700", "800"], subsets: ["latin", "latin-ext"] });

const corDe = (p: Projeto, nome: string) => p.cores[nome] ?? nome;

const CenaView: React.FC<{ cena: Cena; p: Projeto }> = ({ cena, p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 200 } });
  const sai = interpolate(frame, [cena.dur - 8, cena.dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: corDe(p, cena.fundo), opacity: sai }}>
      <div
        style={{
          position: "absolute",
          top: 260,
          left: 90,
          right: 90,
          fontFamily: DISPLAY,
          fontWeight: 800,
          fontSize: 118,
          lineHeight: 0.95,
          letterSpacing: -4,
          color: p.cores.texto,
          transform: `translateY(${(1 - entra) * 80}px)`,
          opacity: entra,
        }}
      >
        {cena.titulo}
      </div>
    </AbsoluteFill>
  );
};

const PersonagemView: React.FC<{ item: Personagem }> = ({ item }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 9, mass: 0.6 } });
  const sai = interpolate(frame, [item.dur - 6, item.dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flutua = Math.sin(frame / 9) * 14;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Img
        src={staticFile(`personagens/${item.arquivo}`)}
        style={{ width: 620, transform: `translateY(${flutua + 120}px) scale(${pop * sai})` }}
      />
    </AbsoluteFill>
  );
};

const TextoView: React.FC<{ item: Texto; p: Projeto }> = ({ item, p }) => {
  const frame = useCurrentFrame();
  const palavras = item.texto.split(" ");
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", padding: `0 80px ${Math.round(p.altura * (p.altura > p.largura ? 0.16 : 0.08))}px` }}>
      <div style={{ fontFamily: LEGENDA, fontWeight: 800, fontSize: 66, letterSpacing: -1.5, lineHeight: 1.1, color: p.cores.texto, textAlign: "center", textShadow: "0 4px 24px rgba(0,0,0,.7), 0 2px 4px rgba(0,0,0,.7)" }}>
        {palavras.map((w, i) => {
          const aparece = interpolate(frame, [i * 4, i * 4 + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const ehDestaque = item.destaque && w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") === item.destaque.toLowerCase();
          return (
            <span
              key={i}
              style={{
                opacity: aparece,
                display: "inline-block",
                marginRight: 18,
                transform: `translateY(${(1 - aparece) * 20}px)`,
                ...(ehDestaque ? { color: p.cores.destaque, textShadow: `0 0 28px ${p.cores.destaque}99, 0 4px 20px rgba(0,0,0,.7)` } : {}),
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// zoom: entra suave, segura, sai suave
const escalaZoom = (frame: number, motion: Motion[]) =>
  motion
    .filter((m) => m.tipo === "zoom" && frame >= m.inicio && frame < m.inicio + m.dur)
    .reduce((acc, m) => {
      const t = frame - m.inicio;
      const k = Math.max(0, Math.min(1, t / 8, (m.dur - t) / 8));
      return acc * (1 + (m.forca ?? 0.18) * k * k * (3 - 2 * k));
    }, 1);

// chicote: o vídeo desliza rápido de lado com borrão no meio do corte
const chicote = (frame: number, motion: Motion[], largura: number) =>
  motion
    .filter((m) => m.tipo === "chicote" && frame >= m.inicio && frame < m.inicio + m.dur)
    .reduce(
      (acc, m) => {
        const t = (frame - m.inicio) / m.dur; // 0..1, corte no meio
        const lado = t < 0.5 ? -1 : 1;
        const forca = Math.sin(t * Math.PI);
        return { x: acc.x + lado * forca * largura * 0.18, blur: acc.blur + forca * 28 };
      },
      { x: 0, blur: 0 },
    );

const VideoView: React.FC<{ clipe: Clipe }> = ({ clipe }) => (
  <Html5Video
    src={staticFile(`brutos/${clipe.arquivo}`)}
    trimBefore={clipe.de}
    volume={clipe.volume ?? 1}
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
);

const TituloView: React.FC<{ m: Motion; p: Projeto }> = ({ m, p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, mass: 0.7 } });
  const sai = interpolate(frame, [m.dur - 6, m.dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const partes = (m.texto ?? "").split("*");
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: sai }}>
      <div
        style={{
          fontFamily: DISPLAY, fontWeight: 800, fontSize: Math.round(p.altura * 0.13), letterSpacing: -3, lineHeight: 1,
          color: p.cores.texto, textAlign: "center", padding: "0 60px",
          transform: `scale(${0.6 + pop * 0.4}) rotate(${(1 - pop) * -4}deg)`, textShadow: "0 10px 40px rgba(0,0,0,.5)",
        }}
      >
        {partes.map((t, i) =>
          i % 2 ? <span key={i} style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, color: p.cores.destaque }}>{t}</span> : <span key={i}>{t}</span>,
        )}
      </div>
    </AbsoluteFill>
  );
};

const PretoView: React.FC<{ m: Motion }> = ({ m }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, m.dur / 2, m.dur], [0, 1, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#000", opacity: o }} />;
};

const LuzView: React.FC<{ m: Motion }> = ({ m }) => {
  const frame = useCurrentFrame();
  const t = frame / m.dur;
  const o = Math.sin(Math.min(1, t) * Math.PI) * 0.9;
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: "screen",
        opacity: o,
        background: `radial-gradient(60% 80% at ${-20 + t * 140}% 40%, rgba(255,170,60,.95), rgba(255,80,40,.45) 40%, transparent 70%)`,
      }}
    />
  );
};

const EtiquetaView: React.FC<{ m: Motion; p: Projeto }> = ({ m, p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 18 } });
  const sai = interpolate(frame, [m.dur - 8, m.dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const [num, ...resto] = (m.texto ?? "").split("·");
  const u = p.altura / 1080;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute", top: 70 * u, left: 70 * u, display: "flex", alignItems: "stretch", overflow: "hidden",
          borderRadius: 10 * u, boxShadow: "0 10px 30px rgba(0,0,0,.35)",
          transform: `translateX(${(1 - entra) * -120 - sai * 140}%)`, opacity: 1 - sai,
        }}
      >
        <div style={{ background: p.cores.destaque, color: "#111", fontFamily: DISPLAY, fontWeight: 800, fontSize: 40 * u, padding: `${12 * u}px ${18 * u}px` }}>
          {num.trim()}
        </div>
        <div style={{ background: "rgba(14,15,18,.88)", color: "#fff", fontFamily: DISPLAY, fontWeight: 700, fontSize: 40 * u, padding: `${12 * u}px ${24 * u}px`, letterSpacing: -0.5 }}>
          {resto.join("·").trim()}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FlashView: React.FC<{ m: Motion }> = ({ m }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 2, m.dur], [0, 0.85, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#fff", opacity: o }} />;
};

export const Video: React.FC<Projeto> = (p) => {
  const frame = useCurrentFrame();
  const motion = p.motion ?? [];
  const escala = escalaZoom(frame, motion);
  const ch = chicote(frame, motion, p.largura);
  return (
    <AbsoluteFill style={{ background: p.cores.fundo }}>
      <AbsoluteFill style={{ transform: `translateX(${ch.x}px) scale(${escala})`, filter: ch.blur > 0.5 ? `blur(${ch.blur}px)` : undefined }}>
        {(p.videos ?? []).map((c) => (
          <Sequence key={c.id} from={c.inicio} durationInFrames={c.dur} name={`vídeo · ${c.arquivo}`}>
            <VideoView clipe={c} />
          </Sequence>
        ))}
        {p.cenas.map((c) => (
          <Sequence key={c.id} from={c.inicio} durationInFrames={c.dur} name={`cena · ${c.titulo}`}>
            {c.tipo ? <CenaMotion cena={c} /> : <CenaView cena={c} p={p} />}
          </Sequence>
        ))}
      </AbsoluteFill>
      {p.personagens.map((it) => (
        <Sequence key={it.id} from={it.inicio} durationInFrames={it.dur} name={`personagem · ${it.arquivo}`}>
          <PersonagemView item={it} />
        </Sequence>
      ))}
      {p.textos.map((t) => (
        <Sequence key={t.id} from={t.inicio} durationInFrames={t.dur} name={`texto · ${t.texto}`}>
          <TextoView item={t} p={p} />
        </Sequence>
      ))}
      {motion
        .filter((m) => m.tipo !== "zoom" && m.tipo !== "chicote")
        .map((m) => (
          <Sequence key={m.id} from={m.inicio} durationInFrames={m.dur} name={`motion · ${m.tipo}`}>
            {m.tipo === "titulo" ? (
              <TituloView m={m} p={p} />
            ) : m.tipo === "etiqueta" ? (
              <EtiquetaView m={m} p={p} />
            ) : m.tipo === "preto" ? (
              <PretoView m={m} />
            ) : m.tipo === "luz" ? (
              <LuzView m={m} />
            ) : (
              <FlashView m={m} />
            )}
          </Sequence>
        ))}
      {(p.voz ?? []).map((s) => (
        <Sequence key={s.id} from={s.inicio} name={`voz · ${s.arquivo}`}>
          <Html5Audio src={staticFile(s.arquivo)} volume={s.volume} />
        </Sequence>
      ))}
      {p.sons.map((s) => (
        <Sequence key={s.id} from={s.inicio} name={`som · ${s.arquivo}`}>
          <Html5Audio src={staticFile(`sfx/${s.arquivo}`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
