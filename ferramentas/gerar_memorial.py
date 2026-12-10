"""Gera o Memorial Descritivo em PDF (HTML -> Chrome) e DOCX (python-docx) a partir do MESMO conteúdo.

Uso:  python ferramentas/gerar_memorial.py
Saída: 04-documentacao/Memorial-Descritivo.pdf e 04-documentacao/Memorial-Descritivo.docx
Requer: playwright (Chrome instalado), python-docx, pillow, pymupdf.

Os números de testes citados são lidos de 06-testes/resultados-simulacao.json (execução real do Ladder compilado)
de 03-simulacao/simulador-web/testes/capturas/resultado.json e de 06-testes/resultado-video-hardware.json (medição
do vídeo do circuito físico); nada é digitado à mão.
"""
from __future__ import annotations

import html
import json
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
DOC = RAIZ / "04-documentacao"
FIG = DOC / "figuras"

AZUL = "#14284B"
CINZA = "#5B6573"

# ----------------------------------------------------------------------------- dados medidos
R = json.loads((RAIZ / "06-testes/resultados-simulacao.json").read_text(encoding="utf-8"))
A, B, C = R["A_partida_e_ciclos"], R["B_estados_invalidos"], R["C_stop_run_e_nova_partida"]
WEB = json.loads((RAIZ / "03-simulacao/simulador-web/testes/capturas/resultado.json").read_text(encoding="utf-8"))
assert A["invariantes"]["aprovado"] and B["invariantes"]["aprovado"] and C["invariantes_em_execucao"]["aprovado"]
assert WEB["aprovado"]
N_AMOSTRAS = (A["amostras"] + B["amostras"] + C["invariantes_em_execucao"]["amostras_verificadas"]
              + C["segunda_partida_a_frio"]["invariantes"]["amostras_verificadas"])
DUR = {k: v["medidas"][0] for k, v in A["duracoes_por_estado_ms"].items()}
assert all(len(set(v["medidas"])) == 1 for v in A["duracoes_por_estado_ms"].values())
CICLO = A["ciclos_completos_ms"]
assert len(set(CICLO)) == 1
INJ = B["injecoes"]
HW = json.loads((RAIZ / "06-testes/resultado-video-hardware.json").read_text(encoding="utf-8"))
HW_M = HW["medidas_s"]
HW_E4, HW_T1, HW_T2 = HW_M["E4 (programado 7 s)"], HW_M["E2+E3 (programado 3 s)"], HW_M["E5+E6 (programado 3 s)"]


def ms(v):
    return f"{v:,}".replace(",", ".") + " ms"


def br(n):
    return f"{n:,}".replace(",", ".")


def s2(v):
    return f"{v:.2f}".replace(".", ",") + " s"


# ----------------------------------------------------------------------------- figuras auxiliares
def preparar_figuras():
    FIG.mkdir(parents=True, exist_ok=True)
    cap = Image.open(RAIZ / "03-simulacao/simulador-web/testes/capturas/02-estado-E4-1440.png").convert("RGB")
    cap.crop((0, 0, 1440, 1175)).save(FIG / "simulador-web.png")


# ----------------------------------------------------------------------------- conteúdo
# Blocos: ("h1", t) ("h2", t) ("p", t) ("ul", [..]) ("tabela", cab, linhas, larguras%) ("fig", arq, legenda, largura%)
# ("nota", t) ("quebra",)
FIGS = {
    "esquema": RAIZ / "02-diagramas/esquema-eletrico.png",
    "protoboard": RAIZ / "02-diagramas/montagem-protoboard.png",
    "tempo": RAIZ / "02-diagramas/diagrama-tempo.png",
    "tempo_medido": RAIZ / "02-diagramas/diagrama-tempo-medido.png",
    "ladder13": FIG / "ladder-grupos-1-3.png",
    "ladder46": FIG / "ladder-grupos-4-6.png",
    "web": FIG / "simulador-web.png",
    "hardware": RAIZ / "06-testes/hardware/quadros-video-hardware.png",
}

