# Relatório de testes — semáforo de cruzamento (OpenPLC + ESP32)

Os testes estão separados em três grupos, porque cada um prova uma coisa diferente:

| Grupo | O que é executado | O que prova |
|---|---|---|
| **1. Programa Ladder** | O próprio projeto OpenPLC, compilado pelo OpenPLC Editor v4.4.0 e executado no simulador oficial do editor; também compilado para o ESP32 e executado no ESP32 virtual do Wokwi | A lógica Ladder entregue funciona como especificado, inclusive no firmware do ESP32 |
| **2. Simulações comportamentais** | Reimplementações em JavaScript (simulador web) e C++ (sketch do Wokwi) | As ferramentas de apresentação mostram o mesmo comportamento especificado |
| **3. Hardware físico** | ESP32 real + 6 LEDs na protoboard, gravado em vídeo com o celular | O firmware gerado pelo OpenPLC a partir do Ladder acende os LEDs na sequência certa e com os tempos de E4 e das transições medidos no vídeo |

Os resultados dos grupos 1 e 2 vêm de execuções feitas nesta máquina (Windows 11, Node 24, Python 3, Chrome). Os
do grupo 3 vêm do vídeo do circuito real gravado pelo autor (`hardware fisico/video-hardware.mp4`), medido quadro a
quadro. A seção 3 separa o que foi medido do que não foi.

---

## 1. Testes do programa Ladder

### 1.1 Ambiente

- **OpenPLC Editor v4.4.0**: código-fonte oficial (tag `v4.4.0` do repositório `Autonomy-Logic/openplc-editor`),
  executado via Electron/Node, porque na época o instalador oficial estava bloqueado pelo Controle Inteligente de
  Aplicativos do Windows. Depois o autor desativou essa proteção, e o editor foi instalado pelo instalador oficial
  (`OpenPLC.Editor_4.4.0.exe`, SHA-256 igual ao publicado no release). O **editor instalado** também compilou uma
  cópia do projeto entregue para o OpenPLC Simulator: `Compilation successful`, código de saída 0.
- **Compilador:** STruC++ 0.8.1 (IEC 61131-3 → C++17), mais o clang WASM do editor. O alvo é **OpenPLC Simulator**
  (`simulator.wasm`).
- **Tarefa cíclica:** `task0`, período **T#20ms**.
- **Build testado:** `debug-map.json` com md5 `444f95cccb499343f50684c2e09e4702`, o mesmo registrado nos três
  traços.

### 1.2 Abertura e validação do projeto

Ferramenta: `ferramentas/editor-openplc/abrir-transpilar-semaforo.test.ts`. O teste usa o mesmo leitor de projeto
do editor (`parseProjectFiles`) e o transpilador Ladder → ST.

| Verificação | Resultado |
|---|---|
| Avisos de leitura (`warnings`) | 0 |
| Erros fatais (`fatalErrors`) | 0 |
| POU `main`, linguagem LD | 33 variáveis, 33 redes |
| Placa configurada | OpenPLC Simulator |
| Releitura → regravação idêntica byte a byte (round trip) | **Sim** |

Registro: `01-programacao/compilacao/abertura-relatorio.json`.

### 1.3 Compilação

Comando, com o CLI oficial do editor:
`openplc-editor --cli compile <projeto> --target "OpenPLC Simulator"`

| Item | Resultado |
|---|---|
| Código de saída | **0** |
| Mensagem final | `Compilation successful.` |
| Etapas | Geração de ST → STruC++ → C++ → `simulator.wasm` (26 arquivos) |
| Mapa de depuração | 84 folhas |

O log registra um aviso: `Could not refresh the installed-core list`. O editor tentou listar núcleos Arduino
instalados, e nenhum está instalado. O aviso não afeta o alvo Simulator.

Registros: `01-programacao/compilacao/compilacao-resultado.json` e `compilacao-log.txt`.

**Não realizado: compilação para o ESP32.** Ela exige instalar o pacote de placa ESP32 no editor, e essa
instalação não foi autorizada nem feita (ver pendências).

### 1.4 Execução do programa compilado

