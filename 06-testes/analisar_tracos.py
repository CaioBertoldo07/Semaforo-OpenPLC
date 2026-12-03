"""Análise dos traços de execução do Ladder compilado (simulador WASM oficial do OpenPLC Editor v4.4.0).

Uso:  python 06-testes/analisar_tracos.py
Entrada: 06-testes/tracos/traco-*.json (gravados por ferramentas/editor-openplc/simular-semaforo.test.ts)
Saída:   06-testes/resultados-simulacao.json e
         02-diagramas/diagrama-tempo-medido.png (um ciclo medido)

Cada amostra é uma leitura atômica do depurador (Modbus RTU) com o valor de ESTADO, dos bits de decodificação
ST_E0..ST_E6, de ESTADO_INVALIDO e das seis saídas %QX0.0..%QX0.5, além do tempo simulado.
"""
from __future__ import annotations

import json
import statistics
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

RAIZ = Path(__file__).resolve().parents[1]
TRACOS = RAIZ / "06-testes" / "tracos"
SAIDAS = ["A_VERMELHO", "A_AMARELO", "A_VERDE", "B_VERMELHO", "B_AMARELO", "B_VERDE"]
NOMINAL_MS = {0: 1000, 1: 10000, 2: 2000, 3: 1000, 4: 7000, 5: 2000, 6: 1000}
# Saídas esperadas por estado decodificado (ST_En) — tabela da especificação
ESPERADO = {
    0: {"A_VERMELHO", "B_VERMELHO"},
    1: {"A_VERDE", "B_VERMELHO"},
    2: {"A_AMARELO", "B_VERMELHO"},
    3: {"A_VERMELHO", "B_VERMELHO"},
    4: {"A_VERMELHO", "B_VERDE"},
    5: {"A_VERMELHO", "B_AMARELO"},
    6: {"A_VERMELHO", "B_VERMELHO"},
    None: {"A_VERMELHO", "B_VERMELHO"},  # nenhum ST ativo (estado inválido): vermelho nas duas ruas
}


def carregar(nome: str) -> dict:
    return json.loads((TRACOS / nome).read_text(encoding="utf-8"))


def estado_decodificado(s: dict):
    ativos = [i for i, v in enumerate(s["ST"]) if v]
    return ativos[0] if len(ativos) == 1 else (None if not ativos else tuple(ativos))


def invariantes(amostras: list[dict]) -> dict:
    """Verifica as regras de segurança em todas as amostras com o CLP em execução."""
    falhas = {
        "verdes_simultaneos": 0,
        "verde_ou_amarelo_nas_duas_ruas": 0,
        "rua_A_sem_exatamente_um_sinal": 0,
        "rua_B_sem_exatamente_um_sinal": 0,
        "saidas_diferentes_da_tabela": 0,
        "mais_de_um_ST_ativo": 0,
    }
    n = 0
    for s in amostras:
        if not s.get("running", True):
            continue
        n += 1
        a_lib = s["A_VERDE"] or s["A_AMARELO"]
        b_lib = s["B_VERDE"] or s["B_AMARELO"]
        if s["A_VERDE"] and s["B_VERDE"]:
            falhas["verdes_simultaneos"] += 1
        if a_lib and b_lib:
            falhas["verde_ou_amarelo_nas_duas_ruas"] += 1
        if s["A_VERMELHO"] + s["A_AMARELO"] + s["A_VERDE"] != 1:
            falhas["rua_A_sem_exatamente_um_sinal"] += 1
        if s["B_VERMELHO"] + s["B_AMARELO"] + s["B_VERDE"] != 1:
            falhas["rua_B_sem_exatamente_um_sinal"] += 1
        e = estado_decodificado(s)
        if isinstance(e, tuple):
            falhas["mais_de_um_ST_ativo"] += 1
        else:
            ativos = {k for k in SAIDAS if s[k]}
            if ativos != ESPERADO[e]:
                falhas["saidas_diferentes_da_tabela"] += 1
    return {"amostras_verificadas": n, "falhas": falhas, "aprovado": all(v == 0 for v in falhas.values())}