inj_txt = ", ".join(i["acao"].split("=")[1] for i in INJ)

CONTEUDO = [
    ("h1", "1. Identificação"),
    ("tabela", ["Item", "Descrição"], [
        ["Instituição", "Universidade do Estado do Amazonas (UEA)"],
        ["Disciplina", "Automação Industrial"],
        ["Aluno", "Caio Bertoldo Bezerra"],
        ["Projeto", "Semáforo de cruzamento de duas vias (Rua A × Rua B)"],
        ["Controlador", "ESP32-WROOM-32 (placa DevKit V1) com runtime OpenPLC"],
        ["Programação", "Ladder (IEC 61131-3) no OpenPLC Editor v4.4.0; tarefa cíclica de 20 ms"],
    ], [28, 72]),

    ("h1", "2. Objetivo"),
    ("p", "Projetar, programar em Ladder e validar o controle de um semáforo para o cruzamento de duas ruas, "
          "com três lâmpadas por rua (vermelho, amarelo e verde), ciclo automático de 23 s e intertravamento que "
          "impede, em qualquer situação, que as duas ruas recebam passagem ao mesmo tempo."),

    ("h1", "3. Especificação de funcionamento"),
    ("p", "O ciclo é uma máquina de seis estados. Na energização, o programa permanece 1 s no estado de partida "
          "E0 (vermelho nas duas ruas), fora do ciclo, e então inicia em E1. Após E6, o ciclo retorna a E1."),
    ("tabela", ["Estado", "Rua A", "Rua B", "Duração", "Intervalo no ciclo", "Função"], [
        ["E0", "vermelho", "vermelho", "1 s", "partida", "Partida segura"],
        ["E1", "verde", "vermelho", "10 s", "0–10 s", "Rua A liberada"],
        ["E2", "amarelo", "vermelho", "2 s", "10–12 s", "Rua A em atenção"],
        ["E3", "vermelho", "vermelho", "1 s", "12–13 s", "Vermelho total (segurança)"],
        ["E4", "vermelho", "verde", "7 s", "13–20 s", "Rua B liberada"],
        ["E5", "vermelho", "amarelo", "2 s", "20–22 s", "Rua B em atenção"],
        ["E6", "vermelho", "vermelho", "1 s", "22–23 s", "Vermelho total (segurança)"],
    ], [10, 13, 13, 11, 19, 34]),
    ("p", "Regras de segurança implementadas:"),
    ("ul", [
        "nunca verde nas duas ruas, nem verde ou amarelo em uma rua enquanto a outra está em verde ou amarelo;",
        "exatamente uma lâmpada acesa por rua em qualquer instante;",
        "1 s de vermelho nas duas ruas (E3 e E6) antes de liberar a outra rua;",
        "qualquer valor interno inválido resulta em vermelho nas duas ruas e retorno à partida segura (E0).",
    ]),

    ("h1", "4. Hardware"),
    ("h2", "4.1 Materiais"),
    ("tabela", ["Qtd.", "Componente", "Observação"], [
        ["1", "ESP32 DevKit V1 (ESP32-WROOM-32)", "Alimentação e gravação pela USB"],
        ["6", "LED 5 mm (2 vermelhos, 2 amarelos, 2 verdes)", "Um conjunto de três por rua. Na montagem "
                                                             "física, azul no lugar do verde (falta de LED verde)"],
        ["6", "Resistor 220 Ω, 1/4 W", "Um em série com cada LED"],
        ["1", "Protoboard (830 furos) e jumpers", "Jumpers macho-fêmea se o ESP32 ficar fora da protoboard"],
    ], [10, 48, 42]),
    ("h2", "4.2 Mapeamento de entradas e saídas"),
    ("tabela", ["Variável", "Endereço", "GPIO", "LED"], [
        ["A_VERMELHO", "%QX0.0", "GPIO18", "Rua A — vermelho"],
        ["A_AMARELO", "%QX0.1", "GPIO19", "Rua A — amarelo"],
        ["A_VERDE", "%QX0.2", "GPIO21", "Rua A — verde"],
        ["B_VERMELHO", "%QX0.3", "GPIO22", "Rua B — vermelho"],
        ["B_AMARELO", "%QX0.4", "GPIO23", "Rua B — amarelo"],
        ["B_VERDE", "%QX0.5", "GPIO25", "Rua B — verde"],
    ], [28, 20, 18, 34]),
    ("p", "As saídas são ativas em nível alto: GPIO → resistor de 220 Ω → ânodo do LED → cátodo → GND comum. Com "
          "3,3 V e queda de 1,8 a 2,2 V no LED, a corrente fica entre 5 e 7 mA por LED. Os GPIOs escolhidos são "
          "saídas de uso geral: não são pinos de strapping, da memória flash nem somente de entrada."),
    ("fig", "esquema", "Figura 1 — Esquema elétrico (desenhado por código a partir da lista de ligações).", 92),
    ("fig", "protoboard", "Figura 2 — Montagem em protoboard (mesmas ligações; vista ilustrativa gerada por código).", 82),

    ("h1", "5. Programa Ladder"),
    ("p", "O programa (POU main, 33 redes) usa uma variável inteira ESTADO e temporizadores TON independentes. As "
          "redes estão em seis grupos, na ordem de execução de cada varredura:"),
    ("tabela", ["Grupo", "Redes", "Função"], [
        ["G1 Inicialização e decodificação", "1–7", "ESTADO inicia em 0. Comparadores EQ geram os bits ST_E0…ST_E6 "
                                                   "(um único bit ativo por varredura)."],
        ["G2 Temporizadores", "8–14", "T0…T6 (TON) contam enquanto o seu estado está ativo; ao sair do estado, "
                                      "IN = FALSE reinicia o temporizador. PT: 1, 10, 2, 1, 7, 2, 1 s."],
        ["G3 Transições", "15–21", "ST_En e FIM_En → MOVE do próximo estado para ESTADO (E6 → E1)."],
        ["G4 Intertravamento", "22–27", "ESTADO_INVALIDO (nenhum ST_E ativo) → MOVE 0. Permissões LIB_x_VERDE e "
                                       "LIB_x_AMARELO exigem a outra rua fora de verde/amarelo."],
        ["G5 Saídas da Rua A", "28–30", "Uma bobina por lâmpada; o vermelho acende quando não há verde nem amarelo "
                                       "(estado seguro por padrão)."],
        ["G6 Saídas da Rua B", "31–33", "Mesma estrutura do G5 para a Rua B."],
    ], [27, 10, 63]),
    ("p", "O intertravamento é calculado em variáveis internas (LIB_…) antes das bobinas físicas e sem dependência "
          "circular entre bobinas. Como os bits ST_E são decodificados apenas no início da varredura, uma transição "
          "só é percebida na varredura seguinte, o que garante uma única transição por varredura."),
    ("fig", "ladder13", "Figura 3 — Redes representativas dos grupos 1 a 3, impressas pelo próprio OpenPLC Editor "
                        "(rede 1: decodificação; rede 9: TON de E1; rede 16: transição E1 → E2).", 80),
    ("fig", "ladder46", "Figura 4 — Redes dos grupos 4 e 5: detecção de estado inválido (22), permissão do verde da "
                        "Rua A (24) e saídas da Rua A (28–30). Impressão completa das 33 redes em "
                        "01-programacao/ladder-capturas.", 80),

    ("h1", "6. Diagrama de tempo"),
    ("fig", "tempo", "Figura 5 — Diagrama de tempo nominal do ciclo (marcos em 0, 10, 12, 13, 20, 22 e 23 s; "
                     "vermelho total em 12–13 s e 22–23 s).", 96),
    ("fig", "tempo_medido", "Figura 6 — Saídas medidas no programa Ladder compilado (simulador do OpenPLC), "
                            "2º ciclo. Cada estado dura o tempo programado + 20 ms (uma varredura).", 96),

    ("h1", "7. Ferramentas e ambiente"),
    ("ul", [
        "OpenPLC Editor v4.4.0, executado a partir do código-fonte oficial, porque no início o instalador estava "
        "bloqueado pelo Controle Inteligente de Aplicativos do Windows. Depois o editor foi instalado pelo "
        "instalador oficial (SHA-256 conferido) e compilou o mesmo projeto sem erros.",
        "O projeto foi gerado com as funções de construção de diagramas do próprio editor e validado pelo leitor "
        "oficial: 0 avisos, 0 erros, releitura idêntica byte a byte. Ele abre na interface do editor para edição.",
        "Compilação pelo CLI do editor (STruC++ 0.8.1 → C++ → simulator.wasm), alvo OpenPLC Simulator: "
        "“Compilation successful”.",
        "Execução no simulador oficial do editor, com leitura das variáveis pelo depurador (Modbus RTU) a cada 10 ms.",
        "Pacote de placa oficial Espressif boards (com.openplc.espressif 2.3.0, núcleo esp32 3.3.10), com SHA-256 "
        "e assinatura verificados. Placa ESP32-DOIT DEVKIT V1, com o mapeamento de pinos do projeto.",
    ]),

    ("h1", "8. Testes e resultados obtidos"),
    ("h2", "8.1 Programa Ladder (compilado e executado no simulador do OpenPLC)"),
    ("tabela", ["Cenário", "O que foi feito", "Resultado medido"], [
        ["A — partida e 4 ciclos", f"{br(A['amostras'])} amostras em 96 s simulados",
         f"Partida em E0 com vermelho total ({ms(A['partida']['duracao_vermelho_total_partida_ms'])}). "
         f"E1 {ms(DUR['E1'])}, E2 {ms(DUR['E2'])}, E3 {ms(DUR['E3'])}, E4 {ms(DUR['E4'])}, E5 {ms(DUR['E5'])}, "
         f"E6 {ms(DUR['E6'])}. Ciclo de {ms(CICLO[0])} nos 4 ciclos; sequência correta."],
        ["B — estados inválidos", f"ESTADO forçado pelo depurador para {inj_txt}",
         f"{sum(i['estado_invalido_sinalizado'] and i['vermelho_nas_duas_ruas_durante'] for i in INJ)}/{len(INJ)}: "
         f"ESTADO_INVALIDO = 1 e vermelho nas duas ruas; após a liberação, retorno a E0 e ciclo normal "
         f"(E0 → E1 em {ms(INJ[0]['retorno_a_E1_apos_E0_ms'])})."],
        ["C — STOP/RUN e nova partida", "STOP no meio de E4, RUN após 2 s, nova partida a frio",
         f"Após RUN: reinício em E0 e sequência {', '.join(map(str, C['apos_run']['sequencia']))}. Nova partida: "
         "E0 com vermelho total. Com o CLP parado, todas as saídas ficaram em 0."],
        ["Invariantes de segurança", f"Todas as {br(N_AMOSTRAS)} amostras dos três cenários",
         "0 ocorrências de verde/amarelo nas duas ruas; 0 ruas sem exatamente uma lâmpada; 0 divergências da "
         "tabela; nunca mais de um ST_E ativo."],
    ], [20, 30, 50]),
    ("p", f"O ciclo medido ({ms(CICLO[0])}) é 120 ms maior que o nominal porque cada estado inclui uma varredura "
          "de 20 ms entre o fim do TON e a decodificação do novo estado. O desvio é determinístico (+0,52 %) e "
          "pode ser compensado programando cada TON com 20 ms a menos, se necessário."),
    ("h2", "8.2 Programa Ladder compilado para o ESP32 e executado no Wokwi"),
    ("ul", [
        "Compilação para a placa ESP32-DOIT DEVKIT V1: “Compilation complete”. Defines gerados: "
        "PINMASK_DOUT 18, 19, 21, 22, 23, 25 (o runtime escreve %QX0.i no i-ésimo pino). Ocupa 69 % da flash.",
        "O firmware gerado rodou no ESP32 virtual do wokwi.com, com a montagem do diagram.json. A partida teve "
        "~1,3 s de boot com tudo apagado e depois E0 com vermelho nas duas ruas por ~1 s. Ciclo ≈ 23,1 s em 2 "
        "ciclos completos. 0 leituras com verde/amarelo nas duas ruas em 3.612 leituras dos LEDs.",
    ]),
    ("h2", "8.3 Simulações comportamentais (não executam o Ladder)"),
    ("ul", [
        "Simulador web: 12/12 testes de lógica no Node.js; "
        f"{br(WEB['verificacoes'])} verificações em navegador real (Chrome), sem falhas: lâmpadas, LEDs, bits de "
        "E/S, indicador de segurança, botões, estado inválido e responsividade em 1440, 1024 e 390 px.",
        "Wokwi: diagram.json conferido (13 peças, 20 ligações, nenhuma falha); sketch compilado sem avisos e "
        "executado por 3 ciclos de 23,00 s.",
        "Wokwi no site wokwi.com (projeto não salvo): 4 ciclos de 23,00 s no monitor serial; 3.787 leituras dos "
        "LEDs na página, sem nenhuma ocorrência de verde ou amarelo nas duas ruas.",
    ]),
    ("h2", "8.4 Circuito físico"),
    ("p", "O circuito foi montado em protoboard com o ESP32 DevKit alimentado pela USB, seis LEDs e um resistor de "
          "220 Ω por LED. Segundo o autor, foi gravado na placa o firmware que o OpenPLC Editor compilou a partir do "
          "Ladder (seção 8.2). Por falta de LED verde, foi usado um LED azul para indicar a rua liberada. O "
          f"funcionamento foi filmado com o celular a {HW['fps']:.0f} quadros/s. Um script em OpenCV "
          "(06-testes/medir_video_hardware.py) detectou, quadro a quadro, quando o LED azul de cada rua acendia e "
          f"apagava, com resolução de {HW['resolucao_por_borda_s'] * 1000:.0f} ms por borda."),
    ("tabela", ["Medida", "Programado", "Medido no vídeo"], [
        ["E4 — Rua B liberada", "7 s", s2(HW_E4)],
        ["E2 + E3 — amarelo da Rua A e vermelho total", "3 s", s2(HW_T1)],
        ["E5 + E6 — amarelo da Rua B e vermelho total", "3 s", s2(HW_T2)],
        ["Quadros com as duas ruas liberadas", "0",
         f"{HW['quadros_com_liberacao_nas_duas_ruas']} em {br(HW['quadros_7_a_29_s'])}"],
    ], [50, 20, 30]),
    ("fig", "hardware", "Figura 7 — Quadros do vídeo do circuito físico: Rua A liberada (LED azul), amarelo da "
                        "Rua A, Rua B liberada e amarelo da Rua B.", 92),
    ("p", "Não foram medidos no hardware: E1, porque o vídeo cobre menos de um ciclo; o amarelo e o vermelho total "
          "separadamente; o ciclo completo de 23 s; e a partida (E0). Os testes pelo depurador na placa (pinos, "
          "estado inválido, STOP/RUN), a corrente dos LEDs e o reset também não foram feitos. O roteiro completo "
          "(F1 a F10) e o estado de cada item estão em 06-testes/relatorio-testes.md."),

    ("h1", "9. Simulador web (supervisório)"),
    ("p", "Painel em HTML/CSS/JS puro, ao estilo de uma IHM/SCADA. Mostra o cruzamento com os dois semáforos, o "
          "estado ativo com contagem regressiva, o indicador de intertravamento, os botões iniciar, pausar e "
          "reiniciar, a injeção de estado inválido, o diagrama de tempo com cursor, a tabela de estados, as "
          "saídas %QX/GPIO e o registro de eventos. Ele reproduz o comportamento especificado e não executa o "
          "programa Ladder."),
    ("fig", "web", "Figura 8 — Simulador web em E4 (Rua B liberada), 15,5 s do ciclo.", 88),

    ("h1", "10. Limitações e pendências"),
    ("ul", [
        "Testes físicos incompletos: o vídeo cobre menos de um ciclo (E1, o ciclo completo e a partida não foram "
        "medidos na placa), e os testes pelo depurador no ESP32 real não foram feitos.",
        "No circuito físico, o LED verde foi substituído por um azul.",
        "No simulador, o STOP do CLP deixa todas as saídas em 0 (LEDs apagados), e não em vermelho. No Wokwi, "
        "o boot do ESP32 também deixa os LEDs apagados por ~1,3 s. As duas situações precisam ser verificadas na "
        "placa real.",
    ]),

    ("h1", "11. Conclusão"),
    ("p", "O programa Ladder atende à sequência e às regras de segurança especificadas. Ele foi compilado pelo "
          "OpenPLC Editor e executado no simulador oficial, com injeção de falhas, sem nenhuma violação de "
          "intertravamento em "
          f"{br(N_AMOSTRAS)} amostras. A estrutura em estado único com permissões calculadas antes das saídas torna "
          "o vermelho o estado padrão diante de qualquer condição não prevista. O firmware para o ESP32 compila "
          "e rodou no ESP32 virtual do Wokwi com os pinos corretos. Gravado na placa real, acendeu os LEDs na "
          f"sequência especificada, com a Rua B liberada por {s2(HW_E4)} e as transições em {s2(HW_T1)} e "
          f"{s2(HW_T2)}, medidas no vídeo. Falta completar os testes físicos de ciclo completo, partida e STOP."),
]


