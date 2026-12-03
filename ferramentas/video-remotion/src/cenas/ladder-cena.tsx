import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COR, FONTE, ImagemLenta, MONO, Selo, surge, Trecho } from "../ui";
import { fo, s2o } from "../tempo";
import { tracoA, tracoB } from "../dados/tracos";
import { PainelVariaveis, PaginaLadder, PAG_H, PAG_W, REDE_Y, redesAtivas, useReplay } from "../ladder";

const GRUPOS = [
  { g: "G1", de: 1, ate: 7, t: "Decodificação do ESTADO (EQ)" },
  { g: "G2", de: 8, ate: 14, t: "Temporizadores TON" },
  { g: "G3", de: 15, ate: 21, t: "Transições (MOVE)" },
  { g: "G4", de: 22, ate: 27, t: "Intertravamento e estado inválido" },
  { g: "G5", de: 28, ate: 30, t: "Saídas da Rua A" },
  { g: "G6", de: 31, ate: 33, t: "Saídas da Rua B" },
];

const SELO_TRACO = "dados medidos no simulador do OpenPLC (depurador), reproduzidos";

/** Rolagem pelas 5 páginas do Ladder, com o contador de redes e os grupos. */
const Rolagem: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const W = 700;
  const H = (W * PAG_H) / PAG_W;
  const VIS = 820;
  const total = H * 4 + H * 0.2; // até a rede 33 (topo da página 5)
  const p = interpolate(f, [8, dur - 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  const off = p * (total - VIS);
  // rede no centro da janela
  const yc = off + VIS / 2;
  const pag = Math.min(5, Math.floor(yc / H) + 1);
  const yThumb = ((yc - (pag - 1) * H) / H) * 1160;
  let rede = 1;
  for (const [n, v] of Object.entries(REDE_Y)) if (v.pag < pag || (v.pag === pag && v.y - 80 <= yThumb)) rede = Math.max(rede, Number(n));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 220, top: 110, width: W, height: VIS, overflow: "hidden", borderRadius: 14, background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Img key={n} src={staticFile(`img/ladder-pagina-${n}.png`)} style={{ position: "absolute", left: 0, top: (n - 1) * H - off, width: W, height: H }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 1010, top: 120, width: 760, fontFamily: FONTE, color: COR.texto }}>
        <div style={{ fontFamily: MONO, fontSize: 30, color: COR.suave }}>
          rede <span style={{ color: "#fff", fontSize: 54, fontWeight: 700 }}>{String(rede).padStart(2, "0")}</span> / 33
        </div>
        <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 14 }}>
          {GRUPOS.map((g) => {
            const on = rede >= g.de && rede <= g.ate;
            const visto = rede >= g.de;
            return (
              <div
                key={g.g}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  padding: "14px 20px",
                  borderRadius: 12,
                  background: on ? "rgba(143,184,255,0.16)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${on ? COR.acento : "transparent"}`,
                  opacity: visto ? 1 : 0.4,
                }}
              >
                <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: COR.acento, width: 44 }}>{g.g}</span>
                <span style={{ fontSize: 27, flex: 1 }}>{g.t}</span>
                <span style={{ fontFamily: MONO, fontSize: 22, color: COR.suave }}>
                  {g.de}–{g.ate}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Página 1 (G1) com o traço A: ESTADO e os bits ST_E. */
