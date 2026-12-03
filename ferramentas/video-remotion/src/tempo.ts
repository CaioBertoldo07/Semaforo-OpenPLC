// Linha do tempo: a narração foi gravada de uma vez e editada em scripts/editar_audio.py
// (0,5 s de silêncio no início e 3 trechos cortados). Todo o roteiro é escrito em segundos do áudio ORIGINAL
// (src) e convertido aqui para o tempo do vídeo final.
export const FPS = 30;
export const LARGURA = 1920;
export const ALTURA = 1080;
export const LEAD = 0.5;
export const CORTES: [number, number][] = [
  [82.24, 83.58],
  [116.95, 119.25],
  [159.965, 161.0],
];
export const DURACAO_AUDIO_EDITADO = 243.638; // s (saída de scripts/editar_audio.py)
export const DURACAO = Math.ceil(DURACAO_AUDIO_EDITADO * FPS);

/** Segundo do áudio original -> segundo do vídeo final. */
export const s2o = (src: number): number => {
  let off = LEAD;
  for (const [a, b] of CORTES) {
    if (src >= b) off -= b - a;
    else if (src > a) return a + off;
    else break;
  }
  return src + off;
};
/** Segundo do áudio original -> frame do vídeo final. */
export const fr = (src: number) => Math.round(s2o(src) * FPS);
/** Segundo do vídeo final -> frame. */
export const fo = (out: number) => Math.round(out * FPS);