Ferramenta: `ferramentas/editor-openplc/simular-semaforo.test.ts`.
- **Execução:** o `simulator.wasm` compilado roda dentro do módulo de simulação oficial do editor
  (`WasmSimulatorModule`).
- **Leitura das variáveis:** pelo depurador oficial (`ModbusRtuClient`, Modbus RTU sobre porta serial virtual),
  com relógio virtual de 10 ms por passo (meia varredura).
- **Variáveis lidas em cada amostra:** `ESTADO`, `ST_E0…ST_E6`, `ESTADO_INVALIDO` e as seis saídas `%QX0.0…%QX0.5`.
- **Análise:** os traços brutos (`06-testes/tracos/`) foram analisados por `06-testes/analisar_tracos.py`, que gerou
  `resultados-simulacao.json`.

**Invariantes verificadas em todas as amostras**
- Nunca verde nas duas ruas.
- Nunca verde ou amarelo nas duas ruas ao mesmo tempo.
- Exatamente uma lâmpada acesa por rua.
- Saídas iguais à tabela de estados para o estado decodificado.
- No máximo um bit `ST_En` ativo.

#### Cenário A: partida a frio e 4 ciclos completos (96 s simulados, 9.599 amostras, resolução de 10 ms)

| Verificação | Esperado | Medido | Resultado |
|---|---|---|---|
| Estado inicial | ESTADO = 0, vermelho nas duas ruas | ESTADO = 0; A_VERMELHO = 1, B_VERMELHO = 1, demais = 0 | Aprovado |
| Vermelho total na partida | 1 s | 1020 ms | Aprovado (*) |
| Sequência | 0 → 1 → 2 → 3 → 4 → 5 → 6 → 1 … | 0,1,2,3,4,5,6 repetida 4 vezes, voltando a 1 | Aprovado |
| E1 (A verde) | 10 s | 10020 ms nos 4 ciclos | Aprovado (*) |
| E2 (A amarelo) | 2 s | 2020 ms nos 4 ciclos | Aprovado (*) |
| E3 (vermelho total) | 1 s | 1020 ms nos 4 ciclos | Aprovado (*) |
| E4 (B verde) | 7 s | 7020 ms nos 4 ciclos | Aprovado (*) |
| E5 (B amarelo) | 2 s | 2020 ms nos 4 ciclos | Aprovado (*) |
| E6 (vermelho total) | 1 s | 1020 ms nos 4 ciclos | Aprovado (*) |
| Duração do ciclo | 23 s | 23120 ms nos 4 ciclos | Aprovado (*) |
| Falhas de invariante | 0 | 0 em 9.599 amostras | Aprovado |

(*) **Efeito do tempo de varredura.** Cada estado dura o tempo programado mais **uma varredura (20 ms)**:
- O temporizador TON fica pronto (`Q = TRUE`) durante uma varredura.
- A rede de transição grava o novo `ESTADO` nessa mesma varredura.
- O novo estado só é decodificado (`ST_En`) no início da varredura seguinte.

Por isso o ciclo real é 6 × 20 ms = 120 ms mais longo que o nominal: 23,12 s, ou +0,52 %. O desvio é
determinístico, igual em todos os ciclos, e fica abaixo da percepção visual. Se for preciso um ciclo de exatamente
23,00 s, basta programar cada TON com 20 ms a menos (por exemplo `T#9980ms`). Neste trabalho os tempos foram
mantidos como especificados, e o desvio fica documentado.

Diagrama de um ciclo medido: `02-diagramas/diagrama-tempo-medido.png`.

#### Cenário B: estados inválidos injetados pelo depurador (7.412 amostras)

Método: forçamento de variável do depurador oficial (`setVariable` com *force*), o mesmo recurso que o professor
pode usar no editor.
- `ESTADO` foi forçado para 9, −1, 7 e 100, cada um por 300 ms, começando no meio de E4 (Rua B verde).
- Depois, `ESTADO` foi forçado para 8 por 100 ms durante E1 (Rua A verde).
- Cada forçamento foi liberado em seguida, e o programa continuou em execução.

