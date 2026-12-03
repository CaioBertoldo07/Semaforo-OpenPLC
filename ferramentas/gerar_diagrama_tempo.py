"""Gera o diagrama de tempo nominal do semáforo (PNG e SVG).

Uso:  python ferramentas/gerar_diagrama_tempo.py
Saída: 02-diagramas/diagrama-tempo.png e 02-diagramas/diagrama-tempo.svg

O diagrama é calculado a partir da tabela de estados abaixo (a mesma do programa Ladder),
e não desenhado à mão: cada sinal é derivado do estado ativo em cada intervalo.
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Rectangle  # noqa: E402

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ / "02-diagramas"

# Tabela de estados: (nome, duração em s, saídas ativas)
ESTADOS = [
    ("E1", 10, {"A_VERDE", "B_VERMELHO"}),
    ("E2", 2, {"A_AMARELO", "B_VERMELHO"}),
    ("E3", 1, {"A_VERMELHO", "B_VERMELHO"}),
    ("E4", 7, {"A_VERMELHO", "B_VERDE"}),
    ("E5", 2, {"A_VERMELHO", "B_AMARELO"}),
    ("E6", 1, {"A_VERMELHO", "B_VERMELHO"}),
]
SINAIS = ["A_VERDE", "A_AMARELO", "A_VERMELHO", "B_VERDE", "B_AMARELO", "B_VERMELHO"]
ROTULOS = {
    "A_VERDE": "A_VERDE  %QX0.2",
    "A_AMARELO": "A_AMARELO  %QX0.1",
    "A_VERMELHO": "A_VERMELHO  %QX0.0",
    "B_VERDE": "B_VERDE  %QX0.5",
    "B_AMARELO": "B_AMARELO  %QX0.4",
    "B_VERMELHO": "B_VERMELHO  %QX0.3",
}
COR = {
    "VERDE": "#1B7F3B",
    "AMARELO": "#C99700",
    "VERMELHO": "#C0392B",
}
AZUL = "#14284B"
CINZA = "#5B6573"
CINZA_CLARO = "#E6E9EE"


def cor_sinal(sinal: str) -> str:
    return COR[sinal.split("_", 1)[1]]


def main() -> None:
    inicio = []
    t = 0
    for nome, dur, _ in ESTADOS:
        inicio.append(t)
        t += dur
    total = t
    assert total == 23, total
    marcos = sorted({0, *[i + d for i, (_, d, _) in zip(inicio, ESTADOS)]})
    assert marcos == [0, 10, 12, 13, 20, 22, 23], marcos

    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(13, 6.6))
    altura, passo = 0.62, 1.0
    n = len(SINAIS)

    # Faixas de segurança (vermelho simultâneo)
    for (nome, dur, ativos), t0 in zip(ESTADOS, inicio):
        if ativos == {"A_VERMELHO", "B_VERMELHO"}:
            ax.add_patch(Rectangle((t0, -0.55), dur, n * passo + 0.35, color="#FBE3E0", zorder=0, lw=0))
            ax.annotate(f"segurança\n{t0}–{t0 + dur} s", xy=(t0 + dur / 2, -0.55), xytext=(0, -24),
                        textcoords="offset points", ha="center", va="top",
                        fontsize=8.5, color=COR["VERMELHO"], fontweight="bold")

    for k, sinal in enumerate(SINAIS):
        base = (n - 1 - k) * passo
        xs, ys = [], []
        for (nome, dur, ativos), t0 in zip(ESTADOS, inicio):
            nivel = altura if sinal in ativos else 0.0
            xs += [t0, t0 + dur]
            ys += [base + nivel, base + nivel]
            if sinal in ativos:
                ax.add_patch(Rectangle((t0, base), dur, altura, color=cor_sinal(sinal), alpha=0.16, lw=0, zorder=1))
        ax.plot(xs, ys, color=cor_sinal(sinal), lw=2.4, zorder=3, solid_joinstyle="miter")
        ax.axhline(base, color=CINZA_CLARO, lw=0.8, zorder=0.5)
        ax.text(-0.4, base + altura / 2, ROTULOS[sinal], ha="right", va="center", fontsize=10.5,
                color=AZUL, fontweight="bold" if sinal.endswith("VERMELHO") else "normal")
        ax.text(23.25, base + altura, "1", fontsize=7, color=CINZA, va="center")
        ax.text(23.25, base, "0", fontsize=7, color=CINZA, va="center")

    topo = n * passo - 0.2
    for (nome, dur, _), t0 in zip(ESTADOS, inicio):
        ax.text(t0 + dur / 2, topo + 0.25, f"{nome}\n{dur} s", ha="center", va="bottom", fontsize=10,
                color=AZUL, fontweight="bold")
    for m in marcos:
        ax.vlines(m, -0.55, n * passo - 0.2, color="#9AA3AF", lw=0.9, ls=(0, (4, 3)), zorder=0.6)

    ax.set_xlim(-0.2, 23.6)
    ax.set_ylim(-0.75, n * passo + 0.75)
    ax.set_xticks(marcos)
    ax.set_xticklabels([str(m) for m in marcos], fontsize=10.5, color=AZUL)
    ax.set_yticks([])
    for lado in ("top", "right", "left"):
        ax.spines[lado].set_visible(False)
    ax.spines["bottom"].set_color(AZUL)
    ax.spines["bottom"].set_position(("data", -0.55))
    ax.tick_params(axis="x", colors=AZUL, length=5)
    ax.set_xlabel("Tempo no ciclo (s)", color=AZUL, fontsize=10.5, labelpad=34)

    fig.suptitle("Diagrama de tempo — semáforo de cruzamento (ciclo nominal de 23 s)", x=0.015, ha="left",
                 fontsize=14.5, color=AZUL, fontweight="bold", y=0.975)
    fig.text(0.015, 0.905,
             "Nível alto = LED aceso. Faixas rosadas: vermelho simultâneo (E3: 12–13 s; E6: 22–23 s). "
             "Após 23 s o ciclo retorna a E1. Na partida há 1 s extra de vermelho total antes de E1 (não incluído).",
             fontsize=9.5, color=CINZA, ha="left")
    fig.subplots_adjust(left=0.17, right=0.975, top=0.80, bottom=0.12)

    SAIDA.mkdir(exist_ok=True)
    fig.savefig(SAIDA / "diagrama-tempo.png", dpi=220, facecolor="white")
    fig.savefig(SAIDA / "diagrama-tempo.svg", facecolor="white")
    print("ok:", SAIDA / "diagrama-tempo.png")


if __name__ == "__main__":
    main()
