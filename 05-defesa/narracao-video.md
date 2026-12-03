# Texto da narração do vídeo

Duração estimada: **3 min 30 s a 4 min**, em ritmo de fala calmo. Cada cena diz o que vai aparecer na tela. Leia
em voz alta só o texto que vem depois de **Fala:**.

## Como gravar

- **Grave tudo em um arquivo só**, na ordem das cenas.
- **Faça uma pausa de uns 2 segundos entre as cenas.** É por essas pausas que eu corto e sincronizo o vídeo.
- **Errou?** Pare, respire e repita a frase inteira. Eu corto a versão errada na edição.
- **Celular serve.** Use um lugar silencioso, com o celular a uns 20 cm da boca. Evite cômodo com eco, como
  banheiro ou sala vazia.
- **Formatos:** `.m4a`, `.mp3` ou `.wav`. Salve em `05-defesa/video/` ou me passe o caminho do arquivo.

**Pronúncia:**

| Escrito | Fale |
|---|---|
| %QX0.0 | "Q X zero ponto zero" |
| GPIO | "GPIO" (gê-pê-í-ô) |
| TON | "T-O-N" ou "temporizador" |
| 220 Ω | "duzentos e vinte ohms" |
| ST_E0 | "E zero" |

---

## Cena 1 — Abertura (~15 s)

**Na tela:** título do projeto, seu nome, UEA, disciplina.

**Fala:**
Olá. Eu sou o Caio Bertoldo Bezerra, e este é o meu projeto de Automação Industrial, na UEA: um semáforo de
cruzamento entre duas ruas, programado em Ladder no OpenPLC e executado em um ESP32.

## Cena 2 — O problema (~20 s)

**Na tela:** o cruzamento com os dois semáforos.

**Fala:**
Cada rua, a Rua A e a Rua B, tem um semáforo com três luzes: vermelho, amarelo e verde. A regra mais importante é
a de segurança: as duas ruas nunca podem ter verde ou amarelo ao mesmo tempo. E, antes de liberar uma rua, as
duas ficam um segundo no vermelho.

## Cena 3 — A sequência (~30 s)

**Na tela:** tabela dos estados e diagrama de tempo com o cursor andando.

**Fala:**
O ciclo tem seis estados e dura vinte e três segundos. A Rua A fica verde por dez segundos e amarela por dois.
Depois, as duas ruas ficam vermelhas por um segundo. Então a Rua B fica verde por sete segundos, amarela por dois,
e de novo vermelho nas duas por um segundo. E o ciclo recomeça. Quando o CLP liga, existe ainda o estado zero: um
segundo de vermelho nas duas ruas antes do primeiro verde.

## Cena 4 — O programa Ladder (~55 s)

**Na tela:** as redes no OpenPLC Editor, destacando um grupo de cada vez.

**Fala:**
O programa tem trinta e três redes Ladder, organizadas em seis grupos, na ordem em que o CLP executa.

Uma variável inteira, chamada ESTADO, guarda em que passo o semáforo está. Comparadores transformam esse número
em bits, de E zero a E seis. Assim, só um estado pode estar ativo por vez.

Cada estado tem o seu temporizador, com o seu próprio tempo. Quando o tempo acaba, um bloco MOVE grava o
próximo estado.

Antes das saídas, o programa calcula as permissões de intertravamento. O verde da Rua A só é liberado se a Rua B
não estiver em verde nem em amarelo, e vice-versa. Se ESTADO tiver um valor inválido, o programa volta para o
estado zero.

Por último, as saídas. O vermelho acende sempre que não houver verde nem amarelo. Ou seja: em qualquer situação
não prevista, o semáforo fica no vermelho.

## Cena 5 — O circuito (~25 s)

**Na tela:** esquema elétrico e montagem na protoboard.

**Fala:**
No circuito, as seis lâmpadas são LEDs ligados às saídas Q X zero ponto zero até zero ponto cinco. Elas
correspondem aos GPIOs dezoito, dezenove, vinte e um, vinte e dois, vinte e três e vinte e cinco do ESP32. Cada
LED tem um resistor de duzentos e vinte ohms, o que dá de cinco a sete miliampères, bem dentro do limite do pino.

## Cena 6 — Testes no simulador do OpenPLC (~30 s)

**Na tela:** diagrama de tempo medido e os números dos testes.

**Fala:**
Para testar, compilei o projeto no próprio OpenPLC Editor e executei no simulador dele, lendo as variáveis pelo
depurador. Foram quatro ciclos completos, cinco injeções de estado inválido e testes de parar e religar o CLP. Em
mais de vinte e uma mil amostras, não houve nenhuma violação de segurança. Cada estado durou o tempo programado
mais vinte milissegundos, que é uma varredura do CLP. Por isso o ciclo real ficou em vinte e três vírgula doze
segundos.

## Cena 7 — O Ladder no ESP32 virtual (~25 s)

**Na tela:** capturas do Wokwi, com a Rua A verde e depois a Rua B verde.

**Fala:**
Depois, compilei o mesmo Ladder para a placa ESP32 e carreguei o firmware num ESP32 virtual, no simulador Wokwi,
com o mesmo circuito. O semáforo partiu com um segundo de vermelho nas duas ruas e repetiu o ciclo de vinte e três
segundos. Em mais de três mil e seiscentas leituras dos LEDs, as duas ruas nunca ficaram liberadas ao mesmo tempo.

## Cena 8 — Painel web (~15 s)

**Na tela:** o simulador web rodando.

**Fala:**
Também fiz um painel supervisório web, para visualizar o funcionamento. Ele é uma simulação em JavaScript e não
executa o Ladder, mas usa as mesmas regras de intertravamento.

## Cena 9 — Fechamento (~20 s)

**Na tela:** resumo do que foi validado e do que está pendente.

**Fala:**
O que ainda falta é a parte física: montar o circuito, gravar o programa no ESP32 real e cronometrar os tempos.
Por isso, não apresento nenhum resultado de hardware. A lógica, porém, já foi validada no simulador do OpenPLC e
no ESP32 virtual. Obrigado.
