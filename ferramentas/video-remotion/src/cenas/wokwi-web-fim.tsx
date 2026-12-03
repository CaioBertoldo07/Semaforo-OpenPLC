import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE, MONO, Selo, Semaforo, surge, Trecho, VideoRecorte } from "../ui";
import { DURACAO, fo, FPS, s2o } from "../tempo";
import wokwi from "../dados/wokwiAmostras.json";
import { CLIP_WEB, CLIP_WOKWI, RECORTE_CIRCUITO, RECORTE_RELOGIO } from "./clips";

// Leituras feitas na página do Wokwi durante a gravação: [segundo do vídeo, LEDs "AvmAamAvd BvmBamBvd", relógio da simulação]
const AMOSTRAS = wokwi as [number, string, string][];

const Chamada: React.FC<{ o: number; left: number; top: number; children: React.ReactNode; cor?: string }> = ({ o, left, top, children, cor = COR.acento }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      opacity: o,
      transform: `scale(${interpolate(o, [0, 1], [0.92, 1])})`,
      fontFamily: FONTE,
      fontSize: 26,
      fontWeight: 600,
      color: COR.texto,
      background: "rgba(13,21,34,0.92)",
      border: `2px solid ${cor}`,
      borderRadius: 14,
      padding: "12px 20px",
      boxShadow: "0 12px 30px rgba(0,0,0,0.4)",
    }}
  >
    {children}
  </div>
);

// Cena 7 (áudio 193,5–218,1 s): o firmware do Ladder no ESP32 virtual (Wokwi).
export const Wokwi: React.FC = () => {
  const f = useCurrentFrame();
  const base = s2o(193.5);
  const L = (src: number) => fo(s2o(src) - base);
  const inicioPlay = fo(190.2 - base);
  const V0 = 0.3; // segundo do vídeo-fonte no início
  const zoom = fo(202.8 - base);
  const vZoom = V0 + (202.8 - 190.2);
  const TAXA = 3;
  const out = f / FPS + base;
  const vNoPlay = V0 + (out - 190.2); // segundo do vídeo-fonte (trecho 1×)
  const caixaPagina = { left: 240, top: 110, width: 1440 };
  const caixa = { left: 110, top: 130, width: 1180 };
  // trecho acelerado
  const vAcel = vZoom + ((f - zoom) / FPS) * TAXA;
  const vistas = AMOSTRAS.filter((a) => a[0] <= vAcel);
  const liberada = (l: string, k: number) => l[k + 1] === "1" || l[k + 2] === "1";
  const simultaneas = vistas.filter((a) => liberada(a[1], 0) && liberada(a[1], 3)).length;
  return (
    <AbsoluteFill>
      <Trecho de={0} ate={inicioPlay}>
        <VideoRecorte src={CLIP_WOKWI} inicio={V0} congelar caixa={caixaPagina} />
      </Trecho>
      <Trecho de={inicioPlay} ate={zoom + 6}>
        <VideoRecorte src={CLIP_WOKWI} inicio={V0} caixa={caixaPagina} />
      </Trecho>
      {f < zoom ? (
        <>
          <Selo style={{ left: 240, top: 52 }} cor={COR.verde}>
            vídeo real · wokwi.com · ESP32 virtual · 1×
          </Selo>
          <Chamada o={vNoPlay >= 4.5 && vNoPlay < 8.4 ? 1 : 0} left={300} top={760}>
            1 · o mesmo circuito (diagram.json) colado no editor
          </Chamada>
          <Chamada o={vNoPlay >= 8.45 && vNoPlay < 10.6 ? 1 : 0} left={900} top={760}>
            2 · firmware compilado pelo OpenPLC Editor (.bin)
          </Chamada>
          <Chamada o={vNoPlay >= 10.68 && vNoPlay < 11.66 ? 1 : 0} left={1000} top={760} cor={COR.vermelho}>
            E0 · partida: vermelho nas duas ruas
          </Chamada>
          <Chamada o={vNoPlay >= 11.66 ? 1 : 0} left={1000} top={760} cor={COR.verde}>
            E1 · Rua A verde
          </Chamada>
        </>
      ) : null}
      <Trecho de={zoom} ate={L(218.1)}>
        <AbsoluteFill style={{ opacity: interpolate(f, [zoom, zoom + 8], [0, 1], { extrapolateRight: "clamp" }) }}>
          <VideoRecorte src={CLIP_WOKWI} inicio={vZoom} taxa={TAXA} recorte={RECORTE_CIRCUITO} caixa={caixa} />
          <Selo style={{ left: caixa.left, top: 72 }} cor={COR.verde}>
            vídeo real · Wokwi · firmware do Ladder · acelerado {TAXA}×
          </Selo>
          <div style={{ position: "absolute", left: 1350, top: 130, width: 480, fontFamily: FONTE, color: COR.texto, display: "flex", flexDirection: "column", gap: 22 }}>
            <div>
              <div style={{ fontSize: 20, color: COR.suave, fontWeight: 600, marginBottom: 10 }}>relógio da simulação (recorte do vídeo)</div>
              <VideoRecorte
                src={CLIP_WOKWI}
                inicio={vZoom}
                taxa={TAXA}
                recorte={RECORTE_RELOGIO}
                caixa={{ left: 0, top: 0, width: 440 }}
                raio={10}
              />
              <div style={{ height: 440 * (RECORTE_RELOGIO.h / RECORTE_RELOGIO.w) }} />
            </div>
            <div
              style={{
                fontFamily: MONO,
                fontSize: 24,
                padding: "16px 22px",
                borderRadius: 14,
                background: "rgba(34,180,85,0.12)",
                border: `1px solid ${COR.verde}`,
                opacity: surge(f, L(214.18), 10),
              }}
            >
              LEDs lidos na página durante a gravação: {vistas.length}
              <br />
              as duas ruas liberadas juntas: <b style={{ color: COR.verde }}>{simultaneas}</b>
            </div>
          </div>
        </AbsoluteFill>
      </Trecho>
    </AbsoluteFill>
  );
};

