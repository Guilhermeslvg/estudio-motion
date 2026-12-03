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
import type { Cena, Clipe, Motion, Personagem, Projeto, Texto } from "./tipos";

const { fontFamily: DISPLAY } = loadFont("normal", { weights: ["700", "800"], subsets: ["latin", "latin-ext"] });
const { fontFamily: SERIF } = loadSerif("italic", { subsets: ["latin", "latin-ext"] });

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
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 70, lineHeight: 1.1, color: p.cores.texto, textAlign: "center", textShadow: "0 4px 24px rgba(0,0,0,.55), 0 2px 4px rgba(0,0,0,.6)" }}>
        {palavras.map((w, i) => {
          const aparece = interpolate(frame, [i * 4, i * 4 + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const ehDestaque = item.destaque && w.toLowerCase().replace(/[^\p{L}]/gu, "") === item.destaque.toLowerCase();
          return (
            <span
              key={i}
              style={{
                opacity: aparece,
                display: "inline-block",
                marginRight: 18,
                transform: `translateY(${(1 - aparece) * 20}px)`,
                ...(ehDestaque ? { fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 92, color: p.cores.destaque } : {}),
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

const FlashView: React.FC<{ m: Motion }> = ({ m }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 2, m.dur], [0, 0.85, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#fff", opacity: o }} />;
};

export const Video: React.FC<Projeto> = (p) => {
  const frame = useCurrentFrame();
  const motion = p.motion ?? [];
  const escala = escalaZoom(frame, motion);
  return (
    <AbsoluteFill style={{ background: p.cores.fundo }}>
      <AbsoluteFill style={{ transform: `scale(${escala})` }}>
        {(p.videos ?? []).map((c) => (
          <Sequence key={c.id} from={c.inicio} durationInFrames={c.dur} name={`vídeo · ${c.arquivo}`}>
            <VideoView clipe={c} />
          </Sequence>
        ))}
      </AbsoluteFill>
      {p.cenas.map((c) => (
        <Sequence key={c.id} from={c.inicio} durationInFrames={c.dur} name={`cena · ${c.titulo}`}>
          <CenaView cena={c} p={p} />
        </Sequence>
      ))}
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
        .filter((m) => m.tipo !== "zoom")
        .map((m) => (
          <Sequence key={m.id} from={m.inicio} durationInFrames={m.dur} name={`motion · ${m.tipo}`}>
            {m.tipo === "titulo" ? <TituloView m={m} p={p} /> : <FlashView m={m} />}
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
