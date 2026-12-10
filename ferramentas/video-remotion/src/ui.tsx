import React from "react";
import { AbsoluteFill, Easing, Freeze, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Video } from "@remotion/media";
import { FPS } from "./tempo";
import { PAGINAS } from "./legendas";

export const COR = {
  fundo: "#0d1522",
  fundo2: "#131e30",
  tinta: "#152033",
  linha: "rgba(255,255,255,0.10)",
  texto: "#e8eef7",
  suave: "#9aabc4",
  verde: "#22b455",
  amarelo: "#f5b800",
  vermelho: "#e2402f",
  acento: "#8fb8ff",
};
export const FONTE = '"Segoe UI", "Segoe UI Variable", system-ui, sans-serif';
export const MONO = '"Cascadia Mono", Consolas, monospace';
export const LAMPADA_COR = [COR.vermelho, COR.amarelo, COR.verde];

/** Entrada/saída suave (opacidade) de um bloco dentro da sua Sequence. */
export const useFade = (dur: number, entra = 8, sai = 8) => {
  const f = useCurrentFrame();
  return interpolate(f, [0, entra, Math.max(entra + 1, dur - sai), dur], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

export const surge = (f: number, ini: number, dur = 12) =>
  interpolate(f, [ini, ini + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

/** Recorte de um vídeo gravado (1920x1080) posicionado numa caixa da tela. */
export const VideoRecorte: React.FC<{
  src: string;
  inicio: number; // segundo do vídeo-fonte no início da Sequence
  taxa?: number;
  recorte?: { x: number; y: number; w: number; h: number };
  caixa: { left: number; top: number; width: number };
  congelar?: boolean;
  raio?: number;
  sombra?: boolean;
  fonte?: { w: number; h: number }; // tamanho do vídeo-fonte
  filtro?: string;
}> = ({ src, inicio, taxa = 1, fonte = { w: 1920, h: 1080 }, recorte = { x: 0, y: 0, w: fonte.w, h: fonte.h }, caixa, congelar, raio = 14, sombra = true, filtro }) => {
  const esc = caixa.width / recorte.w;
  const video = (
    <Video
      src={staticFile(src)}
      trimBefore={Math.round(inicio * FPS)}
      playbackRate={taxa}
      muted
      style={{ width: fonte.w * esc, height: fonte.h * esc, filter: filtro }}
    />
  );
  return (
    <div
      style={{
        position: "absolute",
        left: caixa.left,
        top: caixa.top,
        width: caixa.width,
        height: recorte.h * esc,
        overflow: "hidden",
        borderRadius: raio,
        boxShadow: sombra ? "0 24px 60px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.08)" : undefined,
        background: "#000",
      }}
    >
      <div style={{ position: "absolute", left: -recorte.x * esc, top: -recorte.y * esc }}>
        {congelar ? <Freeze frame={0}>{video}</Freeze> : video}
      </div>
    </div>
  );
};

/** Etiqueta do capítulo, no canto superior esquerdo. */
export const Capitulo: React.FC<{ n: number; titulo: string }> = ({ n, titulo }) => (
  <div
    style={{
      position: "absolute",
      right: 56,
      top: 36,
      display: "flex",
      alignItems: "center",
      gap: 14,
      fontFamily: FONTE,
      color: COR.texto,
      fontSize: 24,
      fontWeight: 600,
      letterSpacing: 0.2,
    }}
  >
    <span
      style={{
        fontFamily: MONO,
        fontSize: 20,
        color: COR.fundo,
        background: COR.acento,
        borderRadius: 8,
        padding: "3px 10px",
      }}
    >
      {String(n).padStart(2, "0")}
    </span>
    {titulo}
  </div>
);

/** Selo de procedência do que está na tela (ex.: "vídeo real · Wokwi · 3×"). */
export const Selo: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; cor?: string }> = ({ children, style, cor }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: FONTE,
      fontSize: 19,
      fontWeight: 600,
      color: COR.texto,
      background: "rgba(13,21,34,0.86)",
      border: `1px solid ${cor ?? "rgba(255,255,255,0.18)"}`,
      borderRadius: 999,
      padding: "6px 16px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {cor ? <span style={{ width: 10, height: 10, borderRadius: 5, background: cor }} /> : null}
    {children}
  </div>
);

export const Fundo: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(1200px 700px at 70% 20%, #1a2a44 0%, ${COR.fundo} 60%)`,
    }}
  />
);

/** Semáforo vertical simples (para painéis de estado). */
export const Semaforo: React.FC<{ acesas: number[]; tam?: number; rotulo?: string }> = ({ acesas, tam = 34, rotulo }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
    <div
      style={{
        background: "#0a0f18",
        borderRadius: tam * 0.6,
        padding: tam * 0.25,
        display: "flex",
        flexDirection: "column",
        gap: tam * 0.22,
        boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.08)",
      }}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: tam,
            height: tam,
            borderRadius: tam,
            background: acesas[i] ? LAMPADA_COR[i] : "#26303f",
            boxShadow: acesas[i] ? `0 0 ${tam * 0.7}px ${LAMPADA_COR[i]}` : undefined,
          }}
        />
      ))}
    </div>
    {rotulo ? <div style={{ fontFamily: FONTE, color: COR.suave, fontSize: 18, fontWeight: 600 }}>{rotulo}</div> : null}
  </div>
);

/** Imagem estática com aproximação lenta (Ken Burns). */
export const ImagemLenta: React.FC<{
  src: string;
  dur: number;
  de: { x: number; y: number; s: number };
  para: { x: number; y: number; s: number };
  largura: number;
  altura: number;
  caixa: { left: number; top: number; width: number; height: number };
  fundo?: string;
}> = ({ src, dur, de, para, largura, altura, caixa, fundo = "#fff" }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const s = de.s + (para.s - de.s) * p;
  const cx = de.x + (para.x - de.x) * p; // centro da vista, em px da imagem
  const cy = de.y + (para.y - de.y) * p;
  return (
    <div style={{ position: "absolute", ...caixa, overflow: "hidden", borderRadius: 14, background: fundo, boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
      <Img
        src={staticFile(src)}
        style={{
          position: "absolute",
          width: largura * s,
          height: altura * s,
          left: caixa.width / 2 - cx * s,
          top: caixa.height / 2 - cy * s,
        }}
      />
    </div>
  );
};

/** Legenda da narração (sempre visível, na parte de baixo). */
export const Legenda: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const p = PAGINAS.find((x) => t >= x.ini && t < x.fim);
  if (!p) return null;
  const op = interpolate(t, [p.ini, p.ini + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 34,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1560,
          fontFamily: FONTE,
          fontSize: 40,
          lineHeight: 1.3,
          fontWeight: 600,
          color: "#ffffff",
          textAlign: "center",
          background: "rgba(8,13,22,0.84)",
          borderRadius: 12,
          padding: "10px 26px 12px",
          opacity: op,
          textWrap: "balance",
        }}
      >
        {p.texto}
      </div>
    </div>
  );
};

/** Sequence com tempos em frames do vídeo final e premontagem (para os vídeos carregarem antes). */
export const Trecho: React.FC<{ de: number; ate: number; children: React.ReactNode; nome?: string }> = ({ de, ate, children, nome }) => (
  <Sequence from={de} durationInFrames={Math.max(1, ate - de)} premountFor={45} name={nome}>
    {children}
  </Sequence>
);
