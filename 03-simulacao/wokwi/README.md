# Montagem virtual no Wokwi

> **O que é e o que não é:** o `diagram.json` reproduz a **montagem física** (ESP32 DevKit V1, 6 resistores
> de 220 Ω e 6 LEDs) com os mesmos pinos do projeto. Há duas formas de acender os LEDs no Wokwi:
>
> - **[`firmware-ladder/`](firmware-ladder/README.md): o programa Ladder de verdade.** É o firmware gerado pelo
>   OpenPLC Editor para o ESP32 e carregado no Wokwi. Use este para demonstrar o projeto.
> - **`sketch.ino`:** uma **simulação comportamental** em C++ Arduino, feita antes de o pacote ESP32 estar
>   instalado. **Não é o programa Ladder** e não deve ser gravado no ESP32 no lugar do projeto OpenPLC.

## Ladder no Wokwi

Com o pacote de placa **Espressif boards** (com.openplc.espressif 2.3.0) instalado, o OpenPLC Editor compila o
Ladder para a placa ESP32-DOIT DEVKIT V1. O firmware gerado roda no ESP32 virtual do wokwi.com. Os passos e o
resultado estão em [`firmware-ladder/README.md`](firmware-ladder/README.md).

## Como abrir no wokwi.com

1. Acesse <https://wokwi.com> e crie um projeto **ESP32** novo.
2. Na aba `diagram.json`, apague o conteúdo e cole o deste arquivo.
3. Na aba `sketch.ino`, cole o conteúdo de `sketch.ino`.
4. Clique em **Start the simulation**. O monitor serial mostra cada troca de estado.

## Ligações (iguais ao esquema elétrico)

| LED | Variável | Endereço | Pino Wokwi | GPIO | Resistor |
|---|---|---|---|---|---|
| led1 (vermelho) | A_VERMELHO | %QX0.0 | `esp:D18` | 18 | r1 220 Ω |
| led2 (amarelo) | A_AMARELO | %QX0.1 | `esp:D19` | 19 | r2 220 Ω |
| led3 (verde) | A_VERDE | %QX0.2 | `esp:D21` | 21 | r3 220 Ω |
| led4 (vermelho) | B_VERMELHO | %QX0.3 | `esp:D22` | 22 | r4 220 Ω |
| led5 (amarelo) | B_AMARELO | %QX0.4 | `esp:D23` | 23 | r5 220 Ω |
| led6 (verde) | B_VERDE | %QX0.5 | `esp:D25` | 25 | r6 220 Ω |

Em cada malha: GPIO → resistor (pino 1 → 2) → ânodo do LED (`A`) → cátodo (`C`) → `esp:GND.1`.

A biblioteca de peças do Wokwi não tem protoboard. A vista de montagem em protoboard está em
[`02-diagramas/montagem-protoboard.png`](../../02-diagramas/montagem-protoboard.png).

## Verificações feitas

- **`verificar_diagrama.py`** confere se todas as peças e pinos citados existem. Também confere se cada GPIO
  passa pelo resistor de 220 Ω até o ânodo do LED da cor e do rótulo certos, e se todos os cátodos vão ao GND.
  Resultado: 13 peças, 20 ligações, nenhuma falha.
  - Os nomes de pinos do ESP32 (`D18`, `GND.1`…) foram conferidos no código-fonte da biblioteca `wokwi-elements`
    (`src/esp32-devkit-v1-element.ts`).
  - Os pinos do LED (`A`, `C`) e do resistor (`1`, `2`) foram conferidos na documentação do Wokwi.
- **`teste-sketch/`:** o sketch foi compilado com o clang (WASM) que acompanha o OpenPLC Editor, usando um
  `Arduino.h` mínimo com relógio simulado, sem avisos com `-Wall -Wextra`. Depois foi executado por 3 ciclos. A
  saída (`saida-execucao.txt`) mostra:
  - E0 com 1 s de vermelho total;
  - E1 10 s → E2 2 s → E3 1 s → E4 7 s → E5 2 s → E6 1 s;
  - ciclos de 23,00 s.
- **Execução no site wokwi.com** (a pedido do autor, em 03/12/2026). Foi criado um projeto ESP32 novo, com os
  dois arquivos colados. O projeto **não foi salvo nem compartilhado**. O registro completo está em
  [`execucao-site-wokwi.json`](execucao-site-wokwi.json).
  - O build na nuvem compilou e o firmware iniciou.
  - O monitor serial mostrou 4 ciclos completos com tempos exatos: E1 10 s, E2 2 s, E3 1 s, E4 7 s, E5 2 s, E6 1 s;
    ciclo de 23,00 s.
  - Os 6 LEDs foram lidos na página 3.787 vezes (tempo simulado de 9,5 s a 99,3 s). Resultado: **0** amostras com
    verde ou amarelo nas duas ruas e **0** amostras com uma rua apagada. Cada estado mostrou o padrão de lâmpadas
    esperado.
  - Nas trocas de estado, o Wokwi exibe por 63 a 97 ms duas lâmpadas da mesma rua com brilho parcial cruzado. Isso
    é compatível com o esmaecimento da renderização do LED, porque o sketch escreve as saídas com microssegundos
    de diferença. É uma interpretação: os pinos não foram medidos.
- **Ladder no Wokwi:** ver [`firmware-ladder/`](firmware-ladder/README.md). Ciclo de ≈ 23,1 s, partida em E0 e
  0 conflitos entre as ruas.
- **Hardware físico:** ver a seção 3 de [`06-testes/relatorio-testes.md`](../../06-testes/relatorio-testes.md).