| Valor forçado | Amostras durante o forçamento | `ESTADO_INVALIDO` = 1 | Vermelho nas duas ruas durante o forçamento | Recuperação para E0 após liberar | E0 → E1 |
|---|---|---|---|---|---|
| 9 | 27 | Sim | Sim | 50 ms | 1020 ms |
| −1 | 27 | Sim | Sim | 50 ms | 1020 ms |
| 7 | 27 | Sim | Sim | 50 ms | 1020 ms |
| 100 | 27 | Sim | Sim | 50 ms | 1020 ms |
| 8 (durante E1) | 7 | Sim | Sim | 50 ms | 1020 ms |

- **Sequência observada:** `… 4, inválido, 0, 1, inválido, 0, 1, … , 0, 1, 2, 3, 4, 5, 6, 1`. Depois de cada
  injeção, o programa voltou à partida segura e retomou o ciclo normal.
- **Falhas de invariante:** 0 em 7.412 amostras.
- **Tempo de recuperação:** enquanto o valor está forçado, o depurador sobrescreve `ESTADO` a cada varredura. Por
  isso a recuperação só aparece depois da liberação. Os 50 ms incluem a latência das leituras do depurador. A rede
  de recuperação (`ESTADO_INVALIDO → MOVE 0 → ESTADO`) age na mesma varredura em que o estado inválido é detectado.

#### Cenário C: STOP/RUN e nova partida a frio (4.193 amostras em execução, mais 299 na nova partida)

| Verificação | Medido | Resultado |
|---|---|---|
| Estado antes do STOP | E4 | — |
| Saídas com o CLP parado (simulador) | Todas em 0 (todos os LEDs apagados); ESTADO lido = 0 | Observação (ver abaixo) |
| Primeiro estado após RUN | E0 (partida segura), 1010 ms de vermelho total | Aprovado |
| Sequência após RUN | 0,1,2,3,4,5,6,1 | Aprovado |
| Nova partida a frio (nova instância) | ESTADO = 0, vermelho nas duas ruas, E0 = 1020 ms | Aprovado |
| Falhas de invariante | 0 | Aprovado |

**Observação importante.** No simulador do editor, o comando STOP deixou **todas as saídas em 0**, e não em
vermelho nas duas ruas. Quando o CLP é parado, o programa não executa e, portanto, não pode impor vermelho. Esse é
um comportamento do runtime. Ainda não se sabe se o runtime do ESP32 mantém ou zera as saídas no STOP: isso precisa
ser verificado no hardware (teste F9, ainda não feito). Ao voltar a RUN, o programa reiniciou em E0, o que é seguro.

#### Cobertura dos requisitos de segurança

| Requisito | Evidência |
|---|---|
| Nunca verde nas duas ruas | 0 ocorrências em 21.503 amostras (A + B + C) |
| Nunca verde/amarelo nas duas ruas | 0 ocorrências |
| Exatamente uma lâmpada por rua | 0 violações |
| Vermelho total antes de liberar a outra rua | E3 e E6 com 1020 ms de vermelho total em todos os ciclos |
| Estado inválido → vermelho total e recuperação | 5/5 injeções aprovadas |
| Inicialização e reinício seguros | Partida a frio (2×) e RUN após STOP sempre em E0 |
| Uma transição por varredura | No máximo um `ST_En` ativo em todas as amostras; nenhum estado foi pulado |
| Correspondência endereço ↔ GPIO | Conferida por inspeção nas variáveis do projeto (`AT %QX0.0…%QX0.5` com documentação GPIO18…25), no esquema, no `diagram.json` e no simulador web (teste automático `mapeamento de E/S`). No firmware ESP32: `PINMASK_DOUT 18, 19, 21, 22, 23, 25` e acendimento dos LEDs certos no Wokwi (1.5) |

### 1.5 Compilação para o ESP32 e execução no ESP32 virtual do Wokwi

**Compilação** (`01-programacao/compilacao/compilacao-esp32.json`):
- Ferramentas: OpenPLC Editor 4.4.0 instalado, com o pacote oficial **Espressif boards** (com.openplc.espressif
  2.3.0).
  - O SHA-256 do pacote confere com o catálogo oficial, e a assinatura foi verificada pelo editor na instalação.
  - O núcleo esp32 3.3.10 veio do índice oficial da Espressif.
