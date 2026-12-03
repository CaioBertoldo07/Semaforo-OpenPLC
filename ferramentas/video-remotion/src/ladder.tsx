import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COR, FONTE, MONO, Semaforo } from "./ui";
import { FPS } from "./tempo";
import { Amostra, amostra, NOME_ESTADO, TEMPO_ESTADO_MS, Traco } from "./dados/tracos";

// Páginas do Ladder exportadas do OpenPLC Editor (01-programacao/ladder-capturas), 1654 x 2339 px.
// As coordenadas abaixo estão em "unidades de prévia" (página reduzida a 820 x 1160); K converte para px.
export const PAG_W = 1654;
export const PAG_H = 2339;
const K = PAG_H / 1160;

/** Linha (y) de cada rede nas páginas, em unidades de prévia. */
export const REDE_Y: Record<number, { pag: number; y: number }> = (() => {
  const r: Record<number, { pag: number; y: number }> = {};
  [171, 296, 421, 546, 671, 796, 921].forEach((y, i) => (r[1 + i] = { pag: 1, y }));
  [147, 289, 430, 572, 714, 855, 997].forEach((y, i) => (r[8 + i] = { pag: 2, y }));
  [141, 259, 377, 494, 612, 730, 848, 984].forEach((y, i) => (r[15 + i] = { pag: 3, y }));
  [141, 278, 374, 489, 585, 681, 776, 891, 988, 1084].forEach((y, i) => (r[23 + i] = { pag: 4, y }));
  r[33] = { pag: 5, y: 141 };
  return r;
})();

/** Reproduz um traço medido: ms do traço no frame atual da Sequence. */
export const useReplay = (tr: Traco, inicioMs: number, taxa: number): Amostra => {
  const f = useCurrentFrame();
  const ms = Math.min(tr.fim_ms, inicioMs + (f / FPS) * taxa * 1000);
  return amostra(tr, ms);
};

/** Quais redes estão "energizadas" (saída TRUE) numa amostra do traço. */
export const redesAtivas = (a: Amostra, pulsoMs = 400): Set<number> => {
  const s = new Set<number>();
  const e = a.estado;
  if (e >= 0 && e <= 6) {
    s.add(1 + e); // G1: ST_En
    s.add(8 + e); // G2: TON do estado (IN = ST_En)
    // G3: o MOVE dispara numa única varredura (20 ms), no fim do estado anterior; aqui fica destacado por pulsoMs
    if (e >= 1 && a.ms - a.inicioEstadoMs < pulsoMs && a.inicioEstadoMs > 100) {
      const anterior = e === 1 ? (a.ms > 2000 ? 21 : 15) : 15 + (e - 1);
      s.add(anterior);
    }
  }
  if (a.invalido) {
    s.add(22);
    s.add(23);
  }
  const [avm, aam, avd, bvm, bam, bvd] = a.lampadas;
  // G4: permissões (LIB_*) = saídas correspondentes; G5/G6: saídas
  if (avd) s.add(24).add(28);
  if (aam) s.add(25).add(29);
  if (bvd) s.add(26).add(31);
  if (bam) s.add(27).add(32);
  if (avm) s.add(30);
  if (bvm) s.add(33);
  return s;
};

