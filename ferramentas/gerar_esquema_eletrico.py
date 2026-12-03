"""Gera o esquema elétrico técnico (SVG e PNG) com schemdraw.

Uso:  python ferramentas/gerar_esquema_eletrico.py
Saída: 02-diagramas/esquema-eletrico.svg e 02-diagramas/esquema-eletrico.png

Topologia (ativa em nível alto), uma malha por LED:
    GPIO --- R 220 Ω --- ânodo LED cátodo --- GND comum do ESP32
"""
from pathlib import Path

import schemdraw
import schemdraw.elements as elm

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ / "02-diagramas"

AZUL = "#14284B"
CINZA = "#5B6573"
CORES = {"vermelho": "#C0392B", "amarelo": "#B88A00", "verde": "#1B7F3B"}

# (variável, endereço, GPIO, cor, rótulo do LED)
SAIDAS = [
    ("A_VERMELHO", "%QX0.0", 18, "vermelho", "LED1"),
    ("A_AMARELO", "%QX0.1", 19, "amarelo", "LED2"),
    ("A_VERDE", "%QX0.2", 21, "verde", "LED3"),
    ("B_VERMELHO", "%QX0.3", 22, "vermelho", "LED4"),
    ("B_AMARELO", "%QX0.4", 23, "amarelo", "LED5"),
    ("B_VERDE", "%QX0.5", 25, "verde", "LED6"),
]
PASSO = 2.6  # distância vertical entre malhas


def main() -> None:
    SAIDA.mkdir(exist_ok=True)
    W = 5.0  # largura do bloco do ESP32
    y_top = 0.0
    y_pins = [y_top - 3.0 - i * PASSO for i in range(len(SAIDAS))]
    y_gnd_pin = y_pins[-1] - PASSO * 1.3
    y_bot = y_gnd_pin - 1.4
    pin_x = W + 0.9  # extremidade dos terminais

    class _P:  # pontos de conexão dos pinos (equivalente às âncoras do bloco)
        pass

    esp = _P()
    with schemdraw.Drawing(show=False) as d:
        d.config(fontsize=11, font="DejaVu Sans", color=AZUL, lw=1.6, unit=2.6)

        # Bloco do módulo
        d += elm.Line().at((0, y_top)).to((W, y_top))
        d += elm.Line().at((W, y_top)).to((W, y_bot))
        d += elm.Line().at((W, y_bot)).to((0, y_bot))
        d += elm.Line().at((0, y_bot)).to((0, y_top))
        d += elm.Label().at((W / 2, y_top - 0.75)).label("ESP32 DevKit V1", fontsize=13)
        d += elm.Label().at((W / 2, y_top - 1.4)).label("ESP32-WROOM-32", fontsize=10, color=CINZA)
        for (_, _, g, _, _), y in zip(SAIDAS, y_pins):
            d += elm.Line().at((W, y)).to((pin_x, y))
            d += elm.Label().at((W - 0.25, y)).label(f"GPIO{g}", fontsize=11, halign="right")
            setattr(esp, f"G{g}", (pin_x, y))
        d += elm.Line().at((W, y_gnd_pin)).to((pin_x, y_gnd_pin))
        d += elm.Label().at((W - 0.25, y_gnd_pin)).label("GND", fontsize=11, halign="right")
        esp.GNDR = (pin_x, y_gnd_pin)
        d += elm.Label().at((1.7, (y_pins[-1] + y_gnd_pin) / 2 + 0.2)).label(
            "Alimentação e\nprogramação\npela porta USB", fontsize=9, color=CINZA)

        x_no = esp.GNDR[0] + 1.2
        x_led = x_no + 5.6
        gnd_x = x_led + 5.2
        ys = []
        for i, (var, end, g, cor, led) in enumerate(SAIDAS):
            pin = getattr(esp, f"G{g}")
            y = pin[1]
            ys.append(y)
            d += elm.Line().at(pin).to((x_no, y))
            r = elm.Resistor().at((x_no, y)).right().length(3.4)
            d += r
            d += elm.Label().at((r.center[0] + 0.6, y + 0.62)).label(f"R{i + 1}  220 Ω", fontsize=10)
            d += elm.Line().at(r.end).to((x_led, y))
            diodo = elm.LED(color=CORES[cor]).at((x_led, y)).right().length(2.4)
            d += diodo
            d += elm.Label().at((diodo.center[0], y - 0.72)).label(f"{led} ({cor})", fontsize=9.5,
                                                                    color=CORES[cor])
            d += elm.Line().at(diodo.end).to((gnd_x, y))
            d += elm.Dot(radius=0.09).at((gnd_x, y))
            d += elm.Label().at((W + 0.35, y + 0.55)).label(f"{var}  {end}", fontsize=9, color=CINZA,
                                                           halign="left")

        # Barramento de terra comum
        y_gnd = esp.GNDR[1]
        d += elm.Line().at((gnd_x, max(ys))).to((gnd_x, y_gnd))
        d += elm.Dot(radius=0.09).at((gnd_x, y_gnd))
        d += elm.Line().at(esp.GNDR).to((gnd_x, y_gnd))
        d += elm.Ground().at((gnd_x, y_gnd))
        d += elm.Label().at((gnd_x + 0.4, (min(ys) + y_gnd) / 2)).label("GND comum", fontsize=10, color=CINZA,
                                                                         halign="left")
        d += elm.Label().at((x_led + 1.2, max(ys) + 1.5)).label("ânodo → cátodo", fontsize=9, color=CINZA)

        x0 = 0.0
        topo = y_top + 2.0
        d += elm.Label().at((x0, topo)).label("Esquema elétrico — semáforo de cruzamento (ESP32 + OpenPLC)",
                                              fontsize=15, halign="left")
        d += elm.Label().at((x0, topo - 0.8)).label(
            "Saídas ativas em nível alto (3,3 V): GPIO → resistor 220 Ω → ânodo do LED → cátodo → GND.",
            fontsize=10, halign="left", color=CINZA)
        base = y_bot - 1.0
        notas = [
            "Notas:",
            "1. Cátodo (−) = terminal mais curto / lado chanfrado do LED; ligado ao barramento GND do ESP32.",
            "2. Corrente por LED: I = (3,3 V − Vf) / 220 Ω ≈ 5 a 7 mA para Vf de 1,8 V a 2,2 V.",
            "3. GPIO18, 19, 21, 22, 23 e 25 são saídas de uso geral; não são pinos de strapping nem da flash.",
        ]
        for k, t in enumerate(notas):
            d += elm.Label().at((x0, base - 0.62 * k)).label(t, fontsize=9.5, halign="left",
                                                             color=AZUL if k == 0 else CINZA)

        d.save(str(SAIDA / "esquema-eletrico.svg"))
        d.save(str(SAIDA / "esquema-eletrico.png"), dpi=300)
    print("ok:", SAIDA / "esquema-eletrico.svg")


if __name__ == "__main__":
    main()