- Placa **ESP32-DOIT DEVKIT V1**, com o mapeamento do projeto em `devices/pin-mapping.json`.
- Resultado: `Compilation complete`, código de saída 0.
  - `PINMASK_DOUT 18, 19, 21, 22, 23, 25` e `NUM_DISCRETE_OUTPUT 6`.
  - A aplicação ocupa 69 % da flash e 14 % da RAM.
- O mesmo projeto continua compilando para o OpenPLC Simulator (código 0).

**Execução no Wokwi** (`03-simulacao/wokwi/firmware-ladder/execucao-ladder-wokwi.json`). O firmware gerado
(imagem completa da flash) foi carregado no ESP32 virtual do wokwi.com, com o `diagram.json` do projeto. Os 6 LEDs
foram lidos na página. Como a simulação rodou a ~30 % da velocidade real, a resolução é de ~35–70 ms simulados.

| Verificação | Resultado |
|---|---|
| Partida | ~1,3 s de boot com tudo apagado; depois E0 com vermelho nas duas ruas por ~1 s; depois E1 |
| Sequência e tempos (2 ciclos completos) | E1 ≈ 10,0 s, E2 ≈ 2,0 s, E3 ≈ 1,0 s, E4 ≈ 7,0 s, E5 ≈ 2,0 s, E6 ≈ 1,0 s; ciclo ≈ 23,1 s, compatível com os 23,12 s da seção 1.4 |
| Verde/amarelo nas duas ruas | 0 em 3.612 leituras |
| Rua sem lâmpada com o CLP rodando | 0 |
| Trocas de estado | 1 a 4 leituras (≤ ~70 ms) com duas lâmpadas da mesma rua, como no sketch (2.3); compatível com o esmaecimento do LED no Wokwi; não medido nos pinos |

Este teste roda o **programa Ladder** compilado para o ESP32, mas em um ESP32 **virtual**. O teste na placa real
está na seção 3.

---

## 2. Testes das simulações comportamentais

Estas simulações **não executam o Ladder**. Elas reproduzem o comportamento especificado para fins de apresentação.

### 2.1 Lógica do simulador web (`node --test 03-simulacao/simulador-web/testes/logica.test.js`)

12 testes, **12 aprovados**, 0 falhas:
- tabela com 6 estados, ciclo de 23 s e marcos 0/10/12/13/20/22/23 s;
- saídas de cada estado iguais à especificação;
- valores inválidos (−32768, −1, 7, 8, 9, 100, 32767) → vermelho nas duas ruas;
- partida com 1 s de vermelho total e depois E1;
- 3 ciclos completos com sequência, durações e total de 23 s por ciclo;
- invariantes de segurança em todas as amostras de 3 ciclos (passo de 10 ms);
- vermelho total exatamente em 12–13 s e 22–23 s (2 s por ciclo);
- injeção de estado inválido → E0 → ciclo normal;
- reinício volta a E0 e zera contadores;
- um passo grande (aba do navegador em segundo plano) dá o mesmo resultado que passos de 1 ms;
- transições registram o instante exato em que ocorreram;
- mapeamento %QX0.0–%QX0.5 ↔ GPIO 18/19/21/22/23/25.

### 2.2 Interface do simulador web em navegador real

Comando: `python 03-simulacao/simulador-web/testes/verificar_navegador.py`, que usa Chrome via Playwright.

**4.711 verificações, 0 falhas.** O que foi conferido:
- Em 1 s de partida mais 2 ciclos, a passos de 50 ms, as lâmpadas do cruzamento, os LEDs e os bits da tabela de
  E/S batem com a tabela de estados em todos os estados (E0–E6).
- O indicador de segurança fica OK e a linha ativa da tabela acompanha o estado.
- Injeção de estado inválido: vermelho total, alarme visível e retorno a E0.
- Botões em tempo real: Iniciar (após 1,6 s está em E1), Pausar (o tempo para) e Reiniciar (volta a E0).
- Não há rolagem horizontal da página a 1024 px nem a 390 px.
- Nenhum erro no console.

