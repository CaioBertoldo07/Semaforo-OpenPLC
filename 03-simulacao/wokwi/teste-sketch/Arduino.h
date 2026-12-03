#pragma once
#include <stdint.h>
#define OUTPUT 1
unsigned long millis();
void pinMode(uint8_t, uint8_t);
void digitalWrite(uint8_t, bool);
void delay(unsigned long);
struct SerialStub { void begin(long){} void print(const char*){} void print(double,int){} void println(const char*){} void println(int){} };
extern SerialStub Serial;
