// Transcreve trechos da narração (para conferir pontos de corte). Uso: node scripts/transcrever-trecho.mts 159.5-160.85 161.0-163.6
import { readFile } from "node:fs/promises";
import { loadWhisperModel, toCaptions, transcribe } from "@remotion/whisper-webgpu";

const buf = await readFile(process.env.WAV ?? "scripts/saida/n16k.wav");
// WAV PCM 16 bits mono 16 kHz gerado pelo ffmpeg: procura o bloco "data"
let off = 12;
while (buf.toString("ascii", off, off + 4) !== "data") off += 8 + buf.readUInt32LE(off + 4);
const n = buf.readUInt32LE(off + 4) / 2;
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) pcm[i] = buf.readInt16LE(off + 8 + i * 2) / 32768;

const model = "large-v3-turbo" as const;
await using _h = await loadWhisperModel({ model });
for (const arg of process.argv.slice(2)) {
  // "a-b+c-d" junta trechos (para testar cortes)
  const partes = arg.split("+").map((p) => p.split("-").map(Number));
  const fatias = partes.map(([a, b]) => pcm.slice(Math.round(a * 16000), Math.round(b * 16000)));
  const trecho = new Float32Array(fatias.reduce((s, f) => s + f.length, 0));
  let pos = 0;
  for (const f of fatias) { trecho.set(f, pos); pos += f.length; }
  const out = await transcribe({ channelWaveform: trecho, model, language: "portuguese" });
  const { captions } = toCaptions({ whisperWebGpuOutput: out });
  console.log(arg, "=>", captions.map((c) => c.text).join(""));
}
