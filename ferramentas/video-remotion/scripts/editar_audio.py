"""Monta a trilha final da narração: 0,5 s de silêncio, os 4 trechos aproveitados (cortes conferidos por transcrição)
com rampas de 10 ms nas emendas, e 3,5 s de silêncio no fim. Entrada: public/narracao.wav. Saída: public/narracao-editada.wav"""
import wave
from pathlib import Path
import numpy as np

BASE = Path(__file__).resolve().parents[1] / "public"
LEAD, OUTRO = 0.5, 3.5
TRECHOS = [(0.0, 82.24), (83.58, 116.95), (119.25, 159.965), (161.0, None)]

with wave.open(str(BASE / "narracao.wav"), "rb") as w:
    sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
    assert ch == 1 and sw == 2, (ch, sw)
    x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32)
rampa = int(0.010 * sr)
partes = [np.zeros(int(LEAD * sr), np.float32)]
for a, b in TRECHOS:
    s = x[int(round(a * sr)): (len(x) if b is None else int(round(b * sr)))].copy()
    s[:rampa] *= np.linspace(0, 1, rampa)
    s[-rampa:] *= np.linspace(1, 0, rampa)
    partes.append(s)
partes.append(np.zeros(int(OUTRO * sr), np.float32))
y = np.clip(np.concatenate(partes), -32768, 32767).astype("<i2")
with wave.open(str(BASE / "narracao-editada.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
print("sr", sr, "duração (s)", round(len(y) / sr, 3), "fim da fala (s)", round((len(y) / sr) - OUTRO, 3))
