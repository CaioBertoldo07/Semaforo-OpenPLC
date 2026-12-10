import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE, MONO, Selo, Semaforo, surge, Trecho, VideoRecorte } from "../ui";
import { DURACAO, fimPeca, fo, h2o, inicioPeca } from "../tempo";

// Vídeo do circuito físico gravado com o celular (hardware fisico/video-hardware.mp4): 832 x 464, 60 quadros/s, 33,3 s.
const CLIP_HW = "clips/hardware.mp4";
const FONTE_HW = { w: 832, h: 464 };
const CAIXA = { left: 220, top: 100, width: 1480 };
// No close, o vídeo mostra a Rua A ficando amarela em 13,97 s. A fala "o amarelo" está em 25,3 s da gravação:
// o trecho da sequência começa no vídeo em 21,72 - 11,33 = 10,39 s, para as duas coisas coincidirem.
const DESLOC_SEQUENCIA = 11.33;

const Cartao: React.FC<{ o: number; top: number; titulo: string; valor: string; nota: string }> = ({ o, top, titulo, valor, nota }) => (
  <div
    style={{
      position: "absolute",
      left: 1260,
      top,
      width: 600,
      opacity: o,
      transform: `translateX(${interpolate(o, [0, 1], [24, 0])}px)`,
      fontFamily: FONTE,
      color: COR.texto,
      background: "rgba(13,21,34,0.92)",
      border: `1px solid ${COR.verde}`,
      borderRadius: 16,
      padding: "18px 24px",
      boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
    }}
  >
    <div style={{ fontSize: 22, color: COR.suave, fontWeight: 600 }}>{titulo}</div>
    <div style={{ fontFamily: MONO, fontSize: 40, fontWeight: 700, marginTop: 4 }}>{valor}</div>
    <div style={{ fontSize: 20, color: COR.suave, marginTop: 4 }}>{nota}</div>
  </div>
);