def segmentos(amostras: list[dict]) -> list[dict]:
    """Segmentos de estado decodificado (ST_En), que é o estado efetivamente aplicado às saídas."""
    segs: list[dict] = []
    for s in amostras:
        if not s.get("running", True):
            continue
        e = estado_decodificado(s)
        if segs and segs[-1]["estado"] == e:
            segs[-1]["fim_ms"] = s["t_ms"]
            segs[-1]["n"] += 1
        else:
            if segs:
                segs[-1]["fim_ms"] = s["t_ms"]
            segs.append({"estado": e, "inicio_ms": s["t_ms"], "fim_ms": s["t_ms"], "n": 1})
    for a, b in zip(segs, segs[1:]):
        a["duracao_ms"] = round(b["inicio_ms"] - a["inicio_ms"], 3)
    return segs


def resolucao(amostras: list[dict]) -> dict:
    dts = [b["t_ms"] - a["t_ms"] for a, b in zip(amostras, amostras[1:])]
    return {"mediana_ms": statistics.median(dts), "max_ms": max(dts), "min_ms": min(dts)}


def analisar_A() -> dict:
    d = carregar("traco-A-partida-4-ciclos.json")
    am = d["samples"]
    segs = segmentos(am)
    res = {"periodo_varredura_ms": d["scanPeriodUs"] / 1000, "amostras": len(am), "resolucao": resolucao(am),
           "invariantes": invariantes(am)}
    primeira = am[0]
    res["partida"] = {
        "primeira_amostra_ms": primeira["t_ms"],
        "estado_inicial": estado_decodificado(primeira),
        "saidas_iniciais": {k: primeira[k] for k in SAIDAS},
        "duracao_vermelho_total_partida_ms": segs[0].get("duracao_ms"),
    }
    completos = [s for s in segs if "duracao_ms" in s]
    por_estado: dict[int, list[float]] = {}
    for s in completos[1:]:  # ignora o segmento de partida (E0), avaliado à parte
        por_estado.setdefault(s["estado"], []).append(s["duracao_ms"])
    res["duracoes_por_estado_ms"] = {
        f"E{e}": {"nominal": NOMINAL_MS[e], "medidas": v, "desvio_max": round(max(abs(x - NOMINAL_MS[e]) for x in v), 3)}
        for e, v in sorted(por_estado.items())
    }
    entradas_e1 = [s["inicio_ms"] for s in segs if s["estado"] == 1]
    ciclos = [round(b - a, 3) for a, b in zip(entradas_e1, entradas_e1[1:])]
    res["ciclos_completos_ms"] = ciclos
    res["sequencia_estados"] = [s["estado"] for s in segs]
    seq_ok = all(
        (b["estado"] == (a["estado"] % 6) + 1) if a["estado"] else b["estado"] == 1
        for a, b in zip(segs, segs[1:])
    )
    res["sequencia_correta"] = seq_ok
    # intervalos de vermelho simultâneo dentro do ciclo (E3 e E6)
    res["vermelho_simultaneo_ms"] = {
        "E3": por_estado.get(3, []),
        "E6": por_estado.get(6, []),
    }
    res["_segmentos"] = segs
    return res


def analisar_B() -> dict:
    d = carregar("traco-B-estados-invalidos.json")
    am, ev = d["samples"], d["events"]
    res = {"amostras": len(am), "resolucao": resolucao(am), "invariantes": invariantes(am), "injecoes": []}
    for i in range(0, len(ev), 2):
        f, u = ev[i], ev[i + 1]
        durante = [s for s in am if f["t_ms"] < s["t_ms"] <= u["t_ms"]]
        # descarta a primeira varredura após o forçamento (o valor só é lido no início da varredura seguinte)
        durante_estavel = [s for s in durante if s["t_ms"] > f["t_ms"] + 2 * d["scanPeriodUs"] / 1000]
        depois = [s for s in am if s["t_ms"] > u["t_ms"]]
        t_zero = next((s["t_ms"] for s in depois if s["ESTADO"] == 0 and s["ST"][0]), None)
        t_e1 = next((s["t_ms"] for s in depois if t_zero and s["t_ms"] > t_zero and s["ST"][1]), None)
        res["injecoes"].append({
            "acao": f["acao"],
            "amostras_durante_forcamento": len(durante_estavel),
            "estado_invalido_sinalizado": bool(durante_estavel) and all(s["ESTADO_INVALIDO"] for s in durante_estavel),
            "vermelho_nas_duas_ruas_durante": bool(durante_estavel) and all(
                {k for k in SAIDAS if s[k]} == {"A_VERMELHO", "B_VERMELHO"} for s in durante_estavel),
            "recuperacao_para_E0_apos_liberar_ms": round(t_zero - u["t_ms"], 3) if t_zero else None,
            "retorno_a_E1_apos_E0_ms": round(t_e1 - t_zero, 3) if (t_zero and t_e1) else None,
        })
    res["sequencia_estados"] = [s["estado"] for s in segmentos(am)]
    return res


