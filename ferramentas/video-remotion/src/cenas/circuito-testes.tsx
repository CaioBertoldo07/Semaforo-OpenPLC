import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COR, FONTE, ImagemLenta, LAMPADA_COR, MONO, Selo, surge, Trecho, VideoRecorte } from "../ui";
import { fo, fr, s2o } from "../tempo";
import { amostra, tracoA } from "../dados/tracos";
import { conta } from "../ladder";
import { CLIP_WOKWI, LEDS_WOKWI, RECORTE_CIRCUITO } from "./clips";

// Esquema elétrico (02-diagramas/esquema-eletrico.png, 3046 x 3936). Linhas dos GPIOs em unidades de prévia (x 0,2947).
const ESQ_W = 3046;
const ESQ_H = 3936;
const KE = ESQ_H / 1160;
const LINHAS_GPIO = [239, 354, 469, 584, 699, 815];
const FALA_GPIO = [142.26, 142.68, 143.5, 145.1, 146.02, 146.72]; // instante (áudio original) em que cada número é dito
const TABELA = [
  ["A_VERMELHO", "%QX0.0", "GPIO18"],
  ["A_AMARELO", "%QX0.1", "GPIO19"],
  ["A_VERDE", "%QX0.2", "GPIO21"],
  ["B_VERMELHO", "%QX0.3", "GPIO22"],
  ["B_AMARELO", "%QX0.4", "GPIO23"],
  ["B_VERDE", "%QX0.5", "GPIO25"],
];

