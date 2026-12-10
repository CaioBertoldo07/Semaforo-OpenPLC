"""Mede os tempos do circuito físico a partir do vídeo gravado com o celular (hardware fisico/video-hardware.mp4).

Em cada quadro (60 quadros/s), conta os pixels azuis brilhantes (o LED de liberação de cada rua aparece azul no
vídeo) à esquerda (Rua A) e à direita (Rua B) da protoboard e encontra os quadros em que eles acendem ou apagam.
Vale só para o trecho em close (7 s a 29 s), em que a câmera fica quase parada. Resolução: 1 quadro (~17 ms) por borda.
Uso: python 06-testes/medir_video_hardware.py
"""
import json
from pathlib import Path

import cv2
import numpy as np

RAIZ = Path(__file__).resolve().parents[1]
VIDEO = RAIZ / "hardware fisico" / "video-hardware.mp4"
SAIDA = Path(__file__).resolve().parent / "resultado-video-hardware.json"
X_DIVISA = 390  # px: entre o grupo da Rua A (x ~340) e o da Rua B (x ~445) no trecho em close
LIMIAR = 100  # px azuis para considerar o LED aceso

cap = cv2.VideoCapture(str(VIDEO))
fps = cap.get(cv2.CAP_PROP_FPS)
quadros = []
while True:
    ok, im = cap.read()
    if not ok:
        break
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    ys, xs = np.nonzero((hsv[..., 2] > 170) & (hsv[..., 1] > 90) & (hsv[..., 0] >= 100) & (hsv[..., 0] < 150))
    xs = xs[(xs > 290) & (xs < 620) & (ys > 100) & (ys < 360)]
    quadros.append((len(quadros) / fps, int((xs < X_DIVISA).sum()), int((xs >= X_DIVISA).sum())))


def borda(lado: int, de: float, ate: float, acende: bool) -> float:
    ant = None
    for t, a, b in quadros:
        if de <= t <= ate:
            on = (a, b)[lado] > LIMIAR
            if ant is not None and on != ant and on == acende:
                return t
            ant = on
    raise RuntimeError("borda não encontrada")


a_apaga = borda(0, 13, 14.5, False)
b_acende = borda(1, 16, 17.5, True)
b_apaga = borda(1, 23, 24.5, False)
a_acende = borda(0, 26, 27.5, True)
trecho = [q for q in quadros if 7.0 <= q[0] <= 29.0]
res = {
    "video": "hardware fisico/video-hardware.mp4",
    "fps": round(fps, 3),
    "resolucao_por_borda_s": round(1 / fps, 3),
    "bordas_s": {"A_libera_apaga": round(a_apaga, 3), "B_libera_acende": round(b_acende, 3), "B_libera_apaga": round(b_apaga, 3), "A_libera_acende": round(a_acende, 3)},
    "medidas_s": {
        "E2+E3 (programado 3 s)": round(b_acende - a_apaga, 3),
        "E4 (programado 7 s)": round(b_apaga - b_acende, 3),
        "E5+E6 (programado 3 s)": round(a_acende - b_apaga, 3),
    },
    "quadros_7_a_29_s": len(trecho),
    "quadros_com_liberacao_nas_duas_ruas": sum(1 for _, a, b in trecho if a > LIMIAR and b > LIMIAR),
    "nao_medido": "E1 (o vídeo não mostra o início dele em close), E2 e E3 separados, e o ciclo completo de 23 s",
}
SAIDA.write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(res, indent=2, ensure_ascii=False))
