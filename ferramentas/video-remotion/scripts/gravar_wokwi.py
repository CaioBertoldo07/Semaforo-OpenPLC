"""Grava o firmware do LADDER (compilado pelo OpenPLC Editor para o ESP32) rodando no ESP32 virtual do wokwi.com.

Abre um projeto ESP32 novo (sem login, sem salvar), cola o 03-simulacao/wokwi/diagram.json, carrega o firmware
03-simulacao/wokwi/firmware-ladder/semaforo-ladder-esp32-doit.merged.bin pelo comando
"Upload Firmware and Start Simulation..." e grava a tela.

Uso: python gravar_wokwi.py [--ensaio] [segundos_de_gravacao]
Saída: public/clips/wokwi-ladder.webm, public/clips/wokwi-ladder-amostras.json (tempo da simulação e LEDs, lidos
na página durante a gravação, com o instante do vídeo correspondente).
"""
import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[3]
DIAGRAMA = (RAIZ / "03-simulacao" / "wokwi" / "diagram.json").read_text(encoding="utf-8")
FIRMWARE = RAIZ / "03-simulacao" / "wokwi" / "firmware-ladder" / "semaforo-ladder-esp32-doit.merged.bin"
SAIDA = Path(__file__).resolve().parents[1] / "public" / "clips"
TMP = SAIDA / "_tmp_wokwi"
ENSAIO = "--ensaio" in sys.argv
SEGUNDOS = next((float(a) for a in sys.argv[1:] if a.replace(".", "").isdigit()), 110.0)

LER = """() => {
  const fa = (r, s, o=[]) => { r.querySelectorAll(s).forEach(e=>o.push(e)); r.querySelectorAll('*').forEach(e=>{ if (e.shadowRoot) fa(e.shadowRoot, s, o); }); return o; };
  const leds = fa(document, 'wokwi-led').map(l => l.value ? 1 : 0).join('');
  const te = [...document.querySelectorAll('span,div')].find(e => e.children.length===0 && /^\\d\\d:\\d\\d\\.\\d{3}$/.test(e.textContent.trim()));
  return { leds, sim: te ? te.textContent.trim() : null };
}"""

with sync_playwright() as p:
    nav = p.chromium.launch(channel="chrome", headless=True)
    opts = {"viewport": {"width": 1920, "height": 1080}}
    if not ENSAIO:
        opts.update(record_video_dir=str(TMP), record_video_size={"width": 1920, "height": 1080})
    ctx = nav.new_context(**opts)
    pg = ctx.new_page()
    t0 = time.monotonic()
    pg.goto("https://wokwi.com/projects/new/esp32", wait_until="domcontentloaded")
    pg.wait_for_function("window.monaco && monaco.editor.getModels().some(m => m.uri.toString() === 'vfs:sketch.ino')", timeout=60000)
    pg.get_by_text("diagram.json", exact=True).first.click()
    pg.wait_for_function("monaco.editor.getModels().some(m => m.uri.toString().includes('diagram.json'))", timeout=30000)
    pg.evaluate("(t) => monaco.editor.getModels().find(m => m.uri.toString().includes('diagram.json')).setValue(t)", DIAGRAMA)
    pg.wait_for_timeout(1500)
    if ENSAIO:
        pg.screenshot(path=str(SAIDA / "_ensaio_wokwi_1.png"))
    # Comando "Upload Firmware and Start Simulation..." pela paleta (F1) do editor
    for tentativa in range(5):
        try:
            pg.locator(".monaco-editor").first.click(position={"x": 200, "y": 300})
            pg.wait_for_timeout(400)
            pg.keyboard.press("F1")
            pg.wait_for_timeout(800)
            pg.keyboard.type("Upload Firmware and Start", delay=20)
            pg.wait_for_timeout(600)
            with pg.expect_file_chooser(timeout=8000) as fc:
                pg.keyboard.press("Enter")
            fc.value.set_files(str(FIRMWARE))
            break
        except Exception as erro:  # paleta não abriu ou o comando não disparou: fecha e tenta de novo
            print("tentativa", tentativa + 1, "falhou:", type(erro).__name__, str(erro).splitlines()[0])
            pg.screenshot(path=str(SAIDA / f"_falha_{tentativa}.png"))
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(1000)
    else:
        raise RuntimeError("Não foi possível abrir o envio de firmware no Wokwi.")
    t_upload = time.monotonic() - t0
    # Estreita o editor (divisória em x~958) para o circuito caber inteiro na área de simulação
    pg.wait_for_timeout(300)
    pg.mouse.move(958, 500)
    pg.mouse.down()
    pg.mouse.move(520, 500, steps=12)
    pg.mouse.up()
    # Recolhe o monitor serial (só mostra mensagens de boot; a serial do runtime é do Modbus)
    pg.wait_for_timeout(1200)
    pg.mouse.click(1898, 1062)
    amostras = []
    fim = time.monotonic() + (8 if ENSAIO else SEGUNDOS)
    while time.monotonic() < fim:
        r = pg.evaluate(LER)
        r["video_s"] = round(time.monotonic() - t0, 3)
        amostras.append(r)
        pg.wait_for_timeout(100)
    if ENSAIO:
        pg.screenshot(path=str(SAIDA / "_ensaio_wokwi_2.png"))
    video = pg.video
    ctx.close()
    nav.close()
    if not ENSAIO:
        destino = SAIDA / "wokwi-ladder.webm"
        if destino.exists():
            destino.unlink()
        Path(video.path()).rename(destino)
        if TMP.exists() and not any(TMP.iterdir()):
            TMP.rmdir()

(SAIDA / ("_ensaio_amostras.json" if ENSAIO else "wokwi-ladder-amostras.json")).write_text(
    json.dumps({"upload_s": round(t_upload, 3), "amostras": amostras}, indent=1), encoding="utf-8")
print("upload_s", round(t_upload, 3), "amostras", len(amostras), "ultima", amostras[-1] if amostras else None)