def analisar_C() -> dict:
    d = carregar("traco-C-stop-run.json")
    am, ev = d["samples"], d["events"]
    t_stop = next(e["t_ms"] for e in ev if e["acao"] == "STOP")
    t_run = next(e["t_ms"] for e in ev if e["acao"] == "RUN confirmado")
    parado = [s for s in am if not s["running"] and s["t_ms"] > t_stop]
    apos = [s for s in am if s["running"] and s["t_ms"] >= t_run]
    segs = segmentos(apos)
    p2 = d["segundaPartida"]
    segs2 = segmentos(p2)
    return {
        "invariantes_em_execucao": invariantes(am),
        "estado_antes_do_stop": estado_decodificado([s for s in am if s["t_ms"] <= t_stop][-1]),
        "saidas_com_clp_parado": sorted({tuple(s[k] for k in SAIDAS) for s in parado}),
        "estado_com_clp_parado": sorted({s["ESTADO"] for s in parado}),
        "apos_run": {
            "primeiro_estado": segs[0]["estado"] if segs else None,
            "duracao_E0_ms": segs[0].get("duracao_ms") if segs else None,
            "sequencia": [s["estado"] for s in segs],
        },
        "segunda_partida_a_frio": {
            "primeiro_estado": segs2[0]["estado"],
            "saidas_iniciais": {k: p2[0][k] for k in SAIDAS},
            "duracao_E0_ms": segs2[0].get("duracao_ms"),
            "invariantes": invariantes(p2),
        },
    }


def grafico_medido(res_a: dict) -> None:
    d = carregar("traco-A-partida-4-ciclos.json")
    am = d["samples"]
    segs = res_a["_segmentos"]
    e1 = [s["inicio_ms"] for s in segs if s["estado"] == 1]
    t0, t1 = e1[1], e1[2]  # segundo ciclo completo
    janela = [s for s in am if t0 - 300 <= s["t_ms"] <= t1 + 300]
    ordem = ["A_VERDE", "A_AMARELO", "A_VERMELHO", "B_VERDE", "B_AMARELO", "B_VERMELHO"]
    cores = {"VERDE": "#1B7F3B", "AMARELO": "#C99700", "VERMELHO": "#C0392B"}
    fig, ax = plt.subplots(figsize=(13, 5.2))
    for k, nome in enumerate(ordem):
        base = (len(ordem) - 1 - k) * 1.0
        xs = [(s["t_ms"] - t0) / 1000 for s in janela]
        ys = [base + 0.62 * s[nome] for s in janela]
        ax.step(xs, ys, where="post", color=cores[nome.split("_")[1]], lw=2)
        ax.text(-0.5, base + 0.3, nome, ha="right", va="center", fontsize=10, color="#14284B")
    for m in [0, 10, 12, 13, 20, 22, 23]:
        ax.axvline(m, color="#9AA3AF", lw=0.8, ls=(0, (4, 3)))
    ax.set_xlim(-0.3, (t1 - t0) / 1000 + 0.3)
    ax.set_yticks([])
    for lado in ("top", "right", "left"):
        ax.spines[lado].set_visible(False)
    ax.set_xticks([0, 10, 12, 13, 20, 22, 23])
    ax.set_xlabel("Tempo desde a entrada em E1 (s) — 2º ciclo completo do traço A", color="#14284B")
    ax.set_title("Saídas %QX0.0–%QX0.5 medidas no programa Ladder compilado (simulador WASM do OpenPLC)",
                 loc="left", color="#14284B", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.13, right=0.98, top=0.88, bottom=0.14)
    fig.savefig(RAIZ / "02-diagramas" / "diagrama-tempo-medido.png", dpi=200, facecolor="white")


def main() -> None:
    a = analisar_A()
    b = analisar_B()
    c = analisar_C()
    grafico_medido(a)
    a_sem_seg = {k: v for k, v in a.items() if k != "_segmentos"}
    out = {"A_partida_e_ciclos": a_sem_seg, "B_estados_invalidos": b, "C_stop_run_e_nova_partida": c}
    (RAIZ / "06-testes" / "resultados-simulacao.json").write_text(json.dumps(out, indent=2, ensure_ascii=False),
                                                                  encoding="utf-8")
    print(json.dumps(out, indent=2, ensure_ascii=False)[:6000])


if __name__ == "__main__":
    main()
