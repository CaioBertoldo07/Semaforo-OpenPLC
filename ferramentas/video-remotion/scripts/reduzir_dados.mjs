// Reduz os traços medidos (06-testes/tracos) e as leituras do Wokwi aos pontos de mudança usados nas animações.
// Saídas: src/dados/tracoA.json, src/dados/tracoB.json, src/dados/wokwiAmostras.json
import { readFileSync, writeFileSync } from "node:fs";

const raiz = "../..";
for (const [arq, nome] of [["traco-A-partida-4-ciclos.json", "tracoA"], ["traco-B-estados-invalidos.json", "tracoB"]]) {
  const d = JSON.parse(readFileSync(`${raiz}/06-testes/tracos/${arq}`, "utf8"));
  const mudancas = [];
  let ant = null;
  for (const s of d.samples) {
    const l = [s.A_VERMELHO, s.A_AMARELO, s.A_VERDE, s.B_VERMELHO, s.B_AMARELO, s.B_VERDE].join("");
    const k = `${s.ESTADO}|${l}|${s.ESTADO_INVALIDO}`;
    if (k !== ant) mudancas.push([s.t_ms, s.ESTADO, l, s.ESTADO_INVALIDO]);
    ant = k;
  }
  writeFileSync(`src/dados/${nome}.json`, JSON.stringify({ fonte: `06-testes/tracos/${arq}`, fim_ms: d.samples.at(-1).t_ms, eventos: d.events ?? [], mudancas }));
  console.log(nome, mudancas.length, "mudanças");
}
const w = JSON.parse(readFileSync("public/clips/wokwi-ladder-amostras.json", "utf8"));
writeFileSync("src/dados/wokwiAmostras.json", JSON.stringify(w.amostras.map((a) => [a.video_s, a.leds, a.sim])));
console.log("wokwi", w.amostras.length, "leituras");
