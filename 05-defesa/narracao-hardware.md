# Narração extra: o circuito físico

Duas falas novas para o vídeo de apresentação. A primeira acompanha o seu vídeo do hardware
(`hardware fisico/video-hardware.mp4`, 33 s). A segunda substitui o fechamento atual, que diz que ainda falta a
parte física.

## Antes de gravar: confirme 2 pontos

O texto depende das respostas. Se alguma for diferente, me avise e eu ajusto.

1. **Cor do LED de liberação.** No vídeo, o LED que acende quando a rua está liberada aparece **azul**, e não
   verde. Se você usou um LED azul no lugar do verde, grave a frase marcada com **[azul]**. Se o LED é verde e só
   aparece azul na câmera, pule essa frase.
2. **Firmware.** O texto diz que o ESP32 está rodando o firmware compilado pelo OpenPLC Editor a partir do
   Ladder, o mesmo que rodou no Wokwi. Só grave assim se foi isso que você gravou na placa.

## Como gravar

- Grave as duas falas no mesmo arquivo, nesta ordem, com uns 2 segundos de pausa entre elas.
- Use o mesmo lugar e o mesmo celular da narração anterior, para o som ficar parecido.
- Errou? Repita a frase inteira; eu corto na edição.

---

## Fala 1 — O circuito físico (~30 s)

**Na tela (o seu vídeo, sem o som original):**

| Tempo do vídeo | O que aparece |
|---|---|
| 0–6 s | você na bancada, com a protoboard e o notebook |
| 7–29 s | close nos LEDs: Rua A liberada, amarelo, vermelho nas duas, Rua B liberada, amarelo, vermelho nas duas, Rua A de novo |
| 30–33 s | você de volta no plano aberto, com o joinha |

**Fala:**
Depois do simulador, montei o circuito de verdade: o ESP32 ligado ao computador pelo USB, e os seis LEDs na
protoboard, cada um com o seu resistor de duzentos e vinte ohms. Gravei na placa o mesmo firmware que o OpenPLC
Editor compilou a partir do Ladder.
**[azul]** Como eu não tinha LED verde, usei um LED azul para indicar a rua liberada.
Aqui dá para ver a sequência: a Rua A liberada, o amarelo, as duas no vermelho, e então a Rua B. Medindo pelo
vídeo, quadro a quadro, a Rua B ficou liberada por sete segundos, e cada passagem pelo amarelo e pelo vermelho
nas duas durou três segundos, como programado.

## Fala 2 — Novo fechamento (~15 s)

Substitui o trecho atual: "O que falta ainda é a parte física... não apresento nenhum resultado de hardware. A
lógica, porém, já foi validada no simulador do OpenPLC e no ESP32 virtual. Obrigado."

**Na tela:** resumo do que foi validado.

**Fala:**
Com isso, o semáforo foi testado em três etapas: no simulador do OpenPLC, no ESP32 virtual e no circuito físico.
O próximo passo é cronometrar o ciclo completo de vinte e três segundos na placa, com uma gravação mais longa.
Obrigado.

---

## De onde vêm os números da Fala 1

Medidos no seu vídeo com `06-testes/medir_video_hardware.py`. O resultado está em
`06-testes/resultado-video-hardware.json`.

| Trecho | Programado | Medido no vídeo |
|---|---|---|
| Rua A deixa de estar liberada → Rua B liberada (E2 + E3) | 3 s | 3,00 s |
| Rua B liberada (E4) | 7 s | 7,00 s |
| Rua B deixa de estar liberada → Rua A liberada (E5 + E6) | 3 s | 3,02 s |

- **Precisão:** o vídeo tem 60 quadros por segundo, então cada borda tem cerca de 0,02 s de incerteza.
- **Segurança:** nos 1.320 quadros em close, o LED de liberação nunca acendeu nas duas ruas ao mesmo tempo.
- **O que não deu para medir:**
  - o tempo da Rua A liberada (E1), porque o vídeo não mostra o início dele em close;
  - o amarelo e o vermelho nas duas separadamente, porque a câmera não distingue bem esses LEDs;
  - o ciclo completo de 23 s, porque o trecho em close não cobre um ciclo inteiro;
  - a partida com 1 s de vermelho (E0), que não aparece no vídeo.

  Por isso a narração não fala desses tempos.