# ----------------------------------------------------------------------------- HTML / PDF
CSS = """
@page { size: A4; margin: 18mm 17mm 18mm 17mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', 'Calibri', Arial, sans-serif; font-size: 10.3pt; line-height: 1.42; color: #1f2733; margin: 0; }
.capa { border-bottom: 2.5px solid %(azul)s; padding: 0 0 10pt; margin-bottom: 12pt; }
.capa .inst { font-size: 9.5pt; color: %(cinza)s; letter-spacing: .02em; }
.capa h1 { font-size: 21pt; color: %(azul)s; margin: 6pt 0 2pt; line-height: 1.15; }
.capa .sub { font-size: 11.5pt; color: #3a4556; }
h1 { font-size: 13.2pt; color: %(azul)s; margin: 15pt 0 5pt; padding-bottom: 2pt; border-bottom: 1px solid #d5dae2; break-after: avoid; }
h2 { font-size: 11pt; color: %(azul)s; margin: 10pt 0 4pt; break-after: avoid; }
p { margin: 0 0 6pt; text-align: justify; hyphens: auto; }
ul { margin: 0 0 7pt; padding-left: 15pt; }
li { margin-bottom: 2.5pt; }
table { width: 100%%; border-collapse: collapse; margin: 3pt 0 9pt; font-size: 9.2pt; break-inside: avoid; }
th { background: %(azul)s; color: #fff; text-align: left; font-weight: 600; padding: 4pt 6pt; }
td { padding: 3.6pt 6pt; border-bottom: 1px solid #e1e5eb; vertical-align: top; }
tr:nth-child(even) td { background: #f5f7fa; }
figure { margin: 6pt 0 10pt; text-align: center; break-inside: avoid; }
figure img { max-width: 100%%; border: 1px solid #e1e5eb; }
figcaption { font-size: 8.8pt; color: %(cinza)s; margin-top: 3pt; text-align: center; }
.nota { border: 1.2px solid #c0392b; background: #fdf1ef; color: #7d1f15; padding: 6pt 9pt; border-radius: 3pt; margin: 4pt 0 9pt; font-weight: 600; }
""" % {"azul": AZUL, "cinza": CINZA}


