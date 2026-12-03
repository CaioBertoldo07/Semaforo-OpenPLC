// Transcreve public/narracao.ogg com Whisper (local, @remotion/whisper-webgpu) e detecta as pausas longas.
// Saídas: scripts/saida/transcricao-${model}.json (captions palavra a palavra) e scripts/saida/pausas.json.
import { registerMediabunnyServer } from "@mediabunny/server";
import {
  WHISPER_WEBGPU_SAMPLE_RATE,
  canUseWhisperWebGpu,
  downloadWhisperModel,
  loadWhisperModel,
  toCaptions,
  transcribe,
} from "@remotion/whisper-webgpu";
import { ALL_FORMATS, Conversion, FilePathSource, Input, NullTarget, Output, WavOutputFormat } from "mediabunny";
import { mkdir, writeFile } from "node:fs/promises";

registerMediabunnyServer();

const support = await canUseWhisperWebGpu();
if (!support.supported) throw new Error(support.detailedReason);

const chunks: { startFrame: number; waveform: Float32Array }[] = [];
const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource("public/narracao.ogg") });
const audioTrack = await input.getPrimaryAudioTrack();
if (audioTrack === null) throw new Error("Sem trilha de áudio.");
console.log("duração (s):", await input.computeDuration());

const conversion = await Conversion.init({
  input,
  output: new Output({ format: new WavOutputFormat(), target: new NullTarget() }),
  video: { discard: true },
  audio: (track) => {
    if (track.id !== audioTrack.id) return { discard: true };
    return {
      codec: "pcm-f32",
      forceTranscode: true,
      numberOfChannels: 1,
      sampleFormat: "f32",
      sampleRate: WHISPER_WEBGPU_SAMPLE_RATE,
      process: (sample) => {
        const waveform = new Float32Array(sample.allocationSize({ format: "f32", planeIndex: 0 }) / 4);
        sample.copyTo(waveform, { format: "f32", planeIndex: 0 });
        chunks.push({ startFrame: Math.round(sample.timestamp * WHISPER_WEBGPU_SAMPLE_RATE), waveform });
        return sample;
      },
    };
  },
});
if (!conversion.isValid) throw new Error("Não foi possível decodificar o áudio.");
await conversion.execute();

const len = chunks.reduce((m, c) => Math.max(m, c.startFrame + c.waveform.length), 0);
const wave = new Float32Array(len);
for (const c of chunks) wave.set(c.waveform.subarray(0, Math.min(c.waveform.length, len - c.startFrame)), Math.max(0, c.startFrame));

// Pausas: janelas de 50 ms com RMS abaixo de um limiar relativo, agrupadas em trechos >= 0,7 s
const win = WHISPER_WEBGPU_SAMPLE_RATE / 20;
const rms: number[] = [];
for (let i = 0; i + win <= wave.length; i += win) {
  let s = 0;
  for (let j = i; j < i + win; j++) s += wave[j] * wave[j];
  rms.push(Math.sqrt(s / win));
}
const sorted = [...rms].sort((a, b) => a - b);
const fala = sorted[Math.floor(sorted.length * 0.9)];
const limiar = fala * 0.08;
const pausas: { inicioS: number; fimS: number; duracaoS: number }[] = [];
let ini = -1;
rms.forEach((v, k) => {
  if (v < limiar) {
    if (ini < 0) ini = k;
  } else if (ini >= 0) {
    if ((k - ini) * 0.05 >= 0.7) pausas.push({ inicioS: ini * 0.05, fimS: k * 0.05, duracaoS: +((k - ini) * 0.05).toFixed(2) });
    ini = -1;
  }
});
await mkdir("scripts/saida", { recursive: true });
await writeFile("scripts/saida/pausas.json", JSON.stringify({ duracaoS: wave.length / WHISPER_WEBGPU_SAMPLE_RATE, limiar, pausas }, null, 2));
console.log("pausas >= 0,7 s:", pausas.length);

const model = (process.env.MODELO ?? "small") as "small";
await downloadWhisperModel({ model });
await using _handle = await loadWhisperModel({ model });
const transcription = await transcribe({ channelWaveform: wave, model, language: "portuguese" });
const { captions } = toCaptions({ whisperWebGpuOutput: transcription });
await writeFile(`scripts/saida/transcricao-${model}.json`, JSON.stringify(captions, null, 2));
console.log("palavras:", captions.length);
