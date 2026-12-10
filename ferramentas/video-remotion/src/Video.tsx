import React from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Capitulo, Fundo, Legenda, Trecho } from "./ui";
import { DURACAO, fimPeca, fo, fr, inicioPeca } from "./tempo";
import { Abertura } from "./cenas/abertura";
import { Problema, Sequencia } from "./cenas/problema-sequencia";
import { LadderCena } from "./cenas/ladder-cena";
import { Circuito, Testes } from "./cenas/circuito-testes";
import { PainelWeb, Wokwi } from "./cenas/wokwi-web-fim";
import { Fechamento, Hardware } from "./cenas/hardware";

// Cenas, com início/fim em frames do vídeo final (fr: segundos da gravação principal; peças: ver dados/pecas.json)
const CENAS: { de: number; ate: number; titulo: string | null; C: React.FC }[] = [
  { de: 0, ate: fr(13.2), titulo: null, C: Abertura },
  { de: fr(13.2), ate: fr(31.6), titulo: "O problema", C: Problema },
  { de: fr(31.6), ate: fr(63.6), titulo: "A sequência", C: Sequencia },
  { de: fr(63.6), ate: fr(128.6), titulo: "O programa Ladder", C: LadderCena },
  { de: fr(128.6), ate: fr(157.6), titulo: "O circuito", C: Circuito },
  { de: fr(157.6), ate: fr(193.5), titulo: "Testes no simulador do OpenPLC", C: Testes },
  { de: fr(193.5), ate: fo(fimPeca(3)), titulo: "O Ladder no ESP32 virtual", C: Wokwi },
  { de: fo(inicioPeca(4)), ate: fo(fimPeca(5)), titulo: "O circuito físico", C: Hardware },
  { de: fo(inicioPeca(6)), ate: fo(fimPeca(6)), titulo: "Painel supervisório web", C: PainelWeb },
  { de: fo(inicioPeca(7)), ate: DURACAO, titulo: "Conclusão", C: Fechamento },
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
      const { de, ate } = c;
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
