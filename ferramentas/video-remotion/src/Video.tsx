import React from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Capitulo, Fundo, Legenda, Trecho } from "./ui";
import { DURACAO, fr } from "./tempo";
import { Abertura } from "./cenas/abertura";
import { Problema, Sequencia } from "./cenas/problema-sequencia";
import { LadderCena } from "./cenas/ladder-cena";
import { Circuito, Testes } from "./cenas/circuito-testes";
import { Fechamento, PainelWeb, Wokwi } from "./cenas/wokwi-web-fim";

// Cenas (início/fim em segundos do áudio ORIGINAL; ver tempo.ts)
const CENAS: { de: number; ate: number | null; titulo: string | null; C: React.FC }[] = [
  { de: 0, ate: 13.2, titulo: null, C: Abertura },
  { de: 13.2, ate: 31.6, titulo: "O problema", C: Problema },
  { de: 31.6, ate: 63.6, titulo: "A sequência", C: Sequencia },
  { de: 63.6, ate: 128.6, titulo: "O programa Ladder", C: LadderCena },
  { de: 128.6, ate: 157.6, titulo: "O circuito", C: Circuito },
  { de: 157.6, ate: 193.5, titulo: "Testes no simulador do OpenPLC", C: Testes },
  { de: 193.5, ate: 218.1, titulo: "O Ladder no ESP32 virtual", C: Wokwi },
  { de: 218.1, ate: 228.3, titulo: "Painel supervisório web", C: PainelWeb },
  { de: 228.3, ate: null, titulo: "O que foi validado e o que falta", C: Fechamento },
];

/** Transição curta entre cenas (escurece e clareia). */
const Cortina: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 8, dur - 8, dur], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#0d1522", opacity: o, pointerEvents: "none" }} />;
};

export const Apresentacao: React.FC = () => (
  <AbsoluteFill>
    <Fundo />
    {CENAS.map((c, i) => {
      const de = i === 0 ? 0 : fr(c.de);
      const ate = c.ate === null ? DURACAO : fr(c.ate);
      return (
        <Trecho key={i} de={de} ate={ate} nome={c.titulo ?? "Abertura"}>
          <c.C />
          {c.titulo ? <Capitulo n={i} titulo={c.titulo} /> : null}
          <Cortina dur={ate - de} />
        </Trecho>
      );
    })}
    <Audio src={staticFile("narracao-editada.wav")} />
    <Legenda />
  </AbsoluteFill>
);
