# O programa Ladder rodando no ESP32 virtual do Wokwi

Esta pasta guarda o firmware gerado pelo **OpenPLC Editor 4.4.0 a partir do Ladder**. Ele foi executado no ESP32
virtual do wokwi.com, com a mesma montagem do `diagram.json`. Diferente do `sketch.ino` da pasta acima, aqui roda o
seu programa Ladder de verdade, compilado com o runtime OpenPLC.

| Arquivo | O que é |
|---|---|
| `semaforo-ladder-esp32-doit.merged.bin` | Imagem completa da flash (bootloader, partições e aplicação) para a placa ESP32-DOIT DEVKIT V1 |
| `execucao-ladder-wokwi.json` | Registro da execução no Wokwi: tempos, padrões das lâmpadas e verificações |
| `wokwi-ladder-E1.png`, `wokwi-ladder-E4.png` | Capturas da simulação em E1 (Rua A verde) e em E4 (Rua B verde) |

## Como rodar

1. Em <https://wokwi.com>, crie um projeto **ESP32** novo e cole o `../diagram.json` na aba `diagram.json`.
2. Clique no editor de código, aperte **F1** e escolha **Upload Firmware and Start Simulation...**.
3. Selecione `semaforo-ladder-esp32-doit.merged.bin`. A simulação começa sozinha.
   - Não use o botão de reiniciar: ele recompila o `sketch.ino` e descarta o firmware. Para recomeçar, repita o
     passo 2.
   - O monitor serial mostra só as mensagens de boot. A porta serial do runtime é usada pelo Modbus RTU do
     depurador, não por mensagens de texto.

## Resultado (03/12/2026)

- Ciclo de **≈ 23,1 s** (2 ciclos completos), com E1 ≈ 10 s, E2 ≈ 2 s, E3 ≈ 1 s, E4 ≈ 7 s, E5 ≈ 2 s e E6 ≈ 1 s.
  A resolução da leitura é de ~35 a 70 ms. O resultado é compatível com os 23,12 s medidos no simulador do
  OpenPLC.
- **Partida:** ~1,3 s de boot com tudo apagado, depois E0 com vermelho nas duas ruas por ~1 s, depois E1.
- **0** leituras com verde ou amarelo nas duas ruas. **0** leituras com uma rua apagada com o CLP rodando.
- As lâmpadas acendem nos LEDs certos: o mapeamento %QX0.0–0.5 → GPIO 18, 19, 21, 22, 23, 25 funcionou.

## Como regenerar o firmware

No OpenPLC Editor, com o pacote **Espressif boards** instalado, abra o projeto (placa ESP32-DOIT DEVKIT V1) e
compile. Pela linha de comando:

```bash
"OpenPLC Editor.exe" --cli compile 01-programacao/projeto-openplc/Semaforo --target "ESP32-DOIT DEVKIT V1"
```

O arquivo fica em
`build/ESP32-DOIT DEVKIT V1/examples/Baremetal/build/esp32.esp32.esp32doit-devkit-v1/Baremetal.ino.merged.bin`.

> Isto é simulação. O mesmo firmware foi depois gravado no ESP32 real: ver a seção 3 de
> [`06-testes/relatorio-testes.md`](../../../06-testes/relatorio-testes.md).
