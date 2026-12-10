# Semáforo de cruzamento — ESP32 + OpenPLC (Ladder)

Projeto da disciplina de Automação Industrial (UEA): semáforo de duas vias, Rua A × Rua B, programado em
**Ladder** no **OpenPLC Editor v4.4.0** para um **ESP32-WROOM-32 (DevKit V1)**. São seis LEDs com resistores de
220 Ω. O ciclo automático dura 23 s e tem intertravamento de segurança.

| Estado | Rua A | Rua B | Duração |
|---|---|---|---|
| E0 (partida, fora do ciclo) | vermelho | vermelho | 1 s |
| E1 | verde | vermelho | 10 s |
| E2 | amarelo | vermelho | 2 s |
| E3 | vermelho | vermelho | 1 s |
| E4 | vermelho | verde | 7 s |
| E5 | vermelho | amarelo | 2 s |
| E6 | vermelho | vermelho | 1 s |

| Variável | Endereço | GPIO |
|---|---|---|
| A_VERMELHO | %QX0.0 | 18 |
| A_AMARELO | %QX0.1 | 19 |
| A_VERDE | %QX0.2 | 21 |
| B_VERMELHO | %QX0.3 | 22 |
| B_AMARELO | %QX0.4 | 23 |
| B_VERDE | %QX0.5 | 25 |

## Estrutura

```
01-programacao/
  projeto-openplc/Semaforo/      projeto nativo do OpenPLC Editor (abrir esta pasta)
  projeto-openplc.zip            o mesmo projeto compactado
  semaforo.st                    EXTRA: ST gerado pelo transpilador do editor (o programa é o Ladder)
  ladder-capturas/               impressão das 33 redes feita pelo editor (PDF + PNG por página)
  compilacao/                    resultado e log da compilação; relatório de abertura do projeto
02-diagramas/                    esquema elétrico, montagem em protoboard, diagramas de tempo (PNG + SVG)
03-simulacao/
  simulador-web/                 painel supervisório (abrir index.html) — simulação comportamental
  wokwi/                         diagram.json; firmware-ladder/ (o Ladder compilado p/ ESP32); sketch comportamental
04-documentacao/                 Memorial-Descritivo.pdf e .docx
05-defesa/                       roteiro, narração, perguntas com respostas; video/apresentacao.mp4
06-testes/                       relatório de testes, traços de execução, scripts de análise e medição do vídeo físico
hardware fisico/                 vídeo do circuito real (ESP32 + LEDs na protoboard)
ferramentas/                     geradores dos diagramas e do memorial; ferramentas ligadas ao OpenPLC Editor
diagrama-de-tempo/               diagrama de referência original
```

## Como abrir o projeto no OpenPLC Editor

1. Instale o **OpenPLC Editor v4.4.0** a partir do site ou do GitHub oficial (Autonomy Logic).
2. **File → Open** e selecione a pasta `01-programacao/projeto-openplc/Semaforo` (ou descompacte
   `projeto-openplc.zip`).
3. Abra o POU `main` (Ladder). As 33 redes estão comentadas em português e separadas em grupos G1 a G6.
4. O projeto já vem com a placa **ESP32-DOIT DEVKIT V1** selecionada e o mapeamento de pinos cadastrado. Para
   testar sem hardware, troque a placa para **OpenPLC Simulator**, compile e use o depurador para observar `ESTADO`
   e as saídas. Os testes de 06-testes foram feitos nesse alvo.

## Gravação no ESP32 (passos para a montagem física)

> Os passos 1 e 2 já estão feitos no projeto, e a compilação para o ESP32 foi conferida
> (`01-programacao/compilacao/compilacao-esp32.json`). O autor gravou a placa e montou o circuito (passos 3 e 4).
> Dos testes F1–F10, só F5 e F6 foram feitos, e de forma parcial, pelo vídeo (ver o relatório).

1. Instale o pacote de placa **Espressif boards** pelo gerenciador de pacotes do editor. Nesta máquina ele já
   está instalado (com.openplc.espressif 2.3.0, núcleo esp32 3.3.10). Em **Device**, a placa é a
   **ESP32-DOIT DEVKIT V1**.
2. Em **Device → Pin Mapping**, as saídas digitais estão cadastradas assim: GPIO18 → %QX0.0, GPIO19 → %QX0.1,
   GPIO21 → %QX0.2, GPIO22 → %QX0.3, GPIO23 → %QX0.4, GPIO25 → %QX0.5. **Não use o mapeamento padrão do pacote**:
   ele põe as saídas nos GPIOs 2, 4, 5, 12… e usa 18–23 como entradas.
3. Conecte o ESP32 pela USB, selecione a porta COM e clique em **Upload**.
4. Monte o circuito conforme `02-diagramas/esquema-eletrico.png` e `montagem-protoboard.png`. Execute o roteiro de
   testes físicos F1–F10 de `06-testes/relatorio-testes.md`.

## Como rodar as simulações

- **Simulador web:** abra `03-simulacao/simulador-web/index.html` no navegador. Funciona offline, sem
  instalação. É uma **simulação comportamental em JavaScript e não executa o Ladder**.