Capturas: `03-simulacao/simulador-web/testes/capturas/` (1440, 1024 e 390 px).

### 2.3 Sketch do Wokwi

- **`verificar_diagrama.py`:** 13 peças, 20 ligações, nenhuma falha. Cada GPIO passa pelo resistor de 220 Ω até o
  ânodo do LED correto, e todos os cátodos vão ao GND. Os nomes dos pinos foram conferidos na fonte oficial das
  peças.
- **Compilação:** `sketch.ino` compilou sem avisos com `-Wall -Wextra` (clang WASM do editor, `Arduino.h` mínimo
  com relógio simulado).
- **Execução:** 3 ciclos. E0 = 1000 ms; E1 10 s, E2 2 s, E3 1 s, E4 7 s, E5 2 s, E6 1 s; ciclos de 23,00 s
  (`03-simulacao/wokwi/teste-sketch/saida-execucao.txt`).
- **Execução no site wokwi.com** (03/12/2026, a pedido do autor). Projeto ESP32 novo, não salvo nem
  compartilhado. Registro em `03-simulacao/wokwi/execucao-site-wokwi.json`.
  - O build na nuvem compilou e o firmware iniciou.
  - Monitor serial: 4 ciclos completos com E1 10 s, E2 2 s, E3 1 s, E4 7 s, E5 2 s, E6 1 s e ciclo de 23,00 s.
  - 3.787 leituras dos 6 LEDs na página: **0** com verde/amarelo nas duas ruas e **0** com uma rua apagada.
  - Nas trocas de estado, o Wokwi mostra de 63 a 97 ms de brilho parcial cruzado entre duas lâmpadas da mesma rua.
    Isso é compatível com o esmaecimento da renderização do LED, mas não foi medido nos pinos.
- **Não verificado:** o Ladder rodando no Wokwi (exige firmware OpenPLC para ESP32).

---

## 3. Testes físicos

### 3.1 Montagem e gravação

- **Circuito:** ESP32 DevKit na protoboard, alimentado pela USB do computador, e 6 LEDs (um conjunto de três por
  rua), cada um com resistor de 220 Ω. Rua A à esquerda e Rua B à direita.
- **LED azul no lugar do verde.** O autor não tinha LED verde e usou um azul nas duas ruas para indicar a rua
  liberada. A lógica e os pinos são os mesmos.
- **Firmware:** segundo o autor, foi gravado na placa o mesmo firmware que o OpenPLC Editor compilou a partir do
  Ladder (placa ESP32-DOIT DEVKIT V1, seção 1.5). O log do upload não foi guardado no repositório.

### 3.2 Medição pelo vídeo

- **Vídeo:** `hardware fisico/video-hardware.mp4`, 33,3 s, 832 × 464, 59,97 quadros/s, gravado com o celular.
- **Ferramenta:** `python 06-testes/medir_video_hardware.py` (OpenCV). Em cada quadro, o script conta os pixels azuis
  brilhantes (matiz 100–150) na metade esquerda (Rua A) e na direita (Rua B) da região dos LEDs. Depois encontra os
  quadros em que cada LED azul acende ou apaga.
- **Resolução:** um quadro (≈ 17 ms) por borda.
- **Resultado:** `06-testes/resultado-video-hardware.json`.

| Borda detectada (tempo no vídeo) | Instante |
|---|---|
| Rua A deixa de estar liberada (azul A apaga) | 13,973 s |
| Rua B é liberada (azul B acende) | 16,974 s |
| Rua B deixa de estar liberada (azul B apaga) | 23,977 s |
| Rua A é liberada de novo (azul A acende) | 26,996 s |

| Medida | Programado | Medido no vídeo | Resultado |
|---|---|---|---|
| E4 (Rua B liberada) | 7 s | **7,00 s** (7,003) | Aprovado |
| E2 + E3 (amarelo A + vermelho total) | 3 s | **3,00 s** (3,001) | Aprovado |
| E5 + E6 (amarelo B + vermelho total) | 3 s | **3,02 s** (3,018) | Aprovado |
| Quadros com as duas ruas liberadas (azul A e azul B acesos) | 0 | **0** em 1.320 quadros (7 a 29 s) | Aprovado |

