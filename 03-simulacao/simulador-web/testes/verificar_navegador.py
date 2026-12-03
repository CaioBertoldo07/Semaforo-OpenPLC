"""Verificação do simulador web num navegador real (Chrome via Playwright).

Uso:  python 03-simulacao/simulador-web/testes/verificar_navegador.py [pasta_capturas]
Requer: pip install playwright  (usa o Google Chrome instalado: channel="chrome")

Verifica: carregamento sem erros de console; lâmpadas do cruzamento, LEDs e bits de E/S coerentes com
a tabela de estados em todos os estados; indicador de segurança; injeção de estado inválido; botões
iniciar/pausar/reiniciar; e gera capturas em 3 larguras de tela.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
PAGINA = (AQUI.parent / "index.html").as_uri()
SAIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI / "capturas"
SAIDA.mkdir(parents=True, exist_ok=True)

ESPERADO = {
    0: {"A_VERMELHO", "B_VERMELHO"},
    1: {"A_VERDE", "B_VERMELHO"},
    2: {"A_AMARELO", "B_VERMELHO"},
    3: {"A_VERMELHO", "B_VERMELHO"},
    4: {"A_VERMELHO", "B_VERDE"},
    5: {"A_VERMELHO", "B_AMARELO"},
    6: {"A_VERMELHO", "B_VERMELHO"},
}
LER_DOM = """() => {
  const r = {};
  document.querySelectorAll('[data-lampada]').forEach(g => r['lamp_' + g.dataset.lampada] = g.getAttribute('data-aceso') === 'true');
  document.querySelectorAll('[data-saida]').forEach(g => r['led_' + g.dataset.saida] = g.getAttribute('data-aceso') === 'true');
  document.querySelectorAll('[data-bit]').forEach(g => r['bit_' + g.dataset.bit] = g.textContent === '1');
  r.estadoId = document.getElementById('estado-id').textContent;
  r.seguranca = document.getElementById('seguranca').dataset.ok;
  r.linhaAtiva = [...document.querySelectorAll('#tabela-estados tbody tr')].filter(t => t.dataset.ativo === 'true').map(t => t.dataset.estado);
  r.estado = window.__semaforo.maquina.estado;
  return r;
}"""


def acesas(dom, prefixo):
    return {k[len(prefixo):] for k, v in dom.items() if k.startswith(prefixo) and v is True}


def main() -> int:
    falhas, verificacoes = [], 0
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome")
        pag = nav.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        erros = []
        pag.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
        pag.on("pageerror", lambda e: erros.append(str(e)))
        pag.goto(PAGINA)
        pag.wait_for_timeout(300)
        pag.wait_for_timeout(350)
        pag.screenshot(path=str(SAIDA / "01-inicial-1440.png"), full_page=True)

        # Percorre 1 s de partida + 2 ciclos em passos de 50 ms pelo gancho de teste
        vistos = set()
        for _ in range((1000 + 2 * 23000) // 50):
            dom = pag.evaluate(LER_DOM)
            e = dom["estado"]
            vistos.add(e)
            for pref in ("lamp_", "led_", "bit_"):
                verificacoes += 1
                if acesas(dom, pref) != ESPERADO[e]:
                    falhas.append(f"estado {e}: {pref} {sorted(acesas(dom, pref))}")
            verificacoes += 2
            if dom["seguranca"] != "true":
                falhas.append(f"estado {e}: indicador de segurança != OK")
            if dom["linhaAtiva"] != [str(e)]:
                falhas.append(f"estado {e}: linha ativa {dom['linhaAtiva']}")
            pag.evaluate("() => window.__semaforo.avancar(50)")
        if vistos != set(range(7)):
            falhas.append(f"estados visitados {sorted(vistos)}")

        # Captura em E4 (Rua B verde) para documentação
        pag.evaluate("() => { const m = window.__semaforo.maquina; m.reiniciar(); window.__semaforo.avancar(1000 + 15500); }")
        pag.wait_for_timeout(350)
        pag.screenshot(path=str(SAIDA / "02-estado-E4-1440.png"), full_page=True)
        pag.evaluate("() => { const m = window.__semaforo.maquina; m.reiniciar(); window.__semaforo.avancar(1000 + 6200); }")
        pag.wait_for_timeout(350)
        pag.screenshot(path=str(SAIDA / "03-estado-E1-1440.png"), full_page=False)

        # Injeção de estado inválido com a simulação pausada: vermelho total e alarme
        pag.click("#btn-invalido")
        dom = pag.evaluate(LER_DOM)
        verificacoes += 3
        if acesas(dom, "lamp_") != {"A_VERMELHO", "B_VERMELHO"}:
            falhas.append(f"inválido: lâmpadas {acesas(dom, 'lamp_')}")
        if pag.is_hidden("#alarme"):
            falhas.append("inválido: alarme não exibido")
        if dom["seguranca"] != "true":
            falhas.append("inválido: saídas inseguras")
        pag.wait_for_timeout(350)
        pag.screenshot(path=str(SAIDA / "04-estado-invalido-1440.png"), full_page=False)
        pag.evaluate("() => window.__semaforo.avancar(20)")
        verificacoes += 1
        if pag.evaluate("() => window.__semaforo.maquina.estado") != 0:
            falhas.append("inválido: não retornou a E0")

        # Botões reais (tempo real): iniciar, aguardar, pausar, reiniciar
        pag.click("#btn-reiniciar")
        pag.click("#btn-iniciar")
        pag.wait_for_timeout(1600)
        st = pag.evaluate("() => window.__semaforo.estado()")
        verificacoes += 2
        if not st["rodando"]:
            falhas.append("iniciar: não está rodando")
        if st["estado"] != 1:
            falhas.append(f"iniciar: após 1,6 s esperado E1, obtido {st['estado']}")
        pag.click("#btn-pausar")
        t1 = pag.evaluate("() => window.__semaforo.maquina.tempoTotal")
        pag.wait_for_timeout(500)
        t2 = pag.evaluate("() => window.__semaforo.maquina.tempoTotal")
        verificacoes += 1
        if t1 != t2:
            falhas.append("pausar: tempo continuou avançando")
        pag.click("#btn-reiniciar")
        verificacoes += 1
        if pag.evaluate("() => window.__semaforo.maquina.estado") != 0:
            falhas.append("reiniciar: não voltou a E0")

        # Responsividade: sem rolagem horizontal da página
        for largura, nome in ((1024, "05-tablet-1024.png"), (390, "06-celular-390.png")):
            pag.set_viewport_size({"width": largura, "height": 900})
            pag.evaluate("() => { const m = window.__semaforo.maquina; m.reiniciar(); window.__semaforo.avancar(1000 + 10800); }")
            pag.wait_for_timeout(150)
            larg_doc = pag.evaluate("() => document.documentElement.scrollWidth")
            verificacoes += 1
            if larg_doc > largura:
                falhas.append(f"{largura}px: rolagem horizontal ({larg_doc}px)")
            pag.wait_for_timeout(350)
            pag.screenshot(path=str(SAIDA / nome), full_page=True)

        verificacoes += 1
        if erros:
            falhas.append(f"erros de console: {erros}")
        nav.close()

    resultado = {"verificacoes": verificacoes, "falhas": falhas, "aprovado": not falhas}
    print(json.dumps(resultado, ensure_ascii=False, indent=2))
    (SAIDA / "resultado.json").write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if not falhas else 1


if __name__ == "__main__":
    sys.exit(main())
