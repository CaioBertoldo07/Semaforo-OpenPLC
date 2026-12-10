# Roteiro de defesa (3 a 4 minutos)

> Fale com suas palavras; o texto é um guia. Tempo aproximado entre colchetes. Tenha abertos: o projeto no OpenPLC
> Editor (ou o PDF das redes em `01-programacao/ladder-capturas/`), o simulador web
> (`03-simulacao/simulador-web/index.html`) e o diagrama de tempo.

---

**1. O problema [0:00 – 0:30]**

"Meu projeto é o controle de um semáforo de cruzamento entre a Rua A e a Rua B, programado em Ladder no OpenPLC
para rodar num ESP32. Cada rua tem três LEDs: vermelho, amarelo e verde. A exigência principal é de segurança:
as duas ruas nunca podem ter verde ou amarelo ao mesmo tempo, e sempre há um segundo de vermelho nas duas antes
de liberar a outra rua."

**2. A sequência [0:30 – 1:00]** — *mostre a tabela de estados ou o diagrama de tempo*

"O ciclo tem seis estados e dura 23 segundos: Rua A verde por 10 s, amarelo por 2 s, vermelho total por 1 s;
depois Rua B verde por 7 s, amarelo por 2 s e vermelho total por 1 s, e volta ao início. Na partida, o programa
fica 1 segundo em vermelho total antes do primeiro verde — esse é o estado zero, de partida segura."

**3. Como o Ladder foi organizado [1:00 – 2:00]** — *mostre as redes no editor ou no PDF*

"Usei uma variável inteira, ESTADO, e organizei as 33 redes em seis grupos, na ordem em que o CLP executa:

1. **Decodificação:** sete comparadores EQ transformam ESTADO em bits — ST_E0 até ST_E6. Isso garante que só um
   estado fica ativo por varredura.
2. **Temporizadores:** cada estado tem o seu TON independente; quando o estado acaba, a entrada do TON cai e ele é
   zerado sozinho.
3. **Transições:** quando o estado está ativo e o seu TON terminou, um bloco MOVE grava o próximo estado.
4. **Intertravamento:** antes das saídas, calculo permissões internas. Por exemplo, o verde da Rua A só é liberado
   em E1 **e** se a Rua B não estiver em E4 nem E5. Aqui também fica a proteção contra estado inválido: se nenhum
   ST_E estiver ativo, ESTADO volta para zero.
5. e 6. **Saídas:** uma única bobina por lâmpada. O vermelho acende sempre que não houver verde nem amarelo —
   então o estado seguro é o padrão: qualquer situação não prevista resulta em vermelho."

**4. Endereços e circuito [2:00 – 2:30]** — *mostre o esquema elétrico*

"As saídas usam os endereços %QX0.0 a %QX0.5, ligados aos GPIOs 18, 19, 21, 22, 23 e 25 do ESP32. Cada LED tem
um resistor de 220 Ω, o que dá cerca de 5 a 7 mA por LED, bem dentro do limite do pino."

**5. Como foi testado [2:30 – 3:30]** — *rode o simulador web; clique em 'Injetar estado inválido'*

"O projeto foi compilado pelo próprio OpenPLC Editor e executado no simulador oficial dele, lendo as variáveis pelo
depurador. Rodei quatro ciclos completos: nenhuma amostra com conflito, cada estado com o tempo programado mais
20 milissegundos — que é uma varredura do CLP —, então o ciclo real deu 23,12 s. Também forcei valores inválidos
em ESTADO, como 9 e −1: as duas ruas ficaram em vermelho e o programa voltou para a partida segura.

Este painel web é uma simulação comportamental em JavaScript, para visualizar — ele não executa o Ladder, mas usa
as mesmas expressões de intertravamento. Já no Wokwi, o que roda é o meu Ladder: compilei o projeto para o ESP32
DOIT DEVKIT V1 no OpenPLC e carreguei o firmware no ESP32 virtual, com os LEDs nos GPIOs 18 a 25."

**6. Circuito físico e próximos passos [3:30 – 4:00]**

"Depois montei o circuito de verdade e gravei na placa o firmware que o OpenPLC compilou a partir do Ladder. Usei um
LED azul no lugar do verde. Medindo o vídeo quadro a quadro, a Rua B ficou liberada por 7 segundos, e cada passagem
pelo amarelo e pelo vermelho total durou 3 segundos, como programado. O vídeo cobre menos de um ciclo, então E1 e o
ciclo completo eu não medi na placa. Como próximo passo, eu verificaria na placa o que acontece com as saídas quando
o CLP é parado, porque no simulador elas apagam."

---

### Dicas

- Se perguntarem algo que não está no roteiro, use `perguntas-e-respostas.md`.
- Ao mostrar o simulador web, deixe claro **antes** de clicar que é uma simulação comportamental.
- O número que mais impressiona é: **21.503 amostras sem nenhuma violação de segurança** no programa compilado.