- **Wokwi com o Ladder:** crie um projeto ESP32 em <https://wokwi.com>, cole o `diagram.json` e carregue o
  firmware do Ladder com **F1 → Upload Firmware and Start Simulation**
  (ver `03-simulacao/wokwi/firmware-ladder/README.md`).
- **Wokwi com o sketch:** `sketch.ino` é uma alternativa **apenas comportamental**, de antes do firmware do Ladder.
- **Programa Ladder:** foi executado no simulador do próprio OpenPLC Editor. Os traços e a análise estão em
  `06-testes/`.

## Validação realizada

| O quê | Resultado |
|---|---|
| Abertura do projeto pelo leitor oficial do editor | 0 avisos, 0 erros, releitura idêntica byte a byte |
| Compilação (CLI do editor, alvo OpenPLC Simulator) | `Compilation successful`, código de saída 0 |
| Execução do Ladder compilado: partida + 4 ciclos, 5 injeções de estado inválido, STOP/RUN | 21.503 amostras, **0 violações** de segurança; cada estado dura o tempo programado + 20 ms (uma varredura); ciclo medido de 23,12 s |
| Simulador web | 12/12 testes de lógica; 4.711 verificações em navegador real, 0 falhas |
| Compilação pelo editor **instalado** (instalador oficial 4.4.0) | `Compilation successful`, código de saída 0 |
| Wokwi | `diagram.json` conferido (0 falhas); sketch compilado e executado localmente por 3 ciclos de 23,00 s |
| Wokwi no site wokwi.com (sketch comportamental, projeto não salvo) | 4 ciclos de 23,00 s no monitor serial; 3.787 leituras dos LEDs, **0** conflitos entre ruas |
| Compilação para o **ESP32-DOIT DEVKIT V1** (pacote oficial Espressif boards 2.3.0) | `Compilation complete`, código de saída 0; `PINMASK_DOUT 18, 19, 21, 22, 23, 25`; 69 % da flash |
| **Ladder no ESP32 virtual do Wokwi** (firmware do OpenPLC) | Partida em E0 (~1 s de vermelho total), ciclo de ≈ 23,1 s, 3.612 leituras dos LEDs, **0** conflitos entre ruas |
| **Hardware físico** (ESP32 real, LED azul no lugar do verde; medido quadro a quadro no vídeo a 60 fps) | Sequência correta; E4 = **7,00 s**; amarelo + vermelho total = **3,00 s** e **3,02 s**; **0** quadros com as duas ruas liberadas em 1.320. E1, o ciclo completo e a partida não foram medidos |

Detalhes: [`06-testes/relatorio-testes.md`](06-testes/relatorio-testes.md).

## Limitações e pendências

- **Testes em hardware incompletos.** O circuito foi montado, o firmware do OpenPLC foi gravado na placa e o
  funcionamento foi gravado em vídeo, mas o vídeo cobre menos de um ciclo. Não foram medidos:
  - E1;
  - os estados de amarelo e de vermelho total separadamente;
  - o ciclo completo e a partida.

  Também não foram feitos os testes com o depurador (F7–F9), a corrente dos LEDs nem o reset (F10).
- **LED azul:** no circuito físico foi usado um LED azul no lugar do verde, por falta de LED verde.
- **Partida do ESP32:** no Wokwi, as saídas ficam em 0 (tudo apagado) por ~1,3 s durante o boot, antes de o CLP
  começar a varrer. Confira isso no hardware.
- **OpenPLC Editor:** o Ladder foi gerado, testado e simulado com o código-fonte oficial da v4.4.0 (ver
  `ferramentas/editor-openplc/README.md`), porque no início o instalador estava bloqueado pelo Controle Inteligente
  de Aplicativos do Windows. Depois que o autor desativou essa proteção, o instalador oficial foi instalado, com o
  SHA-256 conferido com o do release. O editor instalado compilou o projeto sem erros. O projeto também abriu na
  **interface gráfica** (03/12/2026): árvore do projeto, tabela de variáveis com comentários e redes Ladder exibidas
  normalmente. A conferência rede a rede na interface cabe ao autor.
- **Comportamento no STOP:** no simulador do editor, o STOP deixou todas as saídas em 0 (LEDs apagados). Isso deve
  ser verificado no runtime do ESP32.
- **Tempos:** os tempos medidos incluem uma varredura (20 ms) por estado. O ciclo é de 23,12 s, determinístico
  (detalhes no relatório).

## Regenerar os artefatos

```bash
python ferramentas/gerar_diagrama_tempo.py        # 02-diagramas/diagrama-tempo.(png|svg)
python ferramentas/gerar_esquema_eletrico.py      # 02-diagramas/esquema-eletrico.(png|svg)
python ferramentas/gerar_montagem_protoboard.py   # 02-diagramas/montagem-protoboard.(png|svg)
python 06-testes/analisar_tracos.py               # resultados e diagrama medido
python ferramentas/gerar_memorial.py              # 04-documentacao/Memorial-Descritivo.(pdf|docx)
```

Dependências Python: `matplotlib`, `schemdraw`, `playwright` (com o Google Chrome instalado), `python-docx`,
`pillow`, `pymupdf`.
