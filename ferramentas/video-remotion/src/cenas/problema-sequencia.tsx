import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE, MONO, Selo, Semaforo, surge, Trecho, VideoRecorte } from "../ui";
import { fo, fr, s2o } from "../tempo";
import { CLIP_WEB, RECORTE_CRUZAMENTO, RECORTE_PAINEL } from "./clips";

const SELO_WEB = "vídeo real · painel web (simulação em JavaScript, não executa o Ladder)";

// Cena 2 (áudio 13,2–31,6 s): o cruzamento e as regras.
export const Problema: React.FC = () => {
  const f = useCurrentFrame();
  const r = (src: number) => fr(src) - fr(13.2);
  const regras = [
    { t: 13.52, titulo: "Duas ruas, três luzes cada", texto: "Rua A e Rua B: vermelho, amarelo e verde.", forte: false },
    { t: 22.46, titulo: "Nunca as duas liberadas", texto: "Verde ou amarelo nunca ao mesmo tempo nas duas ruas.", forte: true },
    { t: 25.88, titulo: "1 s de vermelho nas duas", texto: "Antes de liberar uma rua, as duas ficam no vermelho.", forte: false },
  ];
  return (
    <AbsoluteFill>
      {/* o painel web: E3 (vermelho nas duas) cai em ~27,5 s do áudio, quando a frase é dita */}
      <VideoRecorte src={CLIP_WEB} inicio={0.97} recorte={RECORTE_CRUZAMENTO} caixa={{ left: 100, top: 150, width: 960 }} />
      <Selo style={{ left: 100, top: 92 }} cor={COR.acento}>
        {SELO_WEB}
      </Selo>
      <div style={{ position: "absolute", left: 1130, top: 170, width: 690, display: "flex", flexDirection: "column", gap: 26 }}>
        {regras.map((g) => {
          const o = surge(f, r(g.t), 12);
          return (
            <div
              key={g.titulo}
              style={{
                opacity: o,
                transform: `translateX(${interpolate(o, [0, 1], [30, 0])}px)`,
                fontFamily: FONTE,
                color: COR.texto,
                background: g.forte ? "rgba(226,64,47,0.14)" : "rgba(255,255,255,0.05)",
                border: `1px solid ${g.forte ? COR.vermelho : "rgba(255,255,255,0.10)"}`,
                borderRadius: 16,
                padding: "24px 28px",
              }}
            >
              <div style={{ fontSize: 34, fontWeight: 700 }}>{g.titulo}</div>
              <div style={{ fontSize: 26, color: COR.suave, marginTop: 8, lineHeight: 1.35 }}>{g.texto}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ESTADOS = [
  { e: "E1", d: 10, a: [0, 0, 1], b: [1, 0, 0], t: "Rua A verde" },
  { e: "E2", d: 2, a: [0, 1, 0], b: [1, 0, 0], t: "Rua A amarelo" },
  { e: "E3", d: 1, a: [1, 0, 0], b: [1, 0, 0], t: "vermelho nas duas" },
  { e: "E4", d: 7, a: [1, 0, 0], b: [0, 0, 1], t: "Rua B verde" },
  { e: "E5", d: 2, a: [1, 0, 0], b: [0, 1, 0], t: "Rua B amarelo" },
  { e: "E6", d: 1, a: [1, 0, 0], b: [1, 0, 0], t: "vermelho nas duas" },
];

/** Barra do ciclo de 23 s (proporcional), montada estado a estado. */
const BarraCiclo: React.FC<{ f: number; ini: number; largura: number }> = ({ f, ini, largura }) => {
  const esc = largura / 23;
  let acum = 0;
  return (
    <div style={{ position: "relative", width: largura, height: 260, fontFamily: FONTE }}>
      {ESTADOS.map((s, i) => {
        const x = acum * esc;
        acum += s.d;
        const o = surge(f, ini + i * 6, 10);
        const cor = (l: number[]) => (l[2] ? COR.verde : l[1] ? COR.amarelo : COR.vermelho);
        return (
          <div key={s.e} style={{ position: "absolute", left: x, top: 0, width: s.d * esc - 4, opacity: o }}>
            <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 700, color: COR.texto }}>{s.e}</div>
            <div style={{ height: 36, background: cor(s.a), borderRadius: 6, marginTop: 10 }} />
            <div style={{ height: 36, background: cor(s.b), borderRadius: 6, marginTop: 8 }} />
            <div style={{ fontSize: 22, color: COR.suave, marginTop: 12 }}>{s.d} s</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: -110, top: 46, fontSize: 24, color: COR.suave, fontWeight: 600 }}>Rua A</div>
      <div style={{ position: "absolute", left: -110, top: 90, fontSize: 24, color: COR.suave, fontWeight: 600 }}>Rua B</div>
    </div>
  );
};

// Cena 3 (áudio 31,6–63,6 s): ciclo de seis estados e a partida (E0).
export const Sequencia: React.FC = () => {
  const f = useCurrentFrame();
  const base = s2o(31.6);
  const o = (out: number) => fo(out - base); // segundos do vídeo final -> frame local
  const r = (src: number) => fr(src) - fr(31.6);
  // a) tabela/barra animada até a frase "A Rua A fica verde..."
  const fimBarra = r(35.92);
  // b) painel web a ~1,32x: E1 do vídeo (3,27 s) sincroniza com "A Rua A fica verde" e o novo E1 (26,27 s) com "E o ciclo recomeça"
  const taxa = (26.27 - 3.27) / (s2o(53.3) - s2o(35.92));
  const fimCiclo = 55.0;
  // c) partida: painel parado e, ao clicar em Iniciar, 1 s de E0
  const inicioPartida = 57.5;
  return (
    <AbsoluteFill>
      <Trecho de={0} ate={fimBarra + 10}>
        <AbsoluteFill style={{ opacity: interpolate(f, [fimBarra - 4, fimBarra + 8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ position: "absolute", left: 160, top: 170, fontFamily: FONTE, color: COR.texto }}>
            <div style={{ fontSize: 60, fontWeight: 700 }}>6 estados · ciclo de 23 s</div>
          </div>
          <div style={{ position: "absolute", left: 280, top: 330 }}>
            <BarraCiclo f={f} ini={6} largura={1440} />
          </div>
        </AbsoluteFill>
      </Trecho>
      <Trecho de={fimBarra} ate={o(fimCiclo) + 8}>
        <VideoRecorte src={CLIP_WEB} inicio={3.27} taxa={taxa} caixa={{ left: 240, top: 110, width: 1440 }} />
        <Selo style={{ left: 240, top: 54 }} cor={COR.acento}>
          {SELO_WEB} · {taxa.toFixed(2).replace(".", ",")}×
        </Selo>
      </Trecho>
      <Trecho de={o(fimCiclo)} ate={o(inicioPartida)}>
        <VideoRecorte src={CLIP_WEB} inicio={0.6} congelar recorte={RECORTE_PAINEL} caixa={{ left: 210, top: 150, width: 1500 }} />
      </Trecho>
      <Trecho de={o(inicioPartida)} ate={fo(s2o(63.6) - base)}>
        <VideoRecorte src={CLIP_WEB} inicio={0.6} recorte={RECORTE_PAINEL} caixa={{ left: 210, top: 150, width: 1500 }} />
      </Trecho>
      <Trecho de={o(fimCiclo)} ate={fo(s2o(63.6) - base)}>
        <Selo style={{ left: 210, top: 92 }} cor={COR.acento}>
          {SELO_WEB} · 1×
        </Selo>
        <div
          style={{
            position: "absolute",
            left: 1200,
            top: 830,
            opacity: surge(f - o(fimCiclo), fo(58.6 - fimCiclo), 10),
            display: "flex",
            alignItems: "center",
            gap: 22,
            fontFamily: FONTE,
            color: COR.texto,
            background: "rgba(13,21,34,0.92)",
            border: `1px solid ${COR.vermelho}`,
            borderRadius: 16,
            padding: "14px 24px",
          }}
        >
          <Semaforo acesas={[1, 0, 0]} tam={22} />
          <Semaforo acesas={[1, 0, 0]} tam={22} />
          <div>
            <div style={{ fontFamily: MONO, fontSize: 30, fontWeight: 700 }}>E0 · partida</div>
            <div style={{ fontSize: 22, color: COR.suave }}>1 s de vermelho nas duas ruas</div>
          </div>
        </div>
      </Trecho>
    </AbsoluteFill>
  );
};

