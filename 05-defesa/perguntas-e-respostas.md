# Perguntas prováveis e respostas

Respostas curtas primeiro; o "por quê" vem logo depois, para você entender e não decorar.

---

## Sobre a lógica

**1. Por que usar uma variável inteira ESTADO em vez de bobinas SET/RESET para cada estado?**
Com um inteiro, só existe **um** valor por vez — é impossível ter dois estados ativos ao mesmo tempo. Com bobinas
SET/RESET, um erro de lógica poderia deixar duas bobinas setadas. Os comparadores EQ convertem o inteiro em bits
(ST_E0…ST_E6) para usar contatos normais no Ladder.

**2. Por que um TON para cada estado, e não um só?**
Cada estado tem seu tempo (10, 2, 1, 7, 2, 1 s) e o seu TON zera sozinho quando o estado termina (a entrada IN
cai). Fica simples de ler e de ajustar, e um temporizador nunca "carrega" tempo de outro estado.

**3. Como você garante uma só transição por varredura?**
Os bits ST_E são calculados no **início** da varredura (grupo 1). As redes de transição (grupo 3) usam esses bits,
e não o ESTADO recém-escrito. Mesmo que uma transição grave um novo valor, as outras redes da mesma varredura
continuam vendo o estado antigo nos bits ST_E — o novo só é decodificado na varredura seguinte. Nos testes, nunca
houve mais de um ST_E ativo e nenhum estado foi pulado.

**4. O que acontece se ESTADO assumir um valor inválido (por ruído, erro, forçamento)?**
Nenhum ST_E fica ativo, então: (a) nenhuma permissão de verde/amarelo é liberada e as duas ruas ficam em vermelho;
(b) a rede ESTADO_INVALIDO (todos os ST_E negados) liga e um MOVE grava 0 em ESTADO; (c) o ciclo recomeça pela
partida segura. Testei com 9, −1, 7, 100 e 8 no simulador do OpenPLC: 5 de 5 aprovados.

**5. Por que o vermelho é calculado como "não verde e não amarelo"?**
Porque o vermelho é o estado seguro. Se algo der errado e nenhuma permissão estiver ativa, o vermelho acende
automaticamente. É o princípio de "falha segura" (*fail-safe*) aplicado à lógica.

**6. As permissões LIB_ não são redundantes, já que cada estado só acende a sua rua?**
Elas são uma **segunda barreira**. Mesmo que um erro futuro de edição ative um estado da Rua B junto com um da Rua
A, o verde da Rua A só é liberado se a Rua B não estiver em verde/amarelo (E4/E5), e vice‑versa. É o
intertravamento exigido, calculado antes das saídas e sem dependência circular entre bobinas.

**7. Por que o amarelo tem o contato "não verde" em série?**
Garante exclusividade na mesma rua: mesmo que as duas permissões (verde e amarelo) ficassem ativas por erro, só o
verde acenderia. Assim cada rua tem sempre exatamente uma lâmpada acesa.

**8. Por que existe o estado E0 se o ciclo é de E1 a E6?**
É a partida segura: ao ligar, o CLP fica 1 s em vermelho nas duas ruas antes de liberar a Rua A. Também é o
destino da recuperação de estado inválido. Ele está fora do ciclo de 23 s.

## Sobre tempos

**9. O ciclo deveria ter 23 s, mas você mediu 23,12 s. Está errado?**
Não; é o efeito da varredura. A tarefa roda a cada 20 ms. Quando o TON termina, a transição grava o novo estado,
mas ele só é decodificado na varredura seguinte — então cada estado dura o tempo do TON **+ 20 ms**. São 6 estados
× 20 ms = 120 ms por ciclo (0,52 %). É determinístico e invisível a olho nu. Se fosse necessário 23,00 s exatos,
bastaria programar cada TON 20 ms mais curto (ex.: `T#9980ms`).

**10. Qual é o tempo de varredura e por que 20 ms?**
A tarefa cíclica foi configurada com `T#20ms`, padrão adequado para um semáforo (resolução muito menor que o menor
tempo do ciclo, 1 s) sem sobrecarregar o microcontrolador.

## Sobre hardware

**11. Por que resistor de 220 Ω?**
Com 3,3 V do GPIO e queda de 1,8–2,2 V no LED, sobra cerca de 1,1–1,5 V no resistor: I = V/R ≈ 5–7 mA. É o
suficiente para o LED acender bem e fica muito abaixo do limite de corrente do pino do ESP32.

**12. Por que esses GPIOs (18, 19, 21, 22, 23, 25)?**
São saídas de uso geral. Evitei pinos de *strapping* (0, 2, 5, 12, 15), que influenciam o boot; pinos da memória
flash (6 a 11); e pinos só de entrada (34 a 39).

