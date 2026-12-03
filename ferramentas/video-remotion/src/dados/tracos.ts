// Traços medidos no simulador do OpenPLC Editor (06-testes/tracos), reduzidos aos pontos de mudança por
// scripts (ver README). Cada mudança: [t_ms, ESTADO, lâmpadas "AvmAamAvd BvmBamBvd", ESTADO_INVALIDO].
import a from "./tracoA.json";
import b from "./tracoB.json";

export type Mudanca = [number, number, string, number];
export type Traco = { fonte: string; fim_ms: number; eventos: { t_ms: number; acao: string }[]; mudancas: Mudanca[] };
export const tracoA = a as unknown as Traco;
export const tracoB = b as unknown as Traco;

export type Amostra = {
  ms: number;
  estado: number;
  lampadas: number[]; // [A_VERMELHO, A_AMARELO, A_VERDE, B_VERMELHO, B_AMARELO, B_VERDE]
  invalido: boolean;
  inicioEstadoMs: number; // quando ESTADO assumiu o valor atual
};

export const amostra = (tr: Traco, ms: number): Amostra => {
  const m = tr.mudancas;
  let i = 0;
  while (i + 1 < m.length && m[i + 1][0] <= ms) i++;
  let k = i;
  while (k > 0 && m[k - 1][1] === m[i][1]) k--;
  return {
    ms,
    estado: m[i][1],
    lampadas: m[i][2].split("").map(Number),
    invalido: m[i][3] === 1,
    inicioEstadoMs: m[k][0],
  };
};

export const NOME_ESTADO: Record<number, string> = {
  0: "E0 · partida: vermelho nas duas",
  1: "E1 · Rua A verde",
  2: "E2 · Rua A amarelo",
  3: "E3 · vermelho nas duas",
  4: "E4 · Rua B verde",
  5: "E5 · Rua B amarelo",
  6: "E6 · vermelho nas duas",
};
export const TEMPO_ESTADO_MS: Record<number, number> = { 0: 1000, 1: 10000, 2: 2000, 3: 1000, 4: 7000, 5: 2000, 6: 1000 };