// Cena 8 (áudio 218,1–228,3 s): painel web (visualização; não executa o Ladder).
export const PainelWeb: React.FC = () => {
  const f = useCurrentFrame();
  const V0 = 27.4;
  const TAXA = 1.31;
  const v = V0 + (f / FPS) * TAXA;
  return (
    <AbsoluteFill>
      <VideoRecorte src={CLIP_WEB} inicio={V0} taxa={TAXA} caixa={{ left: 240, top: 110, width: 1440 }} />
      <Selo style={{ left: 240, top: 52 }} cor={COR.acento}>
        vídeo real · painel web · {TAXA.toFixed(2).replace(".", ",")}× · simulação em JavaScript, não executa o Ladder
      </Selo>
      <Chamada o={v >= 28.3 && v < 34.3 ? 1 : 0} left={1060} top={600}>
        velocidade 5× da simulação
      </Chamada>
      <Chamada o={v >= 35.95 ? 1 : 0} left={1060} top={600} cor={COR.vermelho}>
        botão “Injetar estado inválido”
      </Chamada>
    </AbsoluteFill>
  );
};

// Cena 9 (áudio 228,3 s–fim): o que foi validado e o que falta.
export const Fechamento: React.FC = () => {
  const f = useCurrentFrame();
  const base = s2o(228.3);
  const L = (src: number) => fo(s2o(src) - base);
  const fimCartao = L(244.0);
  const item = (o: number, ok: boolean, titulo: string, det: string) => (
    <div
      key={titulo}
      style={{
        opacity: o,
        transform: `translateX(${interpolate(o, [0, 1], [24, 0])}px)`,
        display: "flex",
        gap: 20,
        alignItems: "flex-start",
        padding: "20px 24px",
        borderRadius: 14,
        background: "rgba(255,255,255,0.05)",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 26,
          fontWeight: 700,
          color: ok ? "#06210f" : COR.texto,
          background: ok ? COR.verde : "transparent",
          border: ok ? undefined : `2px dashed ${COR.suave}`,
        }}
      >
        {ok ? "✓" : ""}
      </div>
      <div>
        <div style={{ fontSize: 30, fontWeight: 700 }}>{titulo}</div>
        <div style={{ fontSize: 22, color: COR.suave, marginTop: 4 }}>{det}</div>
      </div>
    </div>
  );
  const coluna: React.CSSProperties = { flex: 1, display: "flex", flexDirection: "column", gap: 16 };
  const cab = (t: string, cor: string) => <div style={{ fontSize: 26, fontWeight: 700, color: cor, letterSpacing: 1, marginBottom: 6 }}>{t}</div>;
  return (
    <AbsoluteFill style={{ fontFamily: FONTE, color: COR.texto }}>
      <AbsoluteFill style={{ opacity: interpolate(f, [fimCartao - 6, fimCartao + 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
        <div style={{ position: "absolute", left: 140, top: 150, width: 1640, display: "flex", gap: 60 }}>
          <div style={coluna}>
            {cab("FALTA (HARDWARE)", COR.amarelo)}
            {item(surge(f, L(230.54)), false, "Montar o circuito", "protoboard, 6 LEDs e resistores de 220 Ω")}
            {item(surge(f, L(232.54)), false, "Gravar o ESP32 real", "o mesmo firmware compilado pelo OpenPLC Editor")}
            {item(surge(f, L(234.58)), false, "Cronometrar os tempos", "medir o ciclo de 23 s na placa")}
            <div style={{ opacity: surge(f, L(235.92)), fontSize: 24, color: COR.suave, marginTop: 10 }}>Nenhum resultado de hardware é apresentado.</div>
          </div>
          <div style={coluna}>
            {cab("VALIDADO EM SIMULAÇÃO", COR.verde)}
            {item(surge(f, L(240.3)), true, "Simulador do OpenPLC", "21.503 amostras, 0 violações de segurança")}
            {item(surge(f, L(242.6)), true, "ESP32 virtual (Wokwi)", "firmware do Ladder; 3.612 leituras dos LEDs, 0 violações")}
          </div>
        </div>
      </AbsoluteFill>
      <Trecho de={fimCartao} ate={DURACAO}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: surge(f - fimCartao, 0, 12) }}>
          <div style={{ fontSize: 96, fontWeight: 700 }}>Obrigado.</div>
          <div style={{ fontSize: 34, marginTop: 24, color: COR.suave }}>Caio Bertoldo Bezerra · UEA — Automação Industrial</div>
          <div style={{ display: "flex", gap: 40, marginTop: 50 }}>
            <Semaforo acesas={[0, 0, 1]} tam={30} />
            <Semaforo acesas={[1, 0, 0]} tam={30} />
          </div>
        </AbsoluteFill>
      </Trecho>
    </AbsoluteFill>
  );
};
