// Linha do tempo. A narração final é montada por scripts/editar_audio.py a partir de src/dados/pecas.json:
// trechos da gravação principal (n), as falas do circuito físico (h) e silêncios (s), em sequência.
// O roteiro é escrito em segundos de cada gravação e convertido aqui para o tempo do vídeo final.
import cfg from "./dados/pecas.json";

export const FPS = 30;
export const LARGURA = 1920;
export const ALTURA = 1080;

type Peca = { f: string; a?: number; b?: number; dur?: number };
type Posta = { f: string; a: number; b: number; ini: number; fim: number };
export const PECAS: Posta[] = (() => {
  let t = cfg.lead;
  return (cfg.pecas as Peca[]).map((p) => {
    const dur = p.f === "s" ? p.dur! : p.b! - p.a!;
    const r = { f: p.f, a: p.a ?? 0, b: p.b ?? 0, ini: t, fim: t + dur };
    t += dur;
    return r;
  });
})();
// o fim da gravação do hardware é o fim do arquivo (47,93 s)
export const DURACAO_AUDIO_EDITADO = PECAS[PECAS.length - 1].fim + cfg.outro;
export const DURACAO = Math.ceil(DURACAO_AUDIO_EDITADO * FPS);

const converte = (fonte: string, s: number): number => {
  let anterior: Posta | null = null;
  for (const p of PECAS) {
    if (p.f !== fonte) continue;
    if (s >= p.a && s < p.b) return p.ini + (s - p.a);
    if (anterior === null || p.a <= s) anterior = p;
  }
  // instante cortado ou no fim de um trecho: cola no fim do trecho anterior
  if (anterior && s >= anterior.b) return anterior.fim;
  return anterior ? anterior.ini : 0;
};
/** Segundo da gravação principal -> segundo do vídeo final. */
export const s2o = (src: number) => converte("n", src);
/** Segundo da gravação do hardware -> segundo do vídeo final. */
export const h2o = (s: number) => converte("h", s);
/** Segundo da gravação principal -> frame do vídeo final. */
export const fr = (src: number) => Math.round(s2o(src) * FPS);
/** Segundo do vídeo final -> frame. */
export const fo = (out: number) => Math.round(out * FPS);
/** Início/fim (segundos do vídeo final) da peça i de pecas.json. */
export const inicioPeca = (i: number) => PECAS[i].ini;
export const fimPeca = (i: number) => PECAS[i].fim;
