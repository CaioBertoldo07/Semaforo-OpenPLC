# Simulador web (simulação comportamental)

> **Atenção:** este painel **não executa o programa Ladder**. Ele reproduz em JavaScript o comportamento
> especificado (tabela de estados, tempos e intertravamento) para visualização e apresentação.
> O programa Ladder foi validado separadamente: compilado pelo OpenPLC Editor v4.4.0 e executado no simulador
> oficial do editor (ver [`06-testes/relatorio-testes.md`](../../06-testes/relatorio-testes.md)).

## Como abrir

Dê um duplo clique em `index.html`. Ele abre direto do disco (`file://`), sem servidor, sem internet e sem
instalar nada. Funciona em Chrome, Edge e Firefox atuais.

## O que o painel mostra

| Área | Conteúdo |
|---|---|
| Cruzamento | Vista superior das ruas A (horizontal) e B (vertical), cada uma com um semáforo de três lâmpadas e uma seta de fluxo (liberado, em atenção ou parado) |
| Estado ativo | Estado atual (E0 a E6), descrição, contagem regressiva, barra de progresso, posição no ciclo de 23 s e número de ciclos completos |
| Intertravamento | Verifica a cada quadro: nunca verde nas duas ruas; nunca verde/amarelo nas duas ruas ao mesmo tempo; exatamente uma lâmpada acesa por rua |
| Comandos | Iniciar/Continuar, Pausar, Reiniciar (volta à partida segura E0), velocidade 1×/2×/5×, injeção de estado inválido |
| Diagrama de tempo | As 6 saídas ao longo do ciclo, faixas de vermelho total (12–13 s e 22–23 s) e cursor na posição atual |
| Tabela de estados | E0 (partida) e E1–E6, com a linha ativa destacada |
| Saídas digitais | Variável, endereço `%QX0.x`, GPIO do ESP32 e valor atual (0/1) |
| Registro de eventos | Transições de estado e alarmes, com carimbo de tempo |

Atalhos de teclado: <kbd>Espaço</kbd> inicia ou pausa e <kbd>R</kbd> reinicia.

**Injetar estado inválido:** força `ESTADO = 9`, como o forçamento de variável do depurador do OpenPLC.
Com a simulação pausada, o painel fica em vermelho nas duas ruas e mostra o alarme. Ao continuar, a lógica
volta a E0 no passo seguinte (no Ladder, isso acontece na mesma varredura) e o ciclo recomeça por E1.

## Equivalência com o Ladder

As saídas são calculadas em `logica.js` com as mesmas expressões das redes do Ladder:

```
ST_En = (ESTADO = n)
LIB_A_VERDE = ST_E1 AND NOT ST_E4 AND NOT ST_E5     LIB_A_AMARELO = ST_E2 AND NOT ST_E4 AND NOT ST_E5
LIB_B_VERDE = ST_E4 AND NOT ST_E1 AND NOT ST_E2     LIB_B_AMARELO = ST_E5 AND NOT ST_E1 AND NOT ST_E2
x_VERDE = LIB_x_VERDE;  x_AMARELO = LIB_x_AMARELO AND NOT LIB_x_VERDE;  x_VERMELHO = NOT LIB_x_VERDE AND NOT LIB_x_AMARELO
```

Diferença conhecida: no CLP real, cada estado dura o tempo programado **mais uma varredura** (20 ms), porque
a transição só ocorre na varredura seguinte ao fim do temporizador. O ciclo medido no Ladder foi de 23,12 s.
O simulador web usa os tempos nominais (ciclo de 23,00 s).

## Testes

```bash
node --test 03-simulacao/simulador-web/testes/logica.test.js                # lógica (Node 18+)
python 03-simulacao/simulador-web/testes/verificar_navegador.py             # navegador real (Playwright + Chrome)
```

As capturas e o `resultado.json` da última verificação estão em `testes/capturas/`.

## Arquivos

- `index.html`: estrutura e desenho do cruzamento (SVG)
- `estilo.css`: identidade visual (azul-marinho e cinza; verde, amarelo e vermelho só nos sinais e alarmes)
- `logica.js`: máquina de estados e regras de segurança (também usada pelos testes no Node)
- `app.js`: interface, laço de tempo e diagrama de tempo
