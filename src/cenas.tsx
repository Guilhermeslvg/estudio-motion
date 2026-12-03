import React from "react";
import { AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadManrope } from "@remotion/google-fonts/Manrope";
import { loadFont as loadDM } from "@remotion/google-fonts/DMSans";
import type { Cena } from "./tipos";

// Cenas de motion do Conversa Hub (modo premium: verde-escuro, vidro, brilho verde)
const { fontFamily: TITULO } = loadManrope("normal", { weights: ["600", "700", "800"], subsets: ["latin", "latin-ext"] });
const { fontFamily: CORPO } = loadDM("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });

const V = {
  fundo: "#08150f",
  fundo2: "#0a1c14",
  verde: "#0fa66c",
  brilho: "#22c98a",
  menta: "#8ef7cd",
  grad: "linear-gradient(135deg,#12c785,#0a8f8c)",
  vermelho: "#ff5a5f",
  laranja: "#f5a524",
  texto: "#eef7f2",
  apagado: "rgba(238,247,242,.55)",
};

const vidro: React.CSSProperties = {
  background: "linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.025))",
  border: "1px solid rgba(142,247,205,.18)",
  boxShadow: "0 30px 80px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08), 0 0 60px rgba(34,201,138,.08)",
  backdropFilter: "blur(18px)",
  borderRadius: 22,
};

const cl = (v: number) => Math.max(0, Math.min(1, v));
const useEntra = (atraso = 0, damping = 14) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - atraso, fps, config: { damping, mass: 0.7 } });
};

