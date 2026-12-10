"""Monta a trilha final da narração a partir de src/dados/pecas.json (a mesma tabela que o vídeo usa em src/tempo.ts):
silêncio inicial, trechos da gravação principal (cortes conferidos por transcrição), as falas do circuito físico,
silêncio no fim. Rampas de 10 ms em cada emenda.
Entradas: public/narracao.wav (48 kHz mono) e public/narracao-hardware.ogg. Saída: public/narracao-editada.wav"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

BASE = Path(__file__).resolve().parents[1]
PUB = BASE / "public"
CFG = json.loads((BASE / "src" / "dados" / "pecas.json").read_text(encoding="utf-8"))


def ler_wav(p: Path) -> tuple[int, np.ndarray]:
    with wave.open(str(p), "rb") as w:
        assert w.getnchannels() == 1 and w.getsampwidth() == 2
        return w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32)


# a fala do hardware veio do WhatsApp (.ogg): converte para WAV 48 kHz mono com o ffmpeg do Remotion
hw_wav = PUB / "narracao-hardware.wav"
if not hw_wav.exists():
    subprocess.run(["npx", "remotion", "ffmpeg", "-v", "error", "-y", "-i", str(PUB / "narracao-hardware.ogg"), "-ac", "1", "-ar", "48000", str(hw_wav)],
                   check=True, cwd=BASE, shell=True)
sr, fontes = None, {}
for chave, arq in [("n", "narracao.wav"), ("h", "narracao-hardware.wav")]:
    s, x = ler_wav(PUB / arq)
    assert sr in (None, s), "taxas de amostragem diferentes"
    sr, fontes[chave] = s, x
fontes["h"] = fontes["h"] * 10 ** (CFG["ganho_h_db"] / 20)

rampa = int(0.010 * sr)
partes = [np.zeros(int(CFG["lead"] * sr), np.float32)]
for p in CFG["pecas"]:
    if p["f"] == "s":
        partes.append(np.zeros(int(round(p["dur"] * sr)), np.float32))
        continue
    x = fontes[p["f"]]
    s = x[int(round(p["a"] * sr)): min(len(x), int(round(p["b"] * sr)))].copy()
    s[:rampa] *= np.linspace(0, 1, rampa)
    s[-rampa:] *= np.linspace(1, 0, rampa)
    partes.append(s)
partes.append(np.zeros(int(CFG["outro"] * sr), np.float32))
y = np.clip(np.concatenate(partes), -32768, 32767).astype("<i2")
with wave.open(str(PUB / "narracao-editada.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
print("duração (s)", round(len(y) / sr, 3))