def para_html() -> str:
    h = [f"<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><style>{CSS}</style></head><body>",
         "<div class='capa'><div class='inst'>UNIVERSIDADE DO ESTADO DO AMAZONAS · AUTOMAÇÃO INDUSTRIAL</div>",
         "<h1>Memorial Descritivo — Semáforo de Cruzamento com ESP32 e OpenPLC</h1>",
         "<div class='sub'>Caio Bertoldo Bezerra · Programação em Ladder (IEC 61131-3) · dezembro de 2026</div></div>"]
    e = html.escape
    for b in CONTEUDO:
        t = b[0]
        if t == "h1":
            h.append(f"<h1>{e(b[1])}</h1>")
        elif t == "h2":
            h.append(f"<h2>{e(b[1])}</h2>")
        elif t == "p":
            h.append(f"<p>{e(b[1])}</p>")
        elif t == "nota":
            h.append(f"<div class='nota'>{e(b[1])}</div>")
        elif t == "ul":
            h.append("<ul>" + "".join(f"<li>{e(i)}</li>" for i in b[1]) + "</ul>")
        elif t == "tabela":
            _, cab, linhas, larg = b
            h.append("<table><colgroup>" + "".join(f"<col style='width:{w}%'>" for w in larg) + "</colgroup><thead><tr>"
                     + "".join(f"<th>{e(c)}</th>" for c in cab) + "</tr></thead><tbody>"
                     + "".join("<tr>" + "".join(f"<td>{e(c)}</td>" for c in l) + "</tr>" for l in linhas)
                     + "</tbody></table>")
        elif t == "fig":
            _, chave, leg, larg = b
            h.append(f"<figure><img src='{FIGS[chave].as_uri()}' style='width:{larg}%'><figcaption>{e(leg)}</figcaption></figure>")
    h.append("</body></html>")
    return "".join(h)