const Esquema: React.FC = () => {
  const f = useCurrentFrame();
  const r = (src: number) => fr(src) - fr(138.0);
  const y0 = 150;
  const y1 = 870;
  const caixa = { left: 110, top: 110, height: 790 };
  const esc = caixa.height / ((y1 - y0) * KE);
  const largura = 900 * KE * esc;
  const u = (v: number) => v * KE * esc;
  const ativo = FALA_GPIO.reduce((acc, t, i) => (f >= r(t) ? i : acc), -1);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", ...caixa, width: largura, overflow: "hidden", borderRadius: 14, background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
        <Img src={staticFile("img/esquema-eletrico.png")} style={{ position: "absolute", left: 0, top: -u(y0), width: ESQ_W * esc, height: ESQ_H * esc }} />
        {LINHAS_GPIO.map((y, i) =>
          i === ativo ? (
            <React.Fragment key={y}>
              <div style={{ position: "absolute", left: u(160), width: u(660), top: u(y - y0) - u(48), height: u(78), borderRadius: 10, border: `3px solid ${COR.acento}`, background: "rgba(143,184,255,0.12)" }} />
              {/* corrente: pontos andando do GPIO para o GND */}
              {[0, 1, 2, 3, 4, 5].map((k) => {
                const x = 228 + (((f * 6 + k * 95) % 570) as number);
                return <div key={k} style={{ position: "absolute", left: u(x) - 6, top: u(y - y0) - 6, width: 12, height: 12, borderRadius: 6, background: LAMPADA_COR[i % 3], boxShadow: `0 0 10px ${LAMPADA_COR[i % 3]}` }} />;
              })}
            </React.Fragment>
          ) : null,
        )}
      </div>
      <div style={{ position: "absolute", left: 110 + largura + 70, top: 150, width: 1920 - (110 + largura + 70) - 90, fontFamily: FONTE, color: COR.texto }}>
        <div style={{ fontSize: 26, color: COR.suave, fontWeight: 600, marginBottom: 18 }}>Saída do CLP → pino do ESP32</div>
        {TABELA.map(([nome, q, g], i) => (
          <div
            key={q}
            style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr 1fr",
              alignItems: "center",
              padding: "14px 18px",
              borderRadius: 10,
              marginBottom: 8,
              fontFamily: MONO,
              fontSize: 26,
              background: i === ativo ? "rgba(143,184,255,0.18)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${i === ativo ? COR.acento : "transparent"}`,
              opacity: i <= ativo || ativo < 0 ? 1 : 0.55,
            }}
          >
            <span style={{ color: LAMPADA_COR[i % 3] }}>{nome}</span>
            <span>{q}</span>
            <span style={{ fontWeight: 700, color: i <= ativo ? "#fff" : COR.suave }}>{g}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Corrente: React.FC = () => {
  const f = useCurrentFrame();
  const r = (src: number) => fr(src) - fr(147.9);
  const linha = (o: number): React.CSSProperties => ({ opacity: o, transform: `translateY(${interpolate(o, [0, 1], [16, 0])}px)` });
  return (
    <AbsoluteFill>
      <ImagemLenta
        src="img/montagem-protoboard.png"
        dur={fo(9.7)}
        largura={2500}
        altura={2495}
        de={{ x: 1250, y: 1250, s: 0.31 }}
        para={{ x: 1250, y: 1150, s: 0.36 }}
        caixa={{ left: 110, top: 110, width: 780, height: 780 }}
      />
      <Selo style={{ left: 110, top: 52 }}>montagem planejada na protoboard (desenho)</Selo>
      <div style={{ position: "absolute", left: 980, top: 170, width: 840, fontFamily: FONTE, color: COR.texto }}>
        <div style={{ ...linha(surge(f, r(148.42))), fontSize: 30, color: COR.suave, fontWeight: 600 }}>Cada LED: resistor de 220 Ω</div>
        <div style={{ ...linha(surge(f, r(150.2))), fontFamily: MONO, fontSize: 44, marginTop: 30 }}>I = (3,3 V − V<sub>LED</sub>) / 220 Ω</div>
        <div style={{ ...linha(surge(f, r(152.42))), marginTop: 40, display: "flex", flexDirection: "column", gap: 14, fontFamily: MONO, fontSize: 32 }}>
          <div>
            V<sub>LED</sub> = 2,2 V → <b>5,0 mA</b>
          </div>
          <div>
            V<sub>LED</sub> = 1,8 V → <b>6,8 mA</b>
          </div>
        </div>
        <div style={{ ...linha(surge(f, r(154.76))), marginTop: 44, fontSize: 30, padding: "18px 24px", borderRadius: 14, background: "rgba(34,180,85,0.14)", border: `1px solid ${COR.verde}` }}>
          De 5 a 7 mA por LED, bem dentro do limite do pino.
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Cena 5 (áudio 128,6–157,6 s): LEDs no Wokwi (vídeo real), esquema e corrente.
export const Circuito: React.FC = () => {
  const f = useCurrentFrame();
  const base = s2o(128.6);
  const L = (src: number) => fo(s2o(src) - base);
  const caixa = { left: 370, top: 120, width: 1180 };
  const esc = caixa.width / RECORTE_CIRCUITO.w;
  return (
    <AbsoluteFill>
      <Trecho de={0} ate={L(138.0)} nome="LEDs no Wokwi">
        <VideoRecorte src={CLIP_WOKWI} inicio={58.5} recorte={RECORTE_CIRCUITO} caixa={caixa} />
        <Selo style={{ left: caixa.left, top: 62 }} cor={COR.verde}>
          vídeo real · Wokwi executando o firmware do Ladder
        </Selo>
        {LEDS_WOKWI.map((l, i) => (
          <div
            key={l.q}
            style={{
              position: "absolute",
              left: caixa.left + (l.x - RECORTE_CIRCUITO.x) * esc - 58,
              top: caixa.top + (l.y - RECORTE_CIRCUITO.y) * esc - 118,
              width: 116,
              textAlign: "center",
              opacity: surge(f, L(132.16) + i * 4, 8),
              fontFamily: MONO,
              fontSize: 20,
              fontWeight: 700,
              color: "#fff",
              background: "rgba(13,21,34,0.9)",
              borderRadius: 8,
              padding: "4px 0",
              border: `1px solid ${LAMPADA_COR[i % 3]}`,
            }}
          >
            {l.q}
          </div>
        ))}
      </Trecho>
      <Trecho de={L(138.0)} ate={L(147.9)} nome="esquema">
        <Esquema />
      </Trecho>
      <Trecho de={L(147.9)} ate={L(157.6)} nome="corrente">
        <Corrente />
      </Trecho>
    </AbsoluteFill>
  );
};

/** Diagrama de tempo desenhado a partir do traço A (as 6 saídas), revelado até "ate_ms". */
const DiagramaTraco: React.FC<{ ateMs: number; left: number; top: number; width: number }> = ({ ateMs, left, top, width }) => {
  const nomes = ["A_VERMELHO", "A_AMARELO", "A_VERDE", "B_VERMELHO", "B_AMARELO", "B_VERDE"];
  const total = tracoA.fim_ms;
  const xMs = (ms: number) => (ms / total) * width;
  const alt = 52;
  const m = tracoA.mudancas;
  return (
    <div style={{ position: "absolute", left, top, width: width + 200, fontFamily: MONO }}>
      {nomes.map((n, i) => {
        const segs: { x0: number; x1: number; on: boolean }[] = [];
        for (let k = 0; k < m.length; k++) {
          const t0 = m[k][0];
          const t1 = k + 1 < m.length ? m[k + 1][0] : total;
          if (t0 >= ateMs) break;
          segs.push({ x0: xMs(t0), x1: xMs(Math.min(t1, ateMs)), on: m[k][2][i] === "1" });
        }
        return (
          <div key={n} style={{ position: "relative", height: alt, marginBottom: 10 }}>
            <div style={{ position: "absolute", left: -190, top: 14, fontSize: 20, color: COR.suave, width: 180, textAlign: "right" }}>{n}</div>
            <div style={{ position: "absolute", left: 0, top: alt - 2, width, height: 1, background: "rgba(255,255,255,0.08)" }} />
            {segs.map((s, k) =>
              s.on ? <div key={k} style={{ position: "absolute", left: s.x0, width: Math.max(1, s.x1 - s.x0), top: 6, height: alt - 8, background: LAMPADA_COR[i % 3], opacity: 0.9, borderRadius: 3 }} /> : null,
            )}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: xMs(ateMs), top: -10, width: 2, height: 6 * (alt + 10) + 10, background: "#fff" }} />
      <div style={{ position: "relative", height: 30, fontSize: 18, color: COR.suave }}>
        {[0, 20, 40, 60, 80].map((s) => (
          <span key={s} style={{ position: "absolute", left: xMs(s * 1000) }}>
            {s} s
          </span>
        ))}
      </div>
    </div>
  );
};

// Cena 6 (áudio 157,6–193,5 s): testes no simulador do OpenPLC.
export const Testes: React.FC = () => {
  const f = useCurrentFrame();
  const base = s2o(157.6);
  const L = (src: number) => fo(s2o(src) - base);
  const ateMs = interpolate(f, [fo(0.6), L(171.5)], [0, tracoA.fim_ms], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const a = amostra(tracoA, ateMs);
  const ciclos = Math.max(0, Math.min(4, Math.floor((ateMs - 1020) / 23120)));
  const cartao = (o: number, destaque = false): React.CSSProperties => ({
    opacity: o,
    transform: `translateY(${interpolate(o, [0, 1], [20, 0])}px)`,
    flex: 1,
    padding: "22px 26px",
    borderRadius: 16,
    background: destaque ? "rgba(34,180,85,0.14)" : "rgba(255,255,255,0.05)",
    border: `1px solid ${destaque ? COR.verde : "rgba(255,255,255,0.10)"}`,
  });
  const duracoes = [
    ["E1", "10,000", "10,020"],
    ["E2", "2,000", "2,020"],
    ["E3", "1,000", "1,020"],
    ["E4", "7,000", "7,020"],
    ["E5", "2,000", "2,020"],
    ["E6", "1,000", "1,020"],
  ];
  const tDur = L(181.48);
  return (
    <AbsoluteFill style={{ fontFamily: FONTE, color: COR.texto }}>
      <Selo style={{ left: 300, top: 52 }} cor={COR.verde}>
        traço A medido no simulador do OpenPLC Editor (depurador) · partida + 4 ciclos · reproduzido a {(tracoA.fim_ms / 1000 / ((L(171.5) - fo(0.6)) / 30)).toFixed(0)}×
      </Selo>
      <DiagramaTraco ateMs={ateMs} left={300} top={130} width={1300} />
      <div style={{ position: "absolute", left: 1640, top: 130, width: 240, fontFamily: MONO }}>
        <div style={{ fontSize: 20, color: COR.suave }}>t</div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{(ateMs / 1000).toFixed(1).replace(".", ",")} s</div>
        <div style={{ fontSize: 20, color: COR.suave, marginTop: 18 }}>ESTADO</div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{a.estado}</div>
        <div style={{ fontSize: 20, color: COR.suave, marginTop: 18 }}>ciclos</div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{ciclos}</div>
      </div>
      {f < tDur + 8 ? (
        <div style={{ position: "absolute", left: 110, top: 600, width: 1700, display: "flex", gap: 22, opacity: interpolate(f, [tDur - 4, tDur + 8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={cartao(surge(f, L(167.84)))}>
            <div style={{ fontSize: 56, fontWeight: 700 }}>4</div>
            <div style={{ fontSize: 24, color: COR.suave }}>ciclos completos</div>
          </div>
          <div style={cartao(surge(f, L(169.66)))}>
            <div style={{ fontSize: 56, fontWeight: 700 }}>5 / 5</div>
            <div style={{ fontSize: 24, color: COR.suave }}>estados inválidos → volta a E0</div>
          </div>
          <div style={cartao(surge(f, L(171.92)))}>
            <div style={{ fontSize: 56, fontWeight: 700 }}>STOP / RUN</div>
            <div style={{ fontSize: 24, color: COR.suave }}>parar e religar o CLP</div>
          </div>
          <div style={cartao(surge(f, L(175.38)), true)}>
            <div style={{ fontSize: 56, fontWeight: 700 }}>
              {conta(f, L(175.6), 30, 21503).toLocaleString("pt-BR")} <span style={{ fontSize: 30, color: COR.suave }}>amostras</span>
            </div>
            <div style={{ fontSize: 26, marginTop: 4 }}>
              <b style={{ color: COR.verde }}>0</b> violações de segurança
            </div>
          </div>
        </div>
      ) : null}
      <Trecho de={tDur} ate={L(193.5)}>
        <div style={{ position: "absolute", left: 300, top: 600, width: 1320, display: "flex", gap: 14 }}>
          {duracoes.map(([e, p, m], i) => (
            <div key={e} style={{ ...cartao(surge(f - tDur, i * 3)), padding: "16px 18px", textAlign: "center" }}>
              <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 700 }}>{e}</div>
              <div style={{ fontFamily: MONO, fontSize: 20, color: COR.suave, marginTop: 6 }}>{p} s</div>
              <div style={{ fontFamily: MONO, fontSize: 26, marginTop: 4 }}>{m} s</div>
            </div>
          ))}
          <div style={{ ...cartao(surge(f - tDur, L(188.48) - tDur), true), padding: "16px 18px", textAlign: "center", flex: 1.4 }}>
            <div style={{ fontFamily: MONO, fontSize: 26, fontWeight: 700 }}>ciclo</div>
            <div style={{ fontFamily: MONO, fontSize: 20, color: COR.suave, marginTop: 6 }}>23,000 s</div>
            <div style={{ fontFamily: MONO, fontSize: 30, marginTop: 2, fontWeight: 700 }}>23,120 s</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 300, top: 790, fontSize: 26, color: COR.suave, opacity: surge(f - tDur, 10) }}>
          programado → <span style={{ color: COR.texto }}>medido</span> · +20 ms em cada estado = 1 varredura do CLP
        </div>
      </Trecho>
    </AbsoluteFill>
  );
};
