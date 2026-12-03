"""Confere o diagram.json do Wokwi contra o mapeamento de E/S do projeto.

Uso: python 03-simulacao/wokwi/verificar_diagrama.py
Os nomes de pinos válidos do ESP32 DevKit V1 foram conferidos no código-fonte da biblioteca
wokwi-elements (src/esp32-devkit-v1-element.ts); os do LED (A, C) e do resistor (1, 2) na documentação do Wokwi.
"""
import json
import sys
from pathlib import Path

D = json.loads((Path(__file__).parent / "diagram.json").read_text(encoding="utf-8"))
PINOS = {
    "wokwi-esp32-devkit-v1": {"VIN", "GND.2", "D13", "D12", "D14", "D27", "D26", "D25", "D33", "D32", "D35", "D34",
                              "VN", "VP", "EN", "3V3", "GND.1", "D15", "D2", "D4", "RX2", "TX2", "D5", "D18", "D19",
                              "D21", "RX0", "TX0", "D22", "D23"},
    "wokwi-led": {"A", "C"},
    "wokwi-resistor": {"1", "2"},
}
MAPA = [("A_VERMELHO", "D18", "red"), ("A_AMARELO", "D19", "yellow"), ("A_VERDE", "D21", "green"),
        ("B_VERMELHO", "D22", "red"), ("B_AMARELO", "D23", "yellow"), ("B_VERDE", "D25", "green")]

falhas = []
partes = {p["id"]: p for p in D["parts"]}
if len(partes) != len(D["parts"]):
    falhas.append("ids repetidos")
rede = {}  # grafo de ligações
for a, b, *_ in D["connections"]:
    for ponto in (a, b):
        pid, pino = ponto.split(":", 1)
        if pid.startswith("$"):
            continue
        tipo = partes.get(pid, {}).get("type")
        if tipo not in PINOS or pino not in PINOS[tipo]:
            falhas.append(f"pino inexistente: {ponto}")
    rede.setdefault(a, set()).add(b)
    rede.setdefault(b, set()).add(a)

for i, (var, gpio, cor) in enumerate(MAPA, start=1):
    r, led = f"r{i}", f"led{i}"
    if partes[r]["attrs"].get("value") != "220":
        falhas.append(f"{r} != 220 ohm")
    if partes[led]["attrs"].get("color") != cor or partes[led]["attrs"].get("label") != var:
        falhas.append(f"{led}: cor/rótulo")
    if f"{r}:1" not in rede.get(f"esp:{gpio}", set()):
        falhas.append(f"{var}: esp:{gpio} não liga em {r}:1")
    if f"{led}:A" not in rede.get(f"{r}:2", set()):
        falhas.append(f"{var}: {r}:2 não liga no ânodo de {led}")
    if not ({"esp:GND.1", "esp:GND.2"} & rede.get(f"{led}:C", set())):
        falhas.append(f"{var}: cátodo de {led} não vai ao GND")

print(json.dumps({"partes": len(partes), "ligacoes": len(D["connections"]), "falhas": falhas,
                  "aprovado": not falhas}, ensure_ascii=False, indent=2))
sys.exit(1 if falhas else 0)
