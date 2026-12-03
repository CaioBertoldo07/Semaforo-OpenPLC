#include "Arduino.h"
#include <stdio.h>
static unsigned long agora = 0;
static bool pinos[40];
SerialStub Serial;
unsigned long millis() { return agora; }
void pinMode(uint8_t, uint8_t) {}
void digitalWrite(uint8_t p, bool v) { pinos[p] = v; }
void delay(unsigned long ms) { agora += ms; }
void setup(); void loop();
int main() {
  setup();
  const int P[6] = {18, 19, 21, 22, 23, 25};
  char ant[7] = "";
  for (int i = 0; i < 100000 && agora <= 1000 + 3 * 23000 + 100; i++) {
    loop();
    char cur[7];
    for (int k = 0; k < 6; k++) cur[k] = pinos[P[k]] ? '1' : '0';
    cur[6] = 0;
    bool mudou = false;
    for (int k = 0; k < 6; k++) if (cur[k] != ant[k]) mudou = true;
    if (mudou) { printf("%lu %s\n", agora, cur); for (int k = 0; k < 7; k++) ant[k] = cur[k]; }
  }
  return 0;
}
