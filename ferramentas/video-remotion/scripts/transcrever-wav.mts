// Transcreve um WAV PCM 16 bits mono 16 kHz inteiro (palavra a palavra). Uso: node scripts/transcrever-wav.mts entrada.wav saida.json
import { readFile, writeFile } from "node:fs/promises";
import { loadWhisperModel, toCaptions, transcribe } from "@remotion/whisper-webgpu";

const [entrada, saida] = process.argv.slice(2);
const buf = await readFile(entrada);
let off = 12;
while (buf.toString("ascii", off, off + 4) !== "data") off += 8 + buf.readUInt32LE(off + 4);
const n = buf.readUInt32LE(off + 4) / 2;
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) pcm[i] = buf.readInt16LE(off + 8 + i * 2) / 32768;
const model = "large-v3-turbo" as const;
await using _h = await loadWhisperModel({ model });
const out = await transcribe({ channelWaveform: pcm, model, language: "portuguese" });
const { captions } = toCaptions({ whisperWebGpuOutput: out });
await writeFile(saida, JSON.stringify(captions, null, 2));
console.log(captions.map((c) => `${(c.startMs / 1000).toFixed(2)}${c.text}`).join(" "));
