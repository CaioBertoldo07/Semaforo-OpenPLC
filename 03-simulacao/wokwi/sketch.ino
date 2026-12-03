/*
 * ============================================================================================
 *  SIMULAÇÃO COMPORTAMENTAL PARA O WOKWI. ESTE CÓDIGO NÃO É O PROGRAMA DO PROJETO.
 * ============================================================================================
 *  O programa oficial do semáforo é o Ladder do OpenPLC (01-programacao/projeto-openplc).
 *  O Wokwi não executa projetos do OpenPLC diretamente. Este sketch existe apenas para
 *  conferir a MONTAGEM (pinos, resistores e LEDs do diagram.json) com o mesmo comportamento
 *  especificado: a mesma tabela de estados, os mesmos tempos e o mesmo intertravamento das
 *  redes Ladder. Não deve ser gravado no ESP32 no lugar do programa OpenPLC.
 *
 *  Mapeamento (igual ao projeto OpenPLC e ao esquema elétrico):
 *    A_VERMELHO %QX0.0 GPIO18 | A_AMARELO %QX0.1 GPIO19 | A_VERDE %QX0.2 GPIO21
 *    B_VERMELHO %QX0.3 GPIO22 | B_AMARELO %QX0.4 GPIO23 | B_VERDE %QX0.5 GPIO25
 *  Saídas ativas em nível alto: GPIO -> 220 ohm -> ânodo do LED -> cátodo -> GND.
 * ============================================================================================
 */

const uint8_t PIN_A_VERMELHO = 18;
const uint8_t PIN_A_AMARELO = 19;
const uint8_t PIN_A_VERDE = 21;
const uint8_t PIN_B_VERMELHO = 22;
const uint8_t PIN_B_AMARELO = 23;
const uint8_t PIN_B_VERDE = 25;

// Durações (ms) por estado: índice 0 = partida segura; 1..6 = E1..E6
const unsigned long DURACAO[7] = {1000, 10000, 2000, 1000, 7000, 2000, 1000};
const int PROXIMO[7] = {1, 2, 3, 4, 5, 6, 1};

int estado = 0;               // como ESTADO : INT := 0 no Ladder
unsigned long inicioEstado = 0;

void escreverSaidas(int e) {
  // Mesmas expressões das redes G4, G5 e G6 do Ladder
  bool st1 = e == 1, st2 = e == 2, st4 = e == 4, st5 = e == 5;
  bool libAVerde = st1 && !st4 && !st5;
  bool libAAmarelo = st2 && !st4 && !st5;
  bool libBVerde = st4 && !st1 && !st2;
  bool libBAmarelo = st5 && !st1 && !st2;

  digitalWrite(PIN_A_VERDE, libAVerde);
  digitalWrite(PIN_A_AMARELO, libAAmarelo && !libAVerde);
  digitalWrite(PIN_A_VERMELHO, !libAVerde && !libAAmarelo);
  digitalWrite(PIN_B_VERDE, libBVerde);
  digitalWrite(PIN_B_AMARELO, libBAmarelo && !libBVerde);
  digitalWrite(PIN_B_VERMELHO, !libBVerde && !libBAmarelo);
}

void setup() {
  Serial.begin(115200);
  const uint8_t pinos[] = {PIN_A_VERMELHO, PIN_A_AMARELO, PIN_A_VERDE, PIN_B_VERMELHO, PIN_B_AMARELO, PIN_B_VERDE};
  for (uint8_t p : pinos) pinMode(p, OUTPUT);
  estado = 0;
  escreverSaidas(estado);  // partida: vermelho nas duas ruas
  inicioEstado = millis();
  Serial.println("Simulacao comportamental (nao e o Ladder). Partida: E0, vermelho nas duas ruas.");
}

void loop() {
  if (estado < 0 || estado > 6) {  // estado inválido: vermelho total e volta à partida
    estado = 0;
    inicioEstado = millis();
    Serial.println("Estado invalido -> E0");
  }
  if (millis() - inicioEstado >= DURACAO[estado]) {
    estado = PROXIMO[estado];
    inicioEstado = millis();
    Serial.print("t=");
    Serial.print(millis() / 1000.0, 2);
    Serial.print(" s  -> E");
    Serial.println(estado);
  }
  escreverSaidas(estado);
  delay(10);
}