/* fundo comum: brilho verde, grade fina e partículas */
const Fundo: React.FC<{ tom?: "verde" | "vermelho" }> = ({ tom = "verde" }) => {
  const frame = useCurrentFrame();
  const cor = tom === "verde" ? "34,201,138" : "255,90,95";
  return (
    <AbsoluteFill style={{ background: `radial-gradient(70% 70% at 50% 45%, ${V.fundo2}, ${V.fundo} 70%)` }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(142,247,205,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(142,247,205,.045) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
          backgroundPosition: `0 ${frame * 0.6}px`,
          maskImage: "radial-gradient(60% 60% at 50% 50%, #000, transparent)",
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(35% 45% at 50% 48%, rgba(${cor},.16), transparent 70%)` }} />
      {new Array(28).fill(0).map((_, i) => {
        const x = random(`px${i}`) * 1920;
        const y = (random(`py${i}`) * 1080 - frame * (0.4 + random(`pv${i}`) * 0.8) + 1080) % 1080;
        const s = 2 + random(`ps${i}`) * 3;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: 9, background: `rgba(${cor},${0.25 + random(`po${i}`) * 0.4})`, boxShadow: `0 0 10px rgba(${cor},.8)` }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* 1. celular apitando */
const Zap: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const entra = useEntra(0, 12);
  const n = Math.floor(interpolate(frame, [8, 62], [1, 99], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const treme = frame > 10 ? Math.sin(frame * 2.2) * 4 * (0.6 + 0.4 * Math.sin(frame / 5)) : 0;
  const msgs = [
    { t: "oi, tem horário?", x: 380, y: 230, d: 10 },
    { t: "quanto custa?", x: 1290, y: 200, d: 18 },
    { t: "alguém aí??", x: 330, y: 560, d: 26 },
    { t: "vocês abrem sábado?", x: 1270, y: 520, d: 33 },
    { t: "oi", x: 520, y: 760, d: 40 },
    { t: "???", x: 1240, y: 770, d: 46 },
  ];
  return (
    <AbsoluteFill>
      <Fundo tom="vermelho" />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 14) % 42) / 42;
        return (
          <div key={i} style={{ position: "absolute", left: 960 - 200 - t * 220, top: 470 - 200 - t * 220, width: 400 + t * 440, height: 400 + t * 440, borderRadius: "50%", border: `2px solid rgba(255,90,95,${0.4 * (1 - t)})` }} />
        );
      })}
      <div
        style={{
          position: "absolute", left: 960 - 165, top: 120, width: 330, height: 660, borderRadius: 52, background: "#050b08",
          border: "10px solid #1b2a22", boxShadow: "0 40px 120px rgba(0,0,0,.6), 0 0 80px rgba(255,90,95,.18)",
          transform: `translateX(${treme}px) rotate(${treme * 0.4}deg) scale(${0.7 + entra * 0.3})`, opacity: entra, overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", top: 12, left: 115, width: 80, height: 22, borderRadius: 12, background: "#000" }} />
        <div style={{ padding: "58px 20px 0", fontFamily: TITULO, color: V.texto, fontWeight: 800, fontSize: 26 }}>Conversas</div>
        {new Array(8).fill(0).map((_, i) => {
          const ap = cl((frame - 6 - i * 5) / 6);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", opacity: ap, transform: `translateY(${(1 - ap) * 20}px)` }}>
              <div style={{ width: 40, height: 40, borderRadius: 20, background: `hsl(${(i * 47) % 360} 35% 40%)` }} />
              <div style={{ flex: 1 }}>
                <div style={{ height: 10, width: 110, borderRadius: 5, background: "rgba(255,255,255,.5)" }} />
                <div style={{ height: 8, width: 150, borderRadius: 4, background: "rgba(255,255,255,.18)", marginTop: 7 }} />
              </div>
              <div style={{ minWidth: 24, height: 24, borderRadius: 12, background: V.vermelho, color: "#fff", fontFamily: CORPO, fontWeight: 700, fontSize: 13, display: "grid", placeItems: "center" }}>
                {1 + ((i * 3) % 9)}
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute", left: 960 + 120, top: 90, minWidth: 120, height: 92, padding: "0 22px", borderRadius: 46, background: V.vermelho,
          color: "#fff", fontFamily: TITULO, fontWeight: 800, fontSize: 52, display: "grid", placeItems: "center",
          boxShadow: "0 0 50px rgba(255,90,95,.7)", transform: `scale(${entra * (1 + (n >= 99 ? 0.08 * Math.sin(frame / 2) : 0))})`,
        }}
      >
        {n >= 99 ? "99+" : n}
      </div>
      {msgs.map((m, i) => {
        const e = useEntraLocal(frame, m.d);
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: m.x, top: m.y, transform: `translate(-50%,-50%) scale(${e}) rotate(${(i % 2 ? 1 : -1) * 3}deg)`,
              ...vidro, borderRadius: 20, padding: "16px 26px", fontFamily: CORPO, fontWeight: 600, fontSize: 30, color: V.texto,
              border: "1px solid rgba(255,90,95,.35)",
            }}
          >
            {m.t}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
const useEntraLocal = (frame: number, d: number) => spring({ frame: frame - d, fps: 30, config: { damping: 11, mass: 0.6 } });

/* 2. lista gigante sem resposta */
const Lista: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const nomes = ["Mariana", "Carlos", "Dra. Paula", "Juliana", "Rafael", "Beatriz", "Fernanda", "Lucas", "Camila", "Rodrigo", "Patrícia", "Gustavo", "Larissa", "André", "Vanessa", "Bruno", "Tatiane", "Diego"];
  const textos = ["oi, tem horário amanhã?", "consigo marcar pra hoje?", "qual o valor da consulta?", "ainda tá aberto?", "alguém me responde?", "quero remarcar", "tem vaga sábado?"];
  const sobe = frame * 9;
  const cont = Math.floor(interpolate(frame, [0, 90], [12, 147], { extrapolateRight: "clamp" }));
  return (
    <AbsoluteFill>
      <Fundo tom="vermelho" />
      <AbsoluteFill style={{ perspective: 1400 }}>
        <div
          style={{
            position: "absolute", left: 420, top: 0, width: 880, height: 1080, transform: "rotateX(22deg) rotateZ(-4deg)",
            maskImage: "linear-gradient(transparent, #000 18%, #000 75%, transparent)",
          }}
        >
          <div style={{ transform: `translateY(${-sobe + 40}px)` }}>
            {new Array(18 * 2).fill(0).map((_, i) => (
              <div key={i} style={{ ...vidro, borderRadius: 18, margin: "0 0 14px", padding: "18px 24px", display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ width: 54, height: 54, borderRadius: 27, background: `hsl(${(i * 53) % 360} 30% 42%)`, flexShrink: 0 }} />
                <div style={{ flex: 1, fontFamily: CORPO }}>
                  <div style={{ color: V.texto, fontWeight: 700, fontSize: 24 }}>{nomes[i % nomes.length]}</div>
                  <div style={{ color: V.apagado, fontSize: 22 }}>{textos[i % textos.length]}</div>
                </div>
                <div style={{ fontFamily: CORPO, fontWeight: 700, fontSize: 18, color: V.vermelho, border: "1px solid rgba(255,90,95,.5)", borderRadius: 30, padding: "6px 14px", whiteSpace: "nowrap" }}>
                  sem resposta · {1 + (i % 5)}h
                </div>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", right: 120, top: 360, textAlign: "right", fontFamily: TITULO, transform: `scale(${useEntraLocal(frame, 6)})` }}>
        <div style={{ fontSize: 150, fontWeight: 800, color: V.vermelho, lineHeight: 1, textShadow: "0 0 50px rgba(255,90,95,.6)", fontVariantNumeric: "tabular-nums" }}>{cont}</div>
        <div style={{ fontFamily: CORPO, fontSize: 30, fontWeight: 600, color: V.texto, marginTop: 6 }}>sem resposta</div>
      </div>
    </AbsoluteFill>
  );
};

/* 3. painéis de vidro: tudo num lugar só */
const Paineis: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const fila = Math.round(interpolate(frame, [30, 95], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const cartao = (atraso: number, extra: React.CSSProperties, filhos: React.ReactNode, giro = 0) => {
    const e = useEntraLocal(frame, atraso);
    const flutua = Math.sin((frame + atraso * 3) / 18) * 8;
    return (
      <div style={{ position: "absolute", ...vidro, padding: 30, fontFamily: CORPO, color: V.texto, opacity: e, transform: `translateY(${(1 - e) * 120 + flutua}px) rotateY(${giro * (1 - e * 0.6)}deg) scale(${0.85 + e * 0.15})`, ...extra }}>
        {filhos}
      </div>
    );
  };
  const rotulo = (t: string) => <div style={{ fontSize: 17, letterSpacing: 2.5, textTransform: "uppercase", color: V.apagado, fontWeight: 600 }}>{t}</div>;
  return (
    <AbsoluteFill style={{ perspective: 1600 }}>
      <Fundo />
      {cartao(0, { left: 960 - 130, top: 70, padding: "14px 26px", borderRadius: 40, display: "flex", alignItems: "center", gap: 12 }, (
        <>
          <div style={{ width: 16, height: 16, borderRadius: 8, background: V.brilho, boxShadow: `0 0 ${12 + 8 * Math.sin(frame / 4)}px ${V.brilho}` }} />
          <span style={{ fontWeight: 700, fontSize: 26 }}>WhatsApp conectado</span>
        </>
      ))}
      {cartao(8, { left: 150, top: 260, width: 470 }, (
        <>
          {rotulo("Chatbot")}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18 }}>
            <span style={{ fontFamily: TITULO, fontSize: 38, fontWeight: 800 }}>Ligado 24h</span>
            <div style={{ width: 84, height: 46, borderRadius: 23, background: frame > 30 ? V.grad : "rgba(255,255,255,.15)", position: "relative" }}>
              <div style={{ position: "absolute", top: 5, left: frame > 30 ? 43 : 5, width: 36, height: 36, borderRadius: 18, background: "#fff" }} />
            </div>
          </div>
          <div style={{ marginTop: 18, fontSize: 22, color: V.apagado }}>responde em 3 segundos</div>
        </>
      ), 25)}
      {cartao(14, { left: 960 - 260, top: 230, width: 520, border: `1px solid ${V.brilho}`, boxShadow: "0 0 90px rgba(34,201,138,.25), 0 30px 80px rgba(0,0,0,.5)" }, (
        <>
          {rotulo("Fila de atendimento")}
          <div style={{ fontFamily: TITULO, fontSize: 150, fontWeight: 800, lineHeight: 1.05, color: fila === 0 ? V.brilho : V.texto, fontVariantNumeric: "tabular-nums", textShadow: fila === 0 ? "0 0 40px rgba(34,201,138,.6)" : "none" }}>
            {fila}
          </div>
          <div style={{ fontSize: 24, color: V.apagado }}>{fila === 0 ? "ninguém esperando ✓" : "aguardando resposta"}</div>
          <div style={{ marginTop: 18, height: 10, borderRadius: 5, background: "rgba(255,255,255,.08)" }}>
            <div style={{ height: 10, borderRadius: 5, width: `${(1 - fila / 12) * 100}%`, background: V.grad, boxShadow: `0 0 20px ${V.brilho}` }} />
          </div>
        </>
      ))}
      {cartao(20, { left: 1300, top: 260, width: 470 }, (
        <>
          {rotulo("Agenda de hoje")}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginTop: 18 }}>
            {["08h", "09h", "10h", "11h", "13h", "14h", "15h", "16h"].map((h, i) => {
              const ok = frame > 40 + i * 6;
              return (
                <div key={h} style={{ textAlign: "center", padding: "12px 0", borderRadius: 12, fontWeight: 700, fontSize: 20, background: ok ? "rgba(34,201,138,.22)" : "rgba(255,255,255,.05)", border: `1px solid ${ok ? V.brilho : "rgba(255,255,255,.08)"}`, color: ok ? V.menta : V.apagado }}>
                  {h}
                </div>
              );
            })}
          </div>
        </>
      ), -25)}
      {cartao(26, { left: 330, top: 640, width: 420, padding: "22px 28px" }, (
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: 24, background: "#6658c1" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 22 }}>CRM · Mariana</div>
            <div style={{ fontSize: 18, color: V.apagado }}>cliente desde março · 4 visitas</div>
          </div>
        </div>
      ), 15)}
      {cartao(32, { left: 1170, top: 640, width: 420, padding: "22px 28px" }, (
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: V.grad, display: "grid", placeItems: "center", fontSize: 24 }}>📣</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 22 }}>Campanha enviada</div>
            <div style={{ fontSize: 18, color: V.apagado }}>320 contatos · 92% lidas</div>
          </div>
        </div>
      ), -15)}
    </AbsoluteFill>
  );
};

/* 4. robô responde e marca */
const Robo: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const e = useEntraLocal(frame, 0);
  const bob = Math.sin(frame / 8) * 10;
  const pisca = frame % 46 < 3 ? 0.15 : 1;
  const feliz = frame > 78;
  const falas = [
    { de: "cliente", t: "tem horário amanhã?", d: 8 },
    { de: "bot", t: "Tenho 14h e 16h. Qual prefere?", d: 28 },
    { de: "cliente", t: "16h", d: 52 },
    { de: "bot", t: "Marcado ✓ Até amanhã às 16h!", d: 72 },
  ];
  return (
    <AbsoluteFill>
      <Fundo />
      <div style={{ position: "absolute", left: 560 - 450, top: 450 - 450, width: 900, height: 900, borderRadius: "50%", background: `repeating-conic-gradient(from ${frame * 0.8}deg, rgba(34,201,138,.10) 0 8deg, transparent 8deg 20deg)`, maskImage: "radial-gradient(closest-side, #000 30%, transparent)" }} />
      <div style={{ position: "absolute", left: 560 - 170, top: 170, width: 340, transform: `translateY(${bob + (1 - e) * 200}px) scale(${e})` }}>
        <div style={{ margin: "0 auto", width: 6, height: 50, background: "#3a5a4a" }} />
        <div style={{ position: "absolute", left: 170 - 18, top: -24, width: 36, height: 36, borderRadius: 18, background: V.menta, boxShadow: `0 0 ${20 + 14 * Math.sin(frame / 5)}px ${V.brilho}` }} />
        <div style={{ height: 250, borderRadius: 70, background: "linear-gradient(160deg,#e9f9f1,#b9d9ca)", boxShadow: "0 30px 60px rgba(0,0,0,.4)", display: "grid", placeItems: "center" }}>
          <div style={{ width: 260, height: 150, borderRadius: 46, background: "#0b1a13", position: "relative", boxShadow: "inset 0 0 30px rgba(34,201,138,.25)" }}>
            {[70, 160].map((x) => (
              <div key={x} style={{ position: "absolute", left: x, top: 40, width: 32, height: 48 * pisca, marginTop: 24 * (1 - pisca), borderRadius: 16, background: V.menta, boxShadow: `0 0 18px ${V.brilho}` }} />
            ))}
            <div style={{ position: "absolute", left: 95, top: 104, width: 70, height: feliz ? 26 : 8, borderRadius: feliz ? "0 0 35px 35px" : 4, background: V.menta }} />
          </div>
        </div>
        <div style={{ margin: "16px auto 0", width: 230, height: 170, borderRadius: 50, background: "linear-gradient(160deg,#d6efe3,#a3c7b6)", display: "grid", placeItems: "center" }}>
          <div style={{ width: 80, height: 80, borderRadius: 24, background: V.grad, display: "grid", placeItems: "center", color: "#fff", fontFamily: TITULO, fontWeight: 800, fontSize: 48 }}>C</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1000, top: 150, width: 760, ...vidro, padding: 34, opacity: e, transform: `translateX(${(1 - e) * 120}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24, fontFamily: CORPO, color: V.texto }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: V.brilho }} />
          <span style={{ fontWeight: 700, fontSize: 24 }}>Clínica Sorriso</span>
          <span style={{ color: V.apagado, fontSize: 20 }}>· chatbot respondendo</span>
        </div>
        {falas.map((f, i) => {
          const a = useEntraLocal(frame, f.d);
          const bot = f.de === "bot";
          const digitando = bot && frame > f.d - 14 && frame < f.d;
          return (
            <div key={i} style={{ display: "flex", justifyContent: bot ? "flex-start" : "flex-end", marginBottom: 16, minHeight: 64 }}>
              {digitando ? (
                <div style={{ padding: "18px 24px", borderRadius: 22, background: "rgba(34,201,138,.18)", display: "flex", gap: 8 }}>
                  {[0, 1, 2].map((k) => <div key={k} style={{ width: 12, height: 12, borderRadius: 6, background: V.menta, opacity: 0.4 + 0.6 * Math.abs(Math.sin((frame + k * 4) / 4)) }} />)}
                </div>
              ) : (
                <div style={{ transform: `scale(${a})`, transformOrigin: bot ? "left" : "right", padding: "16px 24px", borderRadius: 22, maxWidth: 520, fontFamily: CORPO, fontSize: 28, fontWeight: 500, color: bot ? "#04120b" : V.texto, background: bot ? V.grad : "rgba(255,255,255,.1)", boxShadow: bot ? "0 0 30px rgba(34,201,138,.3)" : "none" }}>
                  {f.t}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* 5. pódio #1 com agenda cheia */
const Podio: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const bloco = (n: number, x: number, h: number, d: number, destaque = false) => {
    const e = useEntraLocal(frame, d);
    return (
      <div style={{ position: "absolute", left: x, bottom: 150, width: 280, height: h * e, borderRadius: "22px 22px 0 0", overflow: "hidden", ...(destaque ? { background: "linear-gradient(180deg, rgba(34,201,138,.55), rgba(10,143,140,.25))", border: `2px solid ${V.brilho}`, boxShadow: "0 0 100px rgba(34,201,138,.45)" } : { ...vidro, borderRadius: "22px 22px 0 0" }) }}>
        <div style={{ textAlign: "center", marginTop: 26, fontFamily: TITULO, fontWeight: 800, fontSize: destaque ? 110 : 80, color: destaque ? "#fff" : V.apagado, textShadow: destaque ? "0 0 30px rgba(142,247,205,.8)" : "none" }}>
          {destaque ? "#1" : n}
        </div>
      </div>
    );
  };
  const card = useEntraLocal(frame, 26);
  const linha = cl((frame - 10) / 70);
  const pts = [0, 0.12, 0.08, 0.3, 0.26, 0.5, 0.46, 0.72, 0.68, 1];
  const d = pts.map((p, i) => `${i ? "L" : "M"}${i * 200} ${560 - p * 480}`).join(" ");
  return (
    <AbsoluteFill>
      <Fundo />
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: 0.55 }}>
        <defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stopColor={V.verde} stopOpacity="0" /><stop offset="1" stopColor={V.menta} /></linearGradient></defs>
        <path d={d} transform="translate(60,120)" fill="none" stroke="url(#lg)" strokeWidth={6} strokeDasharray={3000} strokeDashoffset={3000 * (1 - linha)} style={{ filter: "drop-shadow(0 0 12px #22c98a)" }} />
      </svg>
      {bloco(2, 960 - 140 - 300, 250, 4)}
      {bloco(1, 960 - 140, 390, 0, true)}
      {bloco(3, 960 + 160, 190, 8)}
      <div style={{ position: "absolute", left: 960 - 230, top: 130, width: 460, ...vidro, padding: 26, fontFamily: CORPO, color: V.texto, transform: `translateY(${(1 - card) * -80 + Math.sin(frame / 14) * 6}px) scale(${card})` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: TITULO, fontWeight: 800, fontSize: 30 }}>Agenda da semana</span>
          <span style={{ fontWeight: 700, fontSize: 18, color: "#04120b", background: V.brilho, borderRadius: 20, padding: "6px 14px" }}>cheia</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8, marginTop: 18 }}>
          {new Array(15).fill(0).map((_, i) => {
            const ok = frame > 34 + i * 3;
            return <div key={i} style={{ height: 30, borderRadius: 8, background: ok ? V.grad : "rgba(255,255,255,.06)", boxShadow: ok ? "0 0 14px rgba(34,201,138,.4)" : "none" }} />;
          })}
        </div>
      </div>
      {new Array(40).fill(0).map((_, i) => {
        const t = frame - 20 - random(`cd${i}`) * 20;
        if (t < 0) return null;
        const x = 960 + (random(`cx${i}`) - 0.5) * 900 + Math.sin(t / 6 + i) * 20;
        const y = -20 + t * (5 + random(`cv${i}`) * 5);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 12, height: 6, borderRadius: 2, background: i % 3 ? V.brilho : V.menta, transform: `rotate(${t * 12 + i * 30}deg)` }} />;
      })}
    </AbsoluteFill>
  );
};

/* 6. marca */
const Marca: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const logo = useEntraLocal(frame, 2);
  const nome = useEntraLocal(frame, 10);
  const tag = useEntraLocal(frame, 20);
  const pill = useEntraLocal(frame, 30);
  return (
    <AbsoluteFill>
      <Fundo />
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, height: 2, background: `linear-gradient(90deg, transparent, ${V.brilho}, transparent)`, opacity: tag, boxShadow: `0 0 30px ${V.brilho}` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 140 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div style={{ width: 170, height: 170, borderRadius: 46, background: V.grad, display: "grid", placeItems: "center", color: "#fff", fontFamily: TITULO, fontWeight: 800, fontSize: 110, boxShadow: "0 0 90px rgba(34,201,138,.55)", transform: `scale(${logo}) rotate(${(1 - logo) * -20}deg)` }}>C</div>
          <div style={{ fontFamily: TITULO, fontWeight: 800, fontSize: 150, color: V.texto, letterSpacing: -5, opacity: nome, transform: `translateX(${(1 - nome) * -40}px)` }}>
            conversa<span style={{ color: V.brilho }}>.</span>
          </div>
        </div>
        <div style={{ fontFamily: CORPO, fontSize: 44, color: V.apagado, marginTop: 30, opacity: tag, transform: `translateY(${(1 - tag) * 20}px)` }}>
          Atendimento no WhatsApp. <span style={{ color: V.menta }}>Ninguém fica esperando.</span>
        </div>
        <div style={{ marginTop: 44, fontFamily: CORPO, fontWeight: 700, fontSize: 34, color: "#04120b", background: V.grad, borderRadius: 50, padding: "20px 46px", boxShadow: `0 0 ${40 + 20 * Math.sin(frame / 6)}px rgba(34,201,138,.6)`, transform: `scale(${pill})` }}>
          Chama no zap →
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};


/* ===== Ideia A: cards de vidro neon ===== */
const DORES = [
  { t: "Mensagem sem resposta", s: "há 2 horas", d: "cliente perguntou o preço e ninguém viu", ic: "⏱" },
  { t: "Cliente que desistiu", s: "foi pro concorrente", d: "marcou com quem respondeu primeiro", ic: "↘" },
  { t: "Fila sem dono", s: "ninguém sabe quem responde", d: "três atendentes, nenhuma resposta", ic: "?" },
];
const SOLUCOES = [
  { t: "Chatbot", s: "responde em 3s", ic: "◎" },
  { t: "Fila", s: "0 esperando", ic: "≡" },
  { t: "Agendamento", s: "marca sozinho", ic: "▦" },
  { t: "CRM", s: "histórico de cada cliente", ic: "◐" },
  { t: "Campanhas", s: "92% lidas", ic: "➚" },
];
const Grafico: React.FC<{ sobe: boolean; prog: number; w?: number; h?: number }> = ({ sobe, prog, w = 420, h = 150 }) => {
  const n = 22;
  const vis = Math.floor(n * cl(prog));
  return (
    <svg width={w} height={h}>
      <line x1={0} x2={w} y1={h * 0.62} y2={h * 0.62} stroke="rgba(255,255,255,.25)" strokeDasharray="6 6" />
      {new Array(vis).fill(0).map((_, i) => {
        const base = sobe ? h * 0.75 - (i / n) * h * 0.6 : h * 0.25 + (i / n) * h * 0.55;
        const r = (random(`g${i}${sobe}`) - 0.5) * 26;
        const alta = random(`a${i}${sobe}`) > (sobe ? 0.3 : 0.7);
        const cor = alta ? "#22c98a" : "#ff5a5f";
        return (
          <g key={i}>
            <line x1={i * (w / n) + 7} x2={i * (w / n) + 7} y1={base + r - 18} y2={base + r + 18} stroke={cor} strokeWidth={2} />
            <rect x={i * (w / n) + 2} y={base + r - 9} width={10} height={18} fill={cor} rx={2} />
          </g>
        );
      })}
    </svg>
  );
};
const CardNeon: React.FC<{ cor: string; titulo: string; sub: string; desc?: string; ic: string; sobe: boolean; prog: number; largura?: number }> = ({ cor, titulo, sub, desc, ic, sobe, prog, largura = 520 }) => (
  <div style={{ width: largura, ...vidro, border: `2px solid ${cor}`, boxShadow: `0 0 50px ${cor}55, inset 0 0 30px ${cor}22, 0 30px 80px rgba(0,0,0,.5)`, padding: 30, fontFamily: CORPO, color: V.texto }}>
    <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
      <div style={{ width: 64, height: 64, borderRadius: 32, border: `2px solid ${cor}`, display: "grid", placeItems: "center", fontSize: 30, color: cor, flexShrink: 0 }}>{ic}</div>
      <div>
        <div style={{ fontFamily: TITULO, fontWeight: 800, fontSize: 36, lineHeight: 1.05 }}>{titulo}</div>
        <div style={{ fontSize: 22, color: cor, fontWeight: 600, marginTop: 4 }}>{sub}</div>
      </div>
    </div>
    <div style={{ margin: "22px 0 10px" }}><Grafico sobe={sobe} prog={prog} w={largura - 60} /></div>
    {desc ? (
      <div style={{ display: "flex", gap: 10, alignItems: "center", background: "rgba(255,255,255,.05)", borderRadius: 12, padding: "12px 16px", fontSize: 20, color: V.apagado }}>
        <div style={{ width: 10, height: 10, borderRadius: 5, background: cor, flexShrink: 0 }} />
        {desc}
      </div>
    ) : null}
  </div>
);
const Abertura: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const orb = interpolate(frame, [0, 14, 24], [0.05, 1, 3.5], { extrapolateRight: "clamp" });
  const oOrb = interpolate(frame, [0, 6, 20, 30], [0, 1, 1, 0], { extrapolateRight: "clamp" });
  const t = useEntraLocal(frame, 24);
  return (
    <AbsoluteFill>
      <Fundo tom="vermelho" />
      <div style={{ position: "absolute", left: 960 - 200, top: 540 - 200, width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, #fff 35%, #8ef7cd 55%, #22c98a 68%, transparent 72%)", filter: "blur(6px)", transform: `scale(${orb})`, opacity: oOrb }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 80 }}>
        <div style={{ fontFamily: TITULO, fontWeight: 800, fontSize: 120, letterSpacing: -4, color: V.texto, textAlign: "center", lineHeight: 1, opacity: t, transform: `scale(${0.8 + t * 0.2})` }}>
          Teu zap tá te custando<br /><span style={{ color: V.vermelho, textShadow: "0 0 60px rgba(255,90,95,.6)" }}>cliente?</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Dor: React.FC<{ n: number }> = ({ n }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ perspective: 1800 }}>
      <Fundo tom="vermelho" />
      {DORES.slice(0, n + 1).map((d, i) => {
        const nova = i === n;
        const e = nova ? useEntraLocal(frame, 0) : 1;
        const x = 160 + i * 560;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: 150, opacity: nova ? e : 0.55, transform: `translateX(${(1 - e) * 500}px) translateY(${nova ? 0 : 20}px) rotateY(${(1 - e) * -40}deg) scale(${nova ? 1 : 0.92})`, filter: nova ? "none" : "saturate(.7)" }}>
            <CardNeon cor="#ff5a5f" titulo={d.t} sub={d.s} desc={d.d} ic={d.ic} sobe={false} prog={nova ? frame / 50 : 1} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
const Virada: React.FC<{ dur: number }> = () => {
  const frame = useCurrentFrame();
  const vira = cl((frame - 10) / 18);
  const t = useEntraLocal(frame, 30);
  return (
    <AbsoluteFill style={{ perspective: 1800 }}>
      <Fundo tom={vira > 0.5 ? "verde" : "vermelho"} />
      {DORES.map((d, i) => {
        const v = cl((frame - 8 - i * 4) / 14);
        const verde = v > 0.5;
        return (
          <div key={i} style={{ position: "absolute", left: 160 + i * 560, top: 150, transform: `rotateY(${v * 180}deg) scale(${1 - t * 0.15})`, opacity: 1 - t * 0.75 }}>
            <div style={{ transform: verde ? "rotateY(180deg)" : "none" }}>
              <CardNeon cor={verde ? "#22c98a" : "#ff5a5f"} titulo={verde ? ["Respondido", "Cliente voltou", "Fila com dono"][i] : d.t} sub={verde ? ["em 3 segundos", "e marcou horário", "cada um sabe a sua"][i] : d.s} ic={verde ? "✓" : d.ic} sobe={verde} prog={1} />
            </div>
          </div>
        );
      })}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 60 }}>
        <div style={{ fontFamily: TITULO, fontWeight: 800, fontSize: 130, letterSpacing: -4, color: V.texto, opacity: t, transform: `scale(${0.7 + t * 0.3})`, textShadow: "0 10px 60px rgba(0,0,0,.8)" }}>
          isso <span style={{ color: V.brilho, textShadow: "0 0 60px rgba(34,201,138,.7)" }}>muda.</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Solucoes: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const junta = cl((frame - (dur - 50)) / 20);
  return (
    <AbsoluteFill>
      <Fundo />
      {SOLUCOES.map((s, i) => {
        const e = useEntraLocal(frame, 4 + i * 20);
        const x0 = 70 + i * 362;
        const flut = Math.sin((frame + i * 9) / 16) * 8;
        return (
          <div key={i} style={{ position: "absolute", left: x0 + (960 - 170 - x0) * junta * 0.15, top: 200 + flut, opacity: e, transform: `translateY(${(1 - e) * 160}px) scale(${0.8 + e * 0.2})` }}>
            <CardNeon cor="#22c98a" titulo={s.t} sub={s.s} ic={s.ic} sobe prog={(frame - 4 - i * 20) / 40} largura={340} />
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center", fontFamily: TITULO, fontWeight: 800, fontSize: 70, color: V.texto, opacity: junta, transform: `translateY(${(1 - junta) * 30}px)` }}>
        Tudo num lugar <span style={{ color: V.brilho }}>só.</span>
      </div>
    </AbsoluteFill>
  );
};


/* ===== Tela real do sistema: moldura de vidro, zoom no foco, destaque e etiqueta ===== */
const TelaReal: React.FC<{ cena: Cena }> = ({ cena }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = cena.dur;
  const IW = 1470, IH = 716, FW = 1560, s = FW / IW, FH = IH * s;
  const [fx, fy, fw, fh] = cena.foco ?? [0, 0, IW, IH];
  const entra = spring({ frame, fps, config: { damping: 18, mass: 0.9 } });
  const k = interpolate(frame, [dur * 0.28, dur * 0.85], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => x * x * (3 - 2 * x) });
  const Z = Math.min(1.75, Math.max(1.15, Math.min(FW / (fw * s) * 0.62, FH / (fh * s) * 0.62)));
  const z = 1 + (Z - 1) * k;
  const cx = (fx + fw / 2) * s, cy = (fy + fh / 2) * s;
  const tx = (FW / 2 - cx) * k * 0.9, ty = (FH / 2 - cy) * k * 0.9;
  const luz = interpolate(frame, [dur * 0.35, dur * 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rot = useEntraLocal(frame, Math.round(dur * 0.45));
  const sai = interpolate(frame, [dur - 6, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <Fundo />
      <div style={{ position: "absolute", left: 960 - FW / 2, top: 540 - FH / 2 - 10, width: FW, height: FH + 44, opacity: sai,
        transform: `translateY(${(1 - entra) * 160}px) rotateX(${(1 - entra) * 18}deg) rotateY(${(1 - entra) * -14}deg) scale(${0.82 + entra * 0.18})`,
        borderRadius: 22, overflow: "hidden", background: "#0d1f17", border: "1px solid rgba(142,247,205,.25)",
        boxShadow: "0 50px 140px rgba(0,0,0,.6), 0 0 120px rgba(34,201,138,.18)" }}>
        <div style={{ height: 44, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", background: "#0f2419", borderBottom: "1px solid rgba(142,247,205,.12)" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
          <div style={{ marginLeft: 18, height: 26, flex: 1, maxWidth: 520, borderRadius: 13, background: "rgba(255,255,255,.06)", display: "flex", alignItems: "center", gap: 8, padding: "0 14px", fontFamily: CORPO, fontSize: 15, color: V.apagado }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: V.brilho }} /> Conversa Hub
          </div>
        </div>
        <div style={{ position: "relative", width: FW, height: FH, overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, transformOrigin: `${cx}px ${cy}px`, transform: `translate(${tx}px, ${ty}px) scale(${z})` }}>
            <Img src={staticFile(`telas/${cena.arquivo}`)} style={{ width: FW, height: FH, display: "block" }} />
            <div style={{ position: "absolute", left: fx * s - 8, top: fy * s - 8, width: fw * s + 16, height: fh * s + 16, borderRadius: 18,
              boxShadow: `0 0 0 4000px rgba(4,14,9,${0.55 * luz}), 0 0 0 ${3 / z}px rgba(34,201,138,${luz}), 0 0 ${40 * luz}px rgba(34,201,138,${0.6 * luz})` }} />
          </div>
        </div>
      </div>
      {cena.rotulo ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", justifyContent: "center", opacity: sai }}>
          <div style={{ ...vidro, borderRadius: 40, padding: "16px 34px", display: "flex", alignItems: "center", gap: 14, fontFamily: TITULO, fontWeight: 800, fontSize: 40, color: V.texto,
            border: `1px solid ${V.brilho}`, boxShadow: "0 0 50px rgba(34,201,138,.35), 0 20px 50px rgba(0,0,0,.5)", background: "rgba(8,21,15,.82)",
            transform: `translateY(${(1 - rot) * -40}px) scale(${0.7 + rot * 0.3})`, opacity: rot }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: V.brilho, boxShadow: `0 0 14px ${V.brilho}` }} />
            {cena.rotulo}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const CENAS: Record<string, React.FC<{ dur: number }>> = {
  zap: Zap,
  lista: Lista,
  paineis: Paineis,
  robo: Robo,
  podio: Podio,
  marca: Marca,
  abertura: Abertura,
  dor1: () => <Dor n={0} />,
  dor2: () => <Dor n={1} />,
  dor3: () => <Dor n={2} />,
  virada: Virada,
  solucoes: Solucoes,
};

export const CenaMotion: React.FC<{ cena: Cena }> = ({ cena }) => {
  const frame = useCurrentFrame();
  if (cena.tipo === "tela") return <AbsoluteFill><TelaReal cena={cena} /></AbsoluteFill>;
  const C = CENAS[cena.tipo ?? ""];
  const entra = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: entra }}>{C ? <C dur={cena.dur} /> : null}</AbsoluteFill>;
};