const G1Vivo: React.FC = () => {
  const a = useReplay(tracoA, 0, 3);
  return (
    <AbsoluteFill>
      <PaginaLadder pag={1} y0={88} y1={985} caixa={{ left: 140, top: 110, width: 700 }} ativas={redesAtivas(a)} />
      <PainelVariaveis a={a} left={920} top={170} width={880} mostrar={["estado", "bits", "saidas"]} rotuloTraco="traço A · 3×" />
      <Selo style={{ left: 920, top: 110 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
    </AbsoluteFill>
  );
};

/** Página 2 (G2): TON do estado ativo, com ET/PT. */
const G2Vivo: React.FC = () => {
  const a = useReplay(tracoA, 8600, 2);
  return (
    <AbsoluteFill>
      <PaginaLadder pag={2} y0={52} y1={1035} caixa={{ left: 160, top: 110, width: 660 }} ativas={redesAtivas(a)} />
      <PainelVariaveis a={a} left={920} top={170} width={880} mostrar={["estado", "timer", "saidas"]} rotuloTraco="traço A · 2×" />
      <Selo style={{ left: 920, top: 110 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
    </AbsoluteFill>
  );
};

/** Página 3 (G3): a rede MOVE do estado que terminou acende por uma varredura (destacada por 0,7 s do traço). */
const G3Vivo: React.FC = () => {
  const a = useReplay(tracoA, 9300, 2);
  return (
    <AbsoluteFill>
      <PaginaLadder pag={3} y0={52} y1={890} caixa={{ left: 160, top: 110, width: 700 }} ativas={redesAtivas(a, 700)} />
      <PainelVariaveis a={a} left={940} top={170} width={860} mostrar={["estado", "timer"]} rotuloTraco="traço A · 2×" />
      <Selo style={{ left: 940, top: 110 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
      <div style={{ position: "absolute", left: 940, top: 520, width: 860, fontFamily: FONTE, fontSize: 24, color: COR.suave, lineHeight: 1.4 }}>
        O MOVE fica ativo durante uma única varredura (20 ms); aqui o destaque dura mais para ficar visível.
      </div>
    </AbsoluteFill>
  );
};

/** Página 4 (G4): permissões de intertravamento. */
const G4Vivo: React.FC<{ focoDe: number }> = ({ focoDe }) => {
  const f = useCurrentFrame();
  const a = useReplay(tracoA, 8000, 3);
  return (
    <AbsoluteFill>
      <PaginaLadder
        pag={4}
        y0={185}
        y1={605}
        caixa={{ left: 110, top: 150, width: 1000 }}
        ativas={redesAtivas(a)}
        foco={f >= focoDe ? [24] : []}
      />
      <PainelVariaveis a={a} left={1180} top={150} width={640} mostrar={["estado", "saidas"]} rotuloTraco="traço A · 3×" />
      <Selo style={{ left: 110, top: 92 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
      <div style={{ position: "absolute", left: 110, top: 740, width: 1000, opacity: surge(f, focoDe, 10), fontFamily: MONO, fontSize: 28, color: COR.texto }}>
        LIB_A_VERDE := ST_E1 AND NOT ST_E4 AND NOT ST_E5
      </div>
    </AbsoluteFill>
  );
};

/** Estado inválido (traço B): ESTADO forçado a 9 pelo depurador -> ESTADO_INVALIDO -> MOVE 0 -> E0 -> E1. */
const InvalidoVivo: React.FC = () => {
  const a = useReplay(tracoB, 16300, 0.55);
  const ativas = redesAtivas(a);
  const ev = tracoB.eventos.find((e) => a.ms >= e.t_ms && a.ms < e.t_ms + 600);
  return (
    <AbsoluteFill>
      <PaginaLadder pag={3} y0={895} y1={1010} caixa={{ left: 110, top: 150, width: 1000 }} ativas={ativas} />
      <PaginaLadder pag={4} y0={55} y1={180} caixa={{ left: 110, top: 360, width: 1000 }} ativas={ativas} />
      <PainelVariaveis a={a} left={1180} top={150} width={640} mostrar={["estado", "invalido", "saidas"]} rotuloTraco="traço B · 0,55×" />
      <Selo style={{ left: 110, top: 92 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
      {ev ? (
        <Selo style={{ left: 110, top: 600 }} cor={COR.vermelho}>
          depurador: {ev.acao}
        </Selo>
      ) : null}
    </AbsoluteFill>
  );
};

/** Páginas 4 e 5 (G5/G6): saídas; o vermelho é o estado seguro por padrão. */
const SaidasVivo: React.FC<{ focoDe: number }> = ({ focoDe }) => {
  const f = useCurrentFrame();
  const a = useReplay(tracoA, 8000, 3);
  const ativas = redesAtivas(a);
  return (
    <AbsoluteFill>
      <PaginaLadder pag={4} y0={605} y1={1110} caixa={{ left: 160, top: 150, width: 900 }} ativas={ativas} foco={f >= focoDe ? [30] : []} />
      <PaginaLadder pag={5} y0={55} y1={160} caixa={{ left: 160, top: 150 + 900 * (505 / 750) + 14, width: 900 }} ativas={ativas} foco={f >= focoDe ? [33] : []} />
      <PainelVariaveis a={a} left={1180} top={150} width={640} mostrar={["estado", "saidas"]} rotuloTraco="traço A · 3×" />
      <Selo style={{ left: 110, top: 92 }} cor={COR.verde}>
        {SELO_TRACO}
      </Selo>
      <div style={{ position: "absolute", left: 1180, top: 600, width: 640, opacity: surge(f, focoDe, 10), fontFamily: MONO, fontSize: 25, color: COR.texto, lineHeight: 1.5 }}>
        A_VERMELHO := NOT LIB_A_VERDE
        <br />
        &nbsp;&nbsp;&nbsp;&nbsp;AND NOT LIB_A_AMARELO
      </div>
    </AbsoluteFill>
  );
};

// Cena 4 (áudio 63,6–128,6 s)
export const LadderCena: React.FC = () => {
  const base = s2o(63.6);
  const L = (src: number) => fo(s2o(src) - base); // frame local de um instante do áudio original
  const t = {
    editor: 0,
    rolagem: fo(67.6 - base),
    g1: L(72.16),
    g2: L(93.06),
    g3: L(96.86),
    g4: L(102.12),
    inv: L(112.6),
    saidas: L(119.3),
    fim: L(128.6),
  };
  return (
    <AbsoluteFill>
      <Trecho de={t.editor} ate={t.rolagem} nome="editor">
        <ImagemLenta
          src="img/openplc-editor.png"
          dur={t.rolagem}
          largura={1916}
          altura={1140}
          de={{ x: 958, y: 570, s: 0.82 }}
          para={{ x: 1000, y: 420, s: 1.05 }}
          caixa={{ left: 170, top: 110, width: 1580, height: 800 }}
        />
        <Selo style={{ left: 170, top: 52 }}>captura do OpenPLC Editor 4.4.0 com o projeto aberto</Selo>
      </Trecho>
      <Trecho de={t.rolagem} ate={t.g1} nome="rolagem">
        <Rolagem dur={t.g1 - t.rolagem} />
      </Trecho>
      <Trecho de={t.g1} ate={t.g2} nome="G1">
        <G1Vivo />
      </Trecho>
      <Trecho de={t.g2} ate={t.g3} nome="G2">
        <G2Vivo />
      </Trecho>
      <Trecho de={t.g3} ate={t.g4} nome="G3">
        <G3Vivo />
      </Trecho>
      <Trecho de={t.g4} ate={t.inv} nome="G4">
        <G4Vivo focoDe={L(106.56) - t.g4} />
      </Trecho>
      <Trecho de={t.inv} ate={t.saidas} nome="inválido">
        <InvalidoVivo />
      </Trecho>
      <Trecho de={t.saidas} ate={t.fim} nome="saídas">
        <SaidasVivo focoDe={L(120.42) - t.saidas} />
      </Trecho>
    </AbsoluteFill>
  );
};

