"""Grava o simulador web (03-simulacao/simulador-web) em vídeo real com o Playwright (Chrome).

Saída: public/clips/simulador-web.webm (1920x1080) e public/clips/simulador-web-marcas.json (instantes de cada ação).
Roteiro da gravação:
  0 s  página parada ("Pronto")
  ~2 s clica em Iniciar (1x): partida E0 e um ciclo completo de 23 s
  ~28 s velocidade 5x por ~6 s
  depois injeta estado inválido e espera a recuperação
"""
import json
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[3]
PAGINA = (RAIZ / "03-simulacao" / "simulador-web" / "index.html").as_uri()
SAIDA = Path(__file__).resolve().parents[1] / "public" / "clips"
SAIDA.mkdir(parents=True, exist_ok=True)
TMP = SAIDA / "_tmp"

marcas = {}
with sync_playwright() as p:
    nav = p.chromium.launch(channel="chrome", headless=True)
    ctx = nav.new_context(viewport={"width": 1920, "height": 1080}, record_video_dir=str(TMP),
                          record_video_size={"width": 1920, "height": 1080})
    pg = ctx.new_page()
    t0 = time.monotonic()
    pg.goto(PAGINA)
    pg.wait_for_function("window.__semaforo !== undefined")
    marca = lambda nome: marcas.__setitem__(nome, round(time.monotonic() - t0, 3))
    marca("carregado")
    pg.wait_for_timeout(2000)
    pg.click("#btn-iniciar")
    marca("iniciar_1x")
    pg.wait_for_timeout(26000)  # E0 (1 s) + ciclo completo (23 s) + folga
    pg.click(".velocidade button[data-vel='5']")
    marca("velocidade_5x")
    pg.wait_for_timeout(6000)
    pg.click(".velocidade button[data-vel='1']")
    marca("velocidade_1x")
    pg.wait_for_timeout(1500)
    pg.click("#btn-invalido")
    marca("injetar_invalido")
    pg.wait_for_timeout(5000)
    marca("fim")
    video = pg.video
    ctx.close()
    nav.close()
    destino = SAIDA / "simulador-web.webm"
    if destino.exists():
        destino.unlink()
    Path(video.path()).rename(destino)
TMP.rmdir() if TMP.exists() and not any(TMP.iterdir()) else None
(SAIDA / "simulador-web-marcas.json").write_text(json.dumps(marcas, indent=2), encoding="utf-8")
print(json.dumps(marcas))