**13. Como o endereço %QX0.0 vira o GPIO18?**
No OpenPLC, o endereço é abstrato. Quem liga o endereço ao pino é o **mapeamento de pinos** da placa (Device → Pin
Mapping no editor). No projeto estão cadastradas as saídas 18, 19, 21, 22, 23 e 25, nessa ordem, para %QX0.0 a
%QX0.5. O mapeamento padrão do pacote ESP32 é outro: ele põe as saídas nos GPIOs 2, 4, 5, 12… Na compilação, o
editor gera `PINMASK_DOUT 18, 19, 21, 22, 23, 25`, e o runtime escreve `%QX0.i` no i-ésimo pino dessa lista. No
Wokwi, os LEDs certos acenderam. Na placa real, a sequência gravada em vídeo também bate com esse mapeamento.
Mas não forcei cada saída pelo depurador para conferir pino a pino (teste F7).

**14. O que acontece se faltar energia ou o ESP32 reiniciar?**
ESTADO tem valor inicial 0 e não é persistente, então o programa sempre reinicia em E0 (vermelho total). Testado no
simulador com duas partidas a frio e com STOP/RUN. Na placa real, não gravei a partida nem testei o reset.

## Sobre validação

**15. Como você sabe que o Ladder funciona?**
Testei em três etapas:
- **Simulador do OpenPLC Editor (v4.4.0).** O programa foi compilado pelo próprio editor e rodou no simulador
  oficial, que executa o mesmo código gerado pelo compilador. Li as variáveis pelo depurador oficial a cada 10 ms,
  durante 4 ciclos, com injeção de falhas e STOP/RUN: 21.503 amostras e nenhuma violação.
- **ESP32 virtual do Wokwi.** O firmware compilado para o ESP32 rodou com os pinos certos.
- **Circuito físico.** Gravei a placa com esse firmware e filmei os LEDs a 60 quadros por segundo. Medindo quadro a
  quadro, a Rua B ficou liberada por 7,00 s, as transições duraram 3,00 s e 3,02 s, e nenhum quadro mostrou as duas
  ruas liberadas.

O vídeo cobre menos de um ciclo. Na placa real, não medi E1, o ciclo completo, a partida nem o comportamento das
saídas no STOP.

**16. O simulador web executa o seu Ladder?**
Não. É uma simulação comportamental em JavaScript, feita para visualização. Ela usa as mesmas expressões de
intertravamento do Ladder e foi testada separadamente (12 testes de lógica e 4.711 verificações em navegador). O
painel avisa isso no topo e no rodapé.

**17. E o Wokwi? Ele roda o seu Ladder?**
Sim. Compilei o projeto no OpenPLC Editor para a placa ESP32-DOIT DEVKIT V1, o que gera o firmware do runtime
OpenPLC com o meu Ladder embutido. Depois carreguei esse firmware no ESP32 virtual do Wokwi, com a mesma montagem
do `diagram.json`. Resultado: partida com 1 s de vermelho nas duas ruas, ciclo de cerca de 23,1 s e nenhuma
leitura com as duas ruas liberadas. Antes disso, havia um sketch C++ apenas comportamental para o Wokwi, que
continua na pasta como alternativa. Depois gravei o mesmo firmware no ESP32 real (pergunta 21).

**18. Qual a diferença entre o Ladder e o arquivo semaforo.st?**
O `.st` foi **gerado pelo transpilador do OpenPLC Editor** a partir do Ladder, como material extra para leitura. O
programa oficial é o Ladder. As variáveis `_TMP_*` do ST são criadas pelo editor para os blocos EQ e MOVE.

**19. O que você melhoraria?**
(1) Botão de pedestre e modo noturno (amarelo piscante) como novos estados; (2) supervisão do STOP para manter
vermelho no hardware (por exemplo, um relé de segurança externo ou LEDs vermelhos ligados por lógica negada);
(3) compensar os 20 ms de varredura nos TON se o tempo exato fosse requisito; (4) completar os testes físicos: filmar
três ciclos inteiros e a partida, e testar STOP, reset e estado inválido pelo depurador na placa real.

**20. Por que o OpenPLC Editor foi executado a partir do código-fonte?**
No início, o instalador oficial estava bloqueado pelo Controle Inteligente de Aplicativos do Windows desta
máquina. Por isso usei o código-fonte oficial da mesma versão (v4.4.0). Depois instalei o editor pelo instalador
oficial, e a versão instalada compilou o mesmo projeto sem erros. O arquivo é o formato nativo do editor.

**21. Você testou na placa real? Como mediu os tempos?**
Sim. Montei o ESP32 com os seis LEDs na protoboard e gravei na placa o firmware que o OpenPLC Editor compilou a
partir do Ladder. Filmei com o celular a 60 quadros por segundo. Depois um script em OpenCV
(`06-testes/medir_video_hardware.py`) encontrou, quadro a quadro, quando o LED de liberação de cada rua acendia e
apagava, com resolução de cerca de 17 ms. Os resultados:
- Rua B liberada por 7,00 s;
- amarelo + vermelho total por 3,00 s, na passagem de A para B;
- amarelo + vermelho total por 3,02 s, na passagem de B para A;
- 0 quadros com as duas ruas liberadas.

O vídeo cobre menos de um ciclo, por isso E1 e o ciclo de 23 s não foram medidos no hardware.

**22. Por que o LED da rua liberada é azul?**
Não tinha LED verde na hora da montagem, então usei um azul nas duas ruas. A lógica, os pinos e o resistor são os
mesmos: só muda a cor da lâmpada. Num semáforo de verdade seria verde.
