// Gravações reais de tela (scripts/gravar_simulador_web.py e scripts/gravar_wokwi.py), 1920 x 1080.
export const CLIP_WEB = "clips/simulador-web.webm";
export const CLIP_WOKWI = "clips/wokwi-ladder.webm";

// Recortes em px do vídeo-fonte
export const RECORTE_CIRCUITO = { x: 900, y: 405, w: 720, h: 465 }; // Wokwi: ESP32 + 6 LEDs
export const RECORTE_RELOGIO = { x: 1745, y: 76, w: 170, h: 34 }; // Wokwi: relógio e velocidade da simulação
export const RECORTE_CRUZAMENTO = { x: 286, y: 104, w: 778, h: 586 }; // painel web: cruzamento
export const RECORTE_PAINEL = { x: 286, y: 104, w: 1350, h: 586 }; // painel web: cruzamento + estado ativo

// LEDs no vídeo do Wokwi (px do vídeo-fonte): ordem A_VERMELHO, A_AMARELO, A_VERDE, B_VERMELHO, B_AMARELO, B_VERDE
export const LEDS_WOKWI = [
  { x: 1387, y: 495, q: "%QX0.0", g: "GPIO18" },
  { x: 1462, y: 495, q: "%QX0.1", g: "GPIO19" },
  { x: 1537, y: 495, q: "%QX0.2", g: "GPIO21" },
  { x: 1387, y: 720, q: "%QX0.3", g: "GPIO22" },
  { x: 1462, y: 720, q: "%QX0.4", g: "GPIO23" },
  { x: 1537, y: 720, q: "%QX0.5", g: "GPIO25" },
];