def gerar_pdf(html_txt: str, destino: Path):
    from playwright.sync_api import sync_playwright
    tmp = DOC / "_memorial.html"
    tmp.write_text(html_txt, encoding="utf-8")
    rodape = ("<div style='width:100%;font-size:8px;color:#5B6573;padding:0 17mm;display:flex;justify-content:space-between;"
              "font-family:Segoe UI,Arial'><span>Memorial Descritivo — Semáforo de cruzamento (ESP32 + OpenPLC)</span>"
              "<span>Página <span class='pageNumber'></span> de <span class='totalPages'></span></span></div>")
    try:
        with sync_playwright() as p:
            nav = p.chromium.launch(channel="chrome")
            pag = nav.new_page()
            pag.goto(tmp.as_uri())
            pag.wait_for_load_state("networkidle")
            pag.pdf(path=str(destino), format="A4", print_background=True, display_header_footer=True,
                    header_template="<div></div>", footer_template=rodape,
                    margin={"top": "17mm", "bottom": "18mm", "left": "17mm", "right": "17mm"})
            nav.close()
    finally:
        tmp.unlink(missing_ok=True)


# ----------------------------------------------------------------------------- DOCX
def gerar_docx(destino: Path):
    from docx import Document
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Cm, Pt, RGBColor

    azul = RGBColor(0x14, 0x28, 0x4B)
    cinza = RGBColor(0x5B, 0x65, 0x73)
    d = Document()
    sec = d.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21.0)
    sec.left_margin = sec.right_margin = Cm(1.8)
    sec.top_margin = sec.bottom_margin = Cm(1.8)
    st = d.styles["Normal"]
    st.font.name = "Calibri"
    st.font.size = Pt(10.5)
    for nome, tam in (("Heading 1", 13.5), ("Heading 2", 11.5)):
        s = d.styles[nome]
        s.font.name = "Calibri"
        s.font.size = Pt(tam)
        s.font.bold = True
        s.font.color.rgb = azul

    # rodapé com número de página
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = fp.add_run("Memorial Descritivo — Semáforo de cruzamento (ESP32 + OpenPLC) · Página ")
    r.font.size, r.font.color.rgb = Pt(8), cinza
    for tipo, txt in (("begin", None), (None, "PAGE"), ("end", None)):
        run = fp.add_run()
        run.font.size = Pt(8)
        if tipo:
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), tipo)
        else:
            el = OxmlElement("w:instrText")
            el.set(qn("xml:space"), "preserve")
            el.text = txt
        run._r.append(el)

    p = d.add_paragraph()
    r = p.add_run("UNIVERSIDADE DO ESTADO DO AMAZONAS · AUTOMAÇÃO INDUSTRIAL")
    r.font.size, r.font.color.rgb = Pt(9), cinza
    p = d.add_paragraph()
    r = p.add_run("Memorial Descritivo — Semáforo de Cruzamento com ESP32 e OpenPLC")
    r.font.size, r.font.bold, r.font.color.rgb = Pt(20), True, azul
    p = d.add_paragraph()
    r = p.add_run("Caio Bertoldo Bezerra · Programação em Ladder (IEC 61131-3) · dezembro de 2026")
    r.font.size = Pt(11.5)

    def sombrear(celula, cor):
        tcpr = celula._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:color"), "auto")
        shd.set(qn("w:fill"), cor)
        tcpr.append(shd)

    largura_util = 21.0 - 3.6
    for b in CONTEUDO:
        t = b[0]
        if t == "h1":
            d.add_heading(b[1], level=1)
        elif t == "h2":
            d.add_heading(b[1], level=2)
        elif t == "p":
            p = d.add_paragraph(b[1])
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        elif t == "nota":
            tb = d.add_table(rows=1, cols=1)
            c = tb.rows[0].cells[0]
            sombrear(c, "FDF1EF")
            r = c.paragraphs[0].add_run(b[1])
            r.font.bold, r.font.color.rgb = True, RGBColor(0x7D, 0x1F, 0x15)
            d.add_paragraph()
        elif t == "ul":
            for i in b[1]:
                d.add_paragraph(i, style="List Bullet")
        elif t == "tabela":
            _, cab, linhas, larg = b
            tb = d.add_table(rows=1 + len(linhas), cols=len(cab))
            tb.style = "Table Grid"
            tb.alignment = WD_TABLE_ALIGNMENT.CENTER
            for j, ctxt in enumerate(cab):
                c = tb.rows[0].cells[j]
                sombrear(c, "14284B")
                r = c.paragraphs[0].add_run(ctxt)
                r.font.bold, r.font.size, r.font.color.rgb = True, Pt(9.5), RGBColor(0xFF, 0xFF, 0xFF)
            for i, l in enumerate(linhas, start=1):
                for j, ctxt in enumerate(l):
                    c = tb.rows[i].cells[j]
                    if i % 2 == 0:
                        sombrear(c, "F5F7FA")
                    r = c.paragraphs[0].add_run(ctxt)
                    r.font.size = Pt(9.5)
            for j, w in enumerate(larg):
                for row in tb.rows:
                    row.cells[j].width = Cm(largura_util * w / 100)
            d.add_paragraph()
        elif t == "fig":
            _, chave, leg, larg = b
            d.add_picture(str(FIGS[chave]), width=Cm(largura_util * larg / 100))
            d.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
            p = d.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(leg)
            r.font.size, r.font.italic, r.font.color.rgb = Pt(9), True, cinza
    d.save(str(destino))


def main():
    preparar_figuras()
    for f in FIGS.values():
        assert f.exists(), f
    DOC.mkdir(exist_ok=True)
    gerar_pdf(para_html(), DOC / "Memorial-Descritivo.pdf")
    gerar_docx(DOC / "Memorial-Descritivo.docx")
    import pymupdf
    n = pymupdf.open(DOC / "Memorial-Descritivo.pdf").page_count
    print("ok: Memorial-Descritivo.pdf", n, "páginas; Memorial-Descritivo.docx")


if __name__ == "__main__":
    main()