// Cena "O circuito físico": a fala 1 da gravação do hardware sobre o vídeo real.
export const Hardware: React.FC = () => {
  const f = useCurrentFrame();
  const base = h2o(0);
  const H = (t: number) => fo(h2o(t) - base); // segundo da gravação do hardware -> frame local
  const fimFala = fo(fimPeca(4) - base);
  const fimCena = fo(fimPeca(5) - base);
  const selo = (
    <Selo style={{ left: CAIXA.left, top: 44 }} cor={COR.verde}>
      vídeo real · circuito físico gravado com o celular · 1×
    </Selo>
  );
  return (
    <AbsoluteFill>
      {/* montagem: bancada e close nos LEDs */}
      <Trecho de={0} ate={H(10.8)}>
        <VideoRecorte src={CLIP_HW} fonte={FONTE_HW} inicio={0} caixa={CAIXA} />
        {selo}
      </Trecho>
      {/* firmware: o vídeo continua ao fundo, desfocado, com os dados da compilação */}
      <Trecho de={H(10.8)} ate={H(17.0)}>
        <VideoRecorte src={CLIP_HW} fonte={FONTE_HW} inicio={10.8} caixa={CAIXA} filtro="blur(10px) brightness(0.45)" />
        <div
          style={{
            position: "absolute",
            left: 460,
            top: 250,
            width: 1000,
            opacity: surge(f - H(10.8), 0, 10),
            fontFamily: FONTE,
            color: COR.texto,
            background: "rgba(13,21,34,0.94)",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 20,
            padding: "34px 40px",
          }}
        >
          <div style={{ fontSize: 24, color: COR.acento, fontWeight: 700, letterSpacing: 1 }}>FIRMWARE GRAVADO NA PLACA</div>
          <div style={{ fontSize: 40, fontWeight: 700, marginTop: 12, lineHeight: 1.2 }}>Compilado pelo OpenPLC Editor a partir do Ladder</div>
          <div style={{ marginTop: 26, display: "grid", gridTemplateColumns: "260px 1fr", rowGap: 12, fontSize: 26 }}>
            <span style={{ color: COR.suave }}>Placa</span>
            <span style={{ fontFamily: MONO }}>ESP32-DOIT DEVKIT V1</span>
            <span style={{ color: COR.suave }}>Saídas</span>
            <span style={{ fontFamily: MONO }}>%QX0.0–%QX0.5 → GPIO 18, 19, 21, 22, 23, 25</span>
            <span style={{ color: COR.suave }}>Tamanho</span>
            <span style={{ fontFamily: MONO }}>910.440 bytes (69% da flash)</span>
          </div>
        </div>
        {selo}
      </Trecho>
      {/* LED azul no lugar do verde: close na Rua A liberada */}
      <Trecho de={H(17.0)} ate={H(21.72)}>
        <VideoRecorte src={CLIP_HW} fonte={FONTE_HW} inicio={7.6} recorte={{ x: 150, y: 95, w: 440, h: 245 }} caixa={CAIXA} />
        <Selo style={{ left: CAIXA.left, top: 44 }} cor={COR.verde}>
          vídeo real · circuito físico · 1× · ampliado
        </Selo>
        <div
          style={{
            position: "absolute",
            left: 1180,
            top: 700,
            opacity: surge(f - H(17.0), 6, 10),
            display: "flex",
            alignItems: "center",
            gap: 20,
            fontFamily: FONTE,
            color: COR.texto,
            background: "rgba(13,21,34,0.92)",
            border: "2px solid #4f7dff",
            borderRadius: 16,
            padding: "16px 24px",
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: 17, background: "#4f7dff", boxShadow: "0 0 24px #4f7dff" }} />
          <div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>LED azul no lugar do verde</div>
            <div style={{ fontSize: 22, color: COR.suave }}>indica a rua liberada</div>
          </div>
        </div>
      </Trecho>
      {/* a sequência no circuito, com os tempos medidos no vídeo */}
      <Trecho de={H(21.72)} ate={fimFala}>
        <VideoRecorte src={CLIP_HW} fonte={FONTE_HW} inicio={21.72 - DESLOC_SEQUENCIA} caixa={CAIXA} />
        {selo}
        <Cartao
          o={surge(f, H(30.6), 10)}
          top={560}
          titulo="Rua B liberada (E4)"
          valor="7,00 s"
          nota="programado: 7 s"
        />
        <Cartao
          o={surge(f, H(33.1), 10)}
          top={740}
          titulo="Amarelo + vermelho nas duas"
          valor="3,00 s · 3,02 s"
          nota="programado: 3 s · medido no vídeo, a 60 quadros/s"
        />
      </Trecho>
      {/* fim do vídeo: de volta ao plano aberto */}
      <Trecho de={fimFala} ate={fimCena}>
        <VideoRecorte src={CLIP_HW} fonte={FONTE_HW} inicio={30.5} caixa={CAIXA} />
        {selo}
      </Trecho>
    </AbsoluteFill>
  );
};

// Fechamento (fala 2 da gravação do hardware): o semáforo testado em três etapas.
export const Fechamento: React.FC = () => {
  const f = useCurrentFrame();
  const base = inicioPeca(7);
  const H = (t: number) => fo(h2o(t) - base);
  const fimCartao = H(47.2);
  const item = (o: number, titulo: string, det: string) => (
    <div
      key={titulo}
      style={{
        opacity: o,
        transform: `translateX(${interpolate(o, [0, 1], [24, 0])}px)`,
        display: "flex",
        gap: 22,
        alignItems: "center",
        padding: "24px 28px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.05)",
      }}
    >
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 28,
          fontWeight: 700,
          color: "#06210f",
          background: COR.verde,
        }}
      >
        ✓
      </div>
      <div>
        <div style={{ fontSize: 34, fontWeight: 700 }}>{titulo}</div>
        <div style={{ fontSize: 24, color: COR.suave, marginTop: 4 }}>{det}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ fontFamily: FONTE, color: COR.texto }}>
      <AbsoluteFill style={{ opacity: interpolate(f, [fimCartao - 6, fimCartao + 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
        <div style={{ position: "absolute", left: 300, top: 150, width: 1320, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: COR.verde, letterSpacing: 1, marginBottom: 8, opacity: surge(f, 4) }}>TESTADO EM TRÊS ETAPAS</div>
          {item(surge(f, H(41.44)), "Simulador do OpenPLC", "21.503 amostras, 0 violações de segurança")}
          {item(surge(f, H(43.72)), "ESP32 virtual (Wokwi)", "firmware do Ladder; 3.612 leituras dos LEDs, 0 violações")}
          {item(surge(f, H(45.34)), "Circuito físico", "ESP32 real: Rua B liberada 7,00 s; transições de 3,00 s e 3,02 s, medidas no vídeo")}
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
