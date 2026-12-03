"""Gera a vista de montagem em protoboard (SVG e PNG), desenhada por código a partir da lista de ligações.

Uso:  python ferramentas/gerar_montagem_protoboard.py
Saída: 02-diagramas/montagem-protoboard.svg e 02-diagramas/montagem-protoboard.png (PNG via Chrome/Playwright)

A ordem física dos pinos do ESP32 DevKit V1 (30 pinos) segue a da peça wokwi-esp32-devkit-v1 (código-fonte
wokwi-elements). O módulo é desenhado deitado sob a protoboard (girado 90° no sentido anti-horário, USB à
direita), de modo que a fileira D23…3V3 fica voltada para a protoboard.

Cada saída usa uma coluna X da protoboard:
    GPIO -> jumper -> (X, j) | resistor 220 ohm de (X, f) a (X, e), atravessando o canal central
    -> ânodo do LED em (X, a) | cátodo do LED no trilho negativo superior (coluna X+1)
GND do ESP32 -> trilho negativo inferior -> jumper na borda direita -> trilho negativo superior.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ / "02-diagramas"

AZUL, CINZA, TINTA = "#14284B", "#5B6573", "#152033"
COR_LED = {"vermelho": "#E2402F", "amarelo": "#F5B800", "verde": "#22B455"}
COR_FIO = {"vermelho": "#C0392B", "amarelo": "#D4A000", "verde": "#1B8F43", "gnd": "#222222"}

# Ordem dos pinos de cima para baixo na peça wokwi-esp32-devkit-v1 (EN/D23 na ponta oposta ao USB)
COL_ESQ = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"]
COL_DIR = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D2", "D15", "GND", "3V3"]
# Girado 90° anti-horário: COL_DIR vira a fileira de cima (da esquerda para a direita), COL_ESQ a de baixo.

# (variável, endereço, pino, cor, coluna da protoboard) — da esquerda para a direita
SAIDAS = [
    ("B_VERDE", "%QX0.5", "D25", "verde", 3),
    ("B_AMARELO", "%QX0.4", "D23", "amarelo", 8),
    ("B_VERMELHO", "%QX0.3", "D22", "vermelho", 13),
    ("A_VERDE", "%QX0.2", "D21", "verde", 19),
    ("A_AMARELO", "%QX0.1", "D19", "amarelo", 24),
    ("A_VERMELHO", "%QX0.0", "D18", "vermelho", 29),
]
COL_GND = 31

P = 18            # passo entre furos (px) ~ 2,54 mm
NC = 32           # colunas
BX, BY = 220, 196  # canto da protoboard
ROWS_TOP, ROWS_BOT = "abcde", "fghij"


def hx(c):
    return BX + 30 + (c - 1) * P


def ry(r):
    base = BY + 74
    if r == "+":
        return BY + 20
    if r == "-":
        return BY + 38
    if r in ROWS_TOP:
        return base + ROWS_TOP.index(r) * P
    if r in ROWS_BOT:
        return base + 5 * P + 28 + ROWS_BOT.index(r) * P
    if r == "+b":
        return base + 10 * P + 28 + 20
    if r == "-b":
        return base + 10 * P + 28 + 38
    raise ValueError(r)


BW = hx(NC) - BX + 30
BH = ry("-b") + 22 - BY

# ESP32 deitado
EP = 19                      # passo dos pinos
EX = BX - 40                 # canto esquerdo do módulo
EY = BY + BH + 120           # topo do módulo
EW = 40 + 15 * EP + 70       # comprimento
EH = 190


def pino_esp(nome, fileira="cima"):
    """fileira "cima" = COL_DIR (voltada para a protoboard); "baixo" = COL_ESQ."""
    if fileira == "cima":
        return EX + 40 + COL_DIR.index(nome) * EP, EY + 14
    return EX + 40 + COL_ESQ.index(nome) * EP, EY + EH - 14


def caminho(pts):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)


def fio(pts, cor):
    d = caminho(pts)
    xe, ye = pts[-1]
    return (f'<path d="{d}" fill="none" stroke="#00000020" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" transform="translate(1.2 1.6)"/>'
            f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"/>'
            f'<rect x="{xe - 4}" y="{ye - 4}" width="8" height="8" rx="1.5" fill="#2b2b2b"/>')


def main():
    W = 1000
    H = EY + EH + 150
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
         f'font-family="Segoe UI, DejaVu Sans, Arial, sans-serif">', f'<rect width="{W}" height="{H}" fill="#ffffff"/>']
    s.append(f'<text x="40" y="46" font-size="21" font-weight="700" fill="{AZUL}">Montagem em protoboard — semáforo de cruzamento (ESP32 DevKit V1)</text>')
    s.append(f'<text x="40" y="72" font-size="13" fill="{CINZA}">Vista ilustrativa gerada por código a partir da lista de ligações (mesmos pinos do esquema elétrico e do projeto OpenPLC).</text>')

    # ---------------- protoboard
    s.append(f'<rect x="{BX}" y="{BY}" width="{BW}" height="{BH}" rx="10" fill="#F3F1EA" stroke="#D6D2C4"/>')
    s.append(f'<rect x="{BX + 10}" y="{ry("e") + 13}" width="{BW - 20}" height="{ry("f") - ry("e") - 26}" rx="3" fill="#E4E0D3"/>')
    for r, cor, dy in (("+", "#C0392B", -11), ("-", "#2C5AA0", 11), ("+b", "#C0392B", -11), ("-b", "#2C5AA0", 11)):
        y = ry(r)
        s.append(f'<line x1="{BX + 18}" x2="{BX + BW - 18}" y1="{y + dy}" y2="{y + dy}" stroke="{cor}" stroke-width="1.6"/>')
        s.append(f'<text x="{BX + 9}" y="{y + 4}" font-size="12" font-weight="700" fill="{cor}" text-anchor="middle">{"+" if r[0] == "+" else "−"}</text>')
    for c in range(1, NC + 1):
        for r in list(ROWS_TOP) + list(ROWS_BOT):
            s.append(f'<rect x="{hx(c) - 3.2}" y="{ry(r) - 3.2}" width="6.4" height="6.4" rx="1.2" fill="#5E5A50"/>')
        if (c - 1) % 6 != 5:
            for r in ("+", "-", "+b", "-b"):
                s.append(f'<rect x="{hx(c) - 3.2}" y="{ry(r) - 3.2}" width="6.4" height="6.4" rx="1.2" fill="#5E5A50"/>')
    for c in (1, 5, 10, 15, 20, 25, 30):
        s.append(f'<text x="{hx(c)}" y="{ry("e") + 27}" font-size="9" text-anchor="middle" fill="#8A8577">{c}</text>')
    for r in ROWS_TOP + ROWS_BOT:
        s.append(f'<text x="{BX + 18}" y="{ry(r) + 3.5}" font-size="9" text-anchor="middle" fill="#8A8577">{r}</text>')

    # ---------------- ESP32 deitado
    s.append(f'<rect x="{EX}" y="{EY}" width="{EW}" height="{EH}" rx="9" fill="#1F2A3A" stroke="#0E1520"/>')
    s.append(f'<rect x="{EX + 30}" y="{EY + 70}" width="200" height="50" rx="3" fill="#C9CED6" stroke="#9AA2AE"/>')
    s.append(f'<text x="{EX + 130}" y="{EY + 93}" font-size="12" text-anchor="middle" font-weight="700" fill="#2D3644">ESP32</text>')
    s.append(f'<text x="{EX + 130}" y="{EY + 109}" font-size="9.5" text-anchor="middle" fill="#2D3644">WROOM-32</text>')
    s.append(f'<rect x="{EX + EW - 10}" y="{EY + EH / 2 - 20}" width="26" height="40" rx="3" fill="#B8BEC8" stroke="#8A919C"/>')
    s.append(f'<text x="{EX + EW + 26}" y="{EY + EH / 2 + 4}" font-size="11" fill="{CINZA}">USB (alimentação e gravação)</text>')
    s.append(f'<text x="{EX + EW + 26}" y="{EY + 30}" font-size="13" font-weight="700" fill="{AZUL}">ESP32 DevKit V1</text>')
    s.append(f'<text x="{EX + EW + 26}" y="{EY + 48}" font-size="11" fill="{CINZA}"><tspan x="{EX + EW + 26}">desenhado deitado: a fileira</tspan><tspan x="{EX + EW + 26}" dy="14">D23…3V3 fica voltada para</tspan><tspan x="{EX + EW + 26}" dy="14">a protoboard</tspan></text>')
    usados = {p for _, _, p, _, _ in SAIDAS} | {"GND"}
    for nome in COL_DIR:
        x, y = pino_esp(nome)
        on = nome in usados
        s.append(f'<circle cx="{x}" cy="{y}" r="4.6" fill="{"#E9C46A" if on else "#8C93A0"}" stroke="#0E1520"/>')
        s.append(f'<text transform="translate({x + 3.5} {y + 12}) rotate(90)" font-size="9" fill="{"#FFFFFF" if on else "#AEB6C2"}" font-weight="{700 if on else 400}">{nome}</text>')
    for nome in COL_ESQ:
        x, y = pino_esp(nome, "baixo")
        on = nome == "D25"
        s.append(f'<circle cx="{x}" cy="{y}" r="4.6" fill="{"#E9C46A" if on else "#8C93A0"}" stroke="#0E1520"/>')
        s.append(f'<text transform="translate({x + 3.5} {y - 12}) rotate(-90)" font-size="9" fill="{"#FFFFFF" if on else "#AEB6C2"}" font-weight="{700 if on else 400}">{nome}</text>')

    # ---------------- componentes por saída
    yj = ry("j")
    for var, end, pino, cor, c in SAIDAS:
        x = hx(c)
        # resistor vertical atravessando o canal central: (c, f) -> (c, e)
        y1, y2 = ry("e"), ry("f")
        s.append(f'<line x1="{x}" x2="{x}" y1="{y1}" y2="{y2}" stroke="#9AA0A6" stroke-width="2"/>')
        s.append(f'<rect x="{x - 6.5}" y="{y1 + 8}" width="13" height="{y2 - y1 - 16}" rx="5" fill="#E8D3A9" stroke="#B59E70"/>')
        for k, cb in enumerate(("#C0392B", "#C0392B", "#7B4A26", "#C9A227")):  # 220 ohm: vermelho, vermelho, marrom, dourado
            s.append(f'<rect x="{x - 6.5}" y="{y1 + 13 + k * 6 + (4 if k == 3 else 0)}" width="13" height="3" fill="{cb}"/>')
        s.append(f'<circle cx="{x}" cy="{y1}" r="2.6" fill="#555"/><circle cx="{x}" cy="{y2}" r="2.6" fill="#555"/>')
        # LED: ânodo (c, a), cátodo no trilho negativo superior, coluna c+1
        xa, ya = x, ry("a")
        xc, yc = hx(c + 1), ry("-")
        xm, ym = (xa + xc) / 2, (ya + yc) / 2 + 1
        s.append(f'<path d="M{xa} {ya} V{ym + 4}" stroke="#9AA0A6" stroke-width="2"/>')
        s.append(f'<path d="M{xc} {yc} V{ym}" stroke="#9AA0A6" stroke-width="2"/>')
        s.append(f'<circle cx="{xa}" cy="{ya}" r="2.6" fill="#555"/><circle cx="{xc}" cy="{yc}" r="2.6" fill="#555"/>')
        s.append(f'<circle cx="{xm}" cy="{ym}" r="10.5" fill="{COR_LED[cor]}" stroke="#00000055" stroke-width="1.2"/>')
        s.append(f'<circle cx="{xm - 3.5}" cy="{ym - 3.5}" r="3" fill="#FFFFFF88"/>')
        s.append(f'<text x="{xm}" y="{BY - 38}" font-size="10.5" text-anchor="middle" font-weight="700" fill="{AZUL}">{var}</text>')
        s.append(f'<text x="{xm}" y="{BY - 24}" font-size="9.5" text-anchor="middle" fill="{CINZA}">{end}</text>')
        s.append(f'<text x="{xm}" y="{BY - 11}" font-size="9.5" text-anchor="middle" fill="{CINZA}">GPIO{pino[1:]}</text>')

    # ---------------- jumpers (roteamento ortogonal sem cruzamentos)
    base_lane = BY + BH + 22
    ordem = [s_ for s_ in SAIDAS]  # já da esquerda para a direita
    for k, (var, end, pino, cor, c) in enumerate(ordem):
        lane = base_lane + k * 13
        xd = hx(c)
        px, py = pino_esp(pino, "baixo" if pino == "D25" else "cima")
        if pino == "D25":  # fileira de baixo: contorna a ponta esquerda do módulo
            xl = EX - 22
            pts = [(px, py), (px, EY + EH + 40 - 6), (xl, EY + EH + 40 - 6), (xl, lane), (xd, lane), (xd, yj)]
        else:
            pts = [(px, py), (px, lane), (xd, lane), (xd, yj)]
        s.append(fio(pts, COR_FIO[cor]))
    # GND: ESP32 -> trilho negativo inferior; jumper na borda direita até o trilho negativo superior
    gx, gy = pino_esp("GND")
    lane = base_lane + len(ordem) * 13
    s.append(fio([(gx, gy), (gx, lane), (hx(COL_GND), lane), (hx(COL_GND), ry("-b"))], COR_FIO["gnd"]))
    xr = BX + BW + 16
    s.append(fio([(hx(NC), ry("-b")), (xr, ry("-b")), (xr, ry("-")), (hx(NC), ry("-"))], COR_FIO["gnd"]))
    s.append(f'<text x="{xr + 10}" y="{(ry("-") + ry("-b")) / 2}" font-size="11" fill="{CINZA}">'
             f'<tspan x="{xr + 10}">jumper</tspan><tspan x="{xr + 10}" dy="14">GND entre</tspan><tspan x="{xr + 10}" dy="14">trilhos (−)</tspan></text>')

    # ---------------- grupos
    for nome, c0, c1 in (("Semáforo da Rua B", 3, 14), ("Semáforo da Rua A", 19, 30)):
        x0, x1 = hx(c0) - 10, hx(c1) + 10
        s.append(f'<path d="M{x0} {BY - 60} V{BY - 66} H{x1} V{BY - 60}" fill="none" stroke="{AZUL}" stroke-width="1.4"/>')
        s.append(f'<text x="{(x0 + x1) / 2}" y="{BY - 72}" font-size="12.5" text-anchor="middle" font-weight="700" fill="{AZUL}">{nome}</text>')

    # ---------------- notas
    ny = EY + EH + 62
    notas = [
        "Cada saída: GPIO → jumper → linha j → resistor 220 Ω (vermelho-vermelho-marrom-dourado) atravessando o canal → linha a → ânodo do LED.",
        "Perna longa do LED (ânodo) na coluna do resistor; perna curta (cátodo, lado chanfrado) no trilho negativo (−). Corrente ≈ 5–7 mA por LED.",
        "GND do ESP32 no trilho (−) inferior, ligado ao (−) superior por um jumper na borda. Os trilhos (+) não são usados (alimentação pela USB).",
    ]
    for k, t in enumerate(notas):
        s.append(f'<text x="40" y="{ny + k * 20}" font-size="12" fill="{TINTA if k == 0 else CINZA}">• {t}</text>')
    s.append("</svg>")
    svg = "\n".join(s)
    SAIDA.mkdir(exist_ok=True)
    (SAIDA / "montagem-protoboard.svg").write_text(svg, encoding="utf-8")

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome")
        pag = nav.new_page(viewport={"width": W, "height": H}, device_scale_factor=2.5)
        pag.set_content(f'<html><body style="margin:0">{svg}</body></html>')
        pag.locator("svg").screenshot(path=str(SAIDA / "montagem-protoboard.png"))
        nav.close()
    print("ok:", SAIDA / "montagem-protoboard.svg", W, H)


if __name__ == "__main__":
    main()
