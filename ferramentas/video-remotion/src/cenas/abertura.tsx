import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE, Selo, surge, VideoRecorte } from "../ui";
import { fr } from "../tempo";
import { CLIP_WOKWI, RECORTE_CIRCUITO } from "./clips";

// Cena 1 (áudio 0–13,2 s): título sobre o vídeo real do Wokwi rodando o firmware do Ladder.
export const Abertura: React.FC = () => {
  const f = useCurrentFrame();
  const r = (src: number) => fr(src) - fr(0);
  const titulo = surge(f, 6, 18);
  const sub = surge(f, r(4.98), 14);
  return (
    <AbsoluteFill>
      <VideoRecorte src={CLIP_WOKWI} inicio={24} recorte={RECORTE_CIRCUITO} caixa={{ left: 880, top: 170, width: 960 }} />
      <Selo style={{ left: 880, top: 110 }} cor={COR.verde}>
        vídeo real · ESP32 virtual (Wokwi) executando o firmware do Ladder
      </Selo>
      <div style={{ position: "absolute", left: 110, top: 250, width: 720, fontFamily: FONTE, color: COR.texto }}>
        <div style={{ fontSize: 26, fontWeight: 600, color: COR.acento, opacity: titulo, letterSpacing: 1 }}>
          UEA · AUTOMAÇÃO INDUSTRIAL
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 700,
            lineHeight: 1.02,
            marginTop: 18,
            opacity: titulo,
            transform: `translateY(${interpolate(titulo, [0, 1], [24, 0])}px)`,
          }}
        >
          Semáforo de cruzamento
        </div>
        <div style={{ fontSize: 34, marginTop: 26, color: COR.suave, opacity: sub, lineHeight: 1.35 }}>
          Duas ruas · Ladder no OpenPLC · ESP32
        </div>
        <div style={{ marginTop: 70, opacity: surge(f, r(1.3), 14), fontSize: 30, fontWeight: 600 }}>Caio Bertoldo Bezerra</div>
      </div>
    </AbsoluteFill>
  );
};