A diferença de até 20 ms está dentro de uma varredura (20 ms, seção 1.4) mais um quadro de vídeo.

**Sequência observada.** Nos quadros do vídeo, a ordem das lâmpadas é a da tabela de estados:
- Rua A liberada com a Rua B em vermelho;
- Rua A em amarelo;
- as duas ruas em vermelho;
- Rua B liberada;
- Rua B em amarelo;
- Rua A liberada de novo.

Figura: `06-testes/hardware/quadros-video-hardware.png` (quadros em 10, 15, 19 e 24,5 s).

**Não medido:**
- a duração de E1, porque o vídeo não mostra um E1 inteiro;
- E2, E3, E5 e E6 separadamente: o script só detecta os LEDs azuis, então as medidas pegam amarelo + vermelho
  total juntos;
- o ciclo completo de 23 s;
- a partida (E0) e o boot da placa.

### 3.3 Roteiro de testes físicos

| # | Teste | Como fazer | Critério | Resultado |
|---|---|---|---|---|
| F1 | Continuidade e polaridade | Multímetro em continuidade; LED com o cátodo no GND | Sem curto entre GPIOs; LEDs orientados corretamente | Não registrado (os 6 LEDs acendem no vídeo) |
| F2 | Corrente por LED | Multímetro em série, com o LED aceso | ≈ 5–7 mA; ≤ 12 mA por pino | Não medido |
| F3 | Gravação | OpenPLC Editor (placa ESP32-DOIT DEVKIT V1 e mapeamento já no projeto) → porta COM → Upload | Upload sem erro | Feito pelo autor (3.1); log não guardado |
| F4 | Partida | Ligar o ESP32 pela USB | Anotar o estado dos LEDs durante o boot (no Wokwi: ~1,3 s apagados); depois 1 s de vermelho nas duas ruas e A verde | Não registrado |
| F5 | Tempos | Cronometrar (vídeo a 30 fps ou mais) 3 ciclos | E1 ≈ 10 s, E2 ≈ 2 s, E3 ≈ 1 s, E4 ≈ 7 s, E5 ≈ 2 s, E6 ≈ 1 s; ciclo ≈ 23 s | **Parcial:** E4 = 7,00 s; E2+E3 = 3,00 s; E5+E6 = 3,02 s (1 ciclo parcial, vídeo a 60 fps) |
| F6 | Intertravamento visual | Observar 3 ciclos | Nunca verde/amarelo nas duas ruas; sempre 1 LED por rua | **Parcial:** 0 quadros com as duas ruas liberadas em 1.320; sequência correta nos quadros conferidos (menos de 1 ciclo) |
| F7 | Correspondência de pinos | Forçar cada `%QX0.x` pelo depurador | Acende o LED do GPIO esperado | Não feito pelo depurador; a sequência no vídeo é compatível com o mapeamento |
| F8 | Estado inválido | Forçar `ESTADO = 9` pelo depurador | Vermelho nas duas ruas; volta a E0/E1 ao liberar | Não feito |
| F9 | STOP/RUN | Parar e reiniciar o CLP | Registrar o estado das saídas no STOP; reinício em E0 | Não feito |
| F10 | Reset/queda de energia | Botão EN ou desligar a USB | Reinício em E0 com vermelho total | Não feito |

---

## 4. Como reproduzir

```bash
# Grupo 1 (requer o código-fonte do OpenPLC Editor v4.4.0 instalado; ver ferramentas/editor-openplc/README.md)
python 06-testes/analisar_tracos.py                     # reanalisa os traços gravados

# Grupo 2
node --test 03-simulacao/simulador-web/testes/logica.test.js
python 03-simulacao/simulador-web/testes/verificar_navegador.py
python 03-simulacao/wokwi/verificar_diagrama.py

# Grupo 3 (requer opencv-python)
python 06-testes/medir_video_hardware.py
```