/** Recorte de uma página do Ladder com as redes ativas destacadas e "corrente" correndo pelo trilho. */
export const PaginaLadder: React.FC<{
  pag: number;
  y0: number;
  y1: number;
  caixa: { left: number; top: number; width: number };
  ativas: Set<number>;
  foco?: number[];
}> = ({ pag, y0, y1, caixa, ativas, foco = [] }) => {
  const f = useCurrentFrame();
  const x0 = 40;
  const x1 = 790;
  const esc = caixa.width / ((x1 - x0) * K);
  const u = (v: number) => v * K * esc; // unidade de prévia -> px de tela
  const redes = Object.entries(REDE_Y)
    .map(([n, v]) => ({ n: Number(n), ...v }))
    .filter((r) => r.pag === pag && r.y > y0 && r.y < y1);
  return (
    <div
      style={{
        position: "absolute",
        left: caixa.left,
        top: caixa.top,
        width: caixa.width,
        height: u(y1 - y0),
        overflow: "hidden",
        borderRadius: 14,
        background: "#fff",
        boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
      }}
    >
      <Img
        src={staticFile(`img/ladder-pagina-${pag}.png`)}
        style={{ position: "absolute", width: PAG_W * esc, height: PAG_H * esc, left: -u(x0), top: -u(y0) }}
      />
      {redes.map((r) => {
        const on = ativas.has(r.n);
        const emFoco = foco.includes(r.n);
        const top = u(r.y - y0);
        return (
          <React.Fragment key={r.n}>
            {emFoco ? (
              <div
                style={{
                  position: "absolute",
                  left: u(52 - x0),
                  width: u(750 - 52),
                  top: top - u(55),
                  height: u(85),
                  border: `3px solid ${COR.acento}`,
                  borderRadius: 10,
                  background: "rgba(143,184,255,0.10)",
                }}
              />
            ) : null}
            {on ? (
              <>
                <div
                  style={{
                    position: "absolute",
                    left: u(52 - x0),
                    width: u(36),
                    top: top - u(14),
                    height: u(28),
                    borderRadius: 6,
                    background: COR.verde,
                    opacity: 0.85,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: u(95 - x0),
                    width: u(745 - 95),
                    top: top - 3,
                    height: 6,
                    borderRadius: 3,
                    background: `repeating-linear-gradient(90deg, ${COR.verde} 0 18px, rgba(34,180,85,0.25) 18px 30px)`,
                    backgroundPositionX: (f * 4) % 30,
                    boxShadow: "0 0 10px rgba(34,180,85,0.8)",
                  }}
                />
              </>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Painel de variáveis "ao vivo" ao lado do Ladder (valores do traço medido). */
export const PainelVariaveis: React.FC<{
  a: Amostra;
  left: number;
  top: number;
  width: number;
  mostrar: ("estado" | "bits" | "timer" | "saidas" | "invalido")[];
  rotuloTraco: string;
}> = ({ a, left, top, width, mostrar, rotuloTraco }) => {
  const linha: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center" };
  const pt = TEMPO_ESTADO_MS[a.estado];
  const et = pt ? Math.min(pt, a.ms - a.inicioEstadoMs) : 0;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        fontFamily: FONTE,
        color: COR.texto,
        background: "rgba(19,30,48,0.92)",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 16,
        padding: "22px 26px",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <div style={{ ...linha, color: COR.suave, fontSize: 17, fontWeight: 600 }}>
        <span>{rotuloTraco}</span>
        <span style={{ fontFamily: MONO }}>t = {(a.ms / 1000).toFixed(2).replace(".", ",")} s</span>
      </div>
      {mostrar.includes("estado") ? (
        <div style={{ ...linha }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 22, color: COR.suave }}>ESTADO : INT</div>
            <div style={{ fontSize: 22, marginTop: 4, color: a.invalido ? COR.vermelho : COR.texto }}>
              {NOME_ESTADO[a.estado] ?? "valor inválido"}
            </div>
          </div>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 1,
              color: a.invalido ? COR.vermelho : "#fff",
              minWidth: 120,
              textAlign: "right",
            }}
          >
            {a.estado}
          </div>
        </div>
      ) : null}
      {mostrar.includes("bits") ? (
        <div style={{ display: "flex", gap: 8 }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const on = a.estado === i;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontFamily: MONO,
                  fontSize: 18,
                  padding: "10px 0",
                  borderRadius: 8,
                  background: on ? COR.verde : "rgba(255,255,255,0.06)",
                  color: on ? "#06210f" : COR.suave,
                  fontWeight: 700,
                }}
              >
                ST_E{i}
                <div style={{ fontSize: 22 }}>{on ? 1 : 0}</div>
              </div>
            );
          })}
        </div>
      ) : null}
      {mostrar.includes("timer") && pt ? (
        <div>
          <div style={{ ...linha, fontFamily: MONO, fontSize: 20 }}>
            <span>
              T{a.estado}.ET / PT
            </span>
            <span>
              {(et / 1000).toFixed(1).replace(".", ",")} s / {pt / 1000} s
            </span>
          </div>
          <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,0.08)", marginTop: 10, overflow: "hidden" }}>
            <div style={{ width: `${(et / pt) * 100}%`, height: "100%", background: COR.acento }} />
          </div>
        </div>
      ) : null}
      {mostrar.includes("invalido") ? (
        <div
          style={{
            ...linha,
            fontFamily: MONO,
            fontSize: 22,
            padding: "10px 14px",
            borderRadius: 10,
            background: a.invalido ? "rgba(226,64,47,0.22)" : "rgba(255,255,255,0.06)",
            border: `1px solid ${a.invalido ? COR.vermelho : "transparent"}`,
          }}
        >
          <span>ESTADO_INVALIDO</span>
          <span style={{ fontWeight: 700 }}>{a.invalido ? 1 : 0}</span>
        </div>
      ) : null}
      {mostrar.includes("saidas") ? (
        <div style={{ display: "flex", justifyContent: "space-around", paddingTop: 4 }}>
          <Semaforo acesas={a.lampadas.slice(0, 3)} rotulo="Rua A" tam={30} />
          <Semaforo acesas={a.lampadas.slice(3, 6)} rotulo="Rua B" tam={30} />
        </div>
      ) : null}
    </div>
  );
};

/** Faixa com a interpolação de um valor (para contadores). */
export const conta = (f: number, ini: number, dur: number, alvo: number) =>
  Math.round(interpolate(f, [ini, ini + dur], [0, alvo], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
