// Legendas: frases transcritas da narração (Whisper large-v3-turbo, local) e revisadas à mão.
// Tempos em segundos do áudio original; cada frase é quebrada em páginas de até ~84 caracteres,
// com o tempo dividido proporcionalmente ao número de caracteres.
import { h2o, s2o } from "./tempo";

const FRASES: [number, number, string][] = [
  [0.7, 4.32, "Olá, eu sou Caio Bertoldo e esse é meu projeto de Automação Industrial na UEA:"],
  [4.98, 11.86, "um semáforo de cruzamento de duas ruas, programado em Ladder no OpenPLC e executado em um ESP32."],
  [13.52, 18.8, "Cada rua, a Rua A e a Rua B, tem um semáforo com três luzes: vermelho, amarelo e verde."],
  [19.4, 21.76, "A regra mais importante é a de segurança:"],
  [22.46, 25.48, "as duas ruas nunca podem ter verde ou amarelo ao mesmo tempo."],
  [25.88, 30.06, "E, antes de liberar uma rua, as duas ficam um segundo no vermelho."],
  [32.18, 35.56, "O ciclo tem seis estados e dura 23 segundos."],
  [35.92, 39.8, "A Rua A fica verde por 10 segundos e amarela por 2."],
  [40.52, 43.96, "Depois, as duas ruas ficam vermelhas por um segundo."],
  [44.64, 52.68, "Então, a Rua B fica verde por 7 segundos, amarela por 2, e de novo vermelho nas duas por um segundo."],
  [53.3, 54.24, "E o ciclo recomeça."],
  [54.88, 62.44, "Quando o CLP liga, existe ainda o estado zero: um segundo de vermelho nas duas ruas antes do primeiro verde."],
  [64.22, 71.6, "O programa tem 33 redes Ladder, organizadas em 6 grupos, na ordem em que o CLP executa."],
  [72.16, 79.68, "Uma variável inteira, chamada ESTADO, guarda em que passo o semáforo está."],
  [81.0, 91.72, "Comparadores transformam esse número em bits, de E0 a E6. Assim, só um estado pode estar ativo por vez."],
  [93.06, 96.16, "Cada estado tem o seu temporizador, com o seu próprio tempo."],
  [96.86, 101.0, "Quando o tempo acaba, o bloco MOVE grava o próximo estado."],
  [102.12, 105.76, "Antes das saídas, o programa calcula as permissões de intertravamento."],
  [106.56, 112.3, "O verde da Rua A só é liberado se a Rua B não estiver em verde nem amarelo, e vice-versa."],
  [112.86, 116.4, "Se ESTADO tiver um valor inválido, o programa volta para o estado zero."],
  [119.32, 120.32, "Por último, as saídas."],
  [120.42, 123.38, "O vermelho acende sempre que não houver verde nem amarelo."],
  [123.88, 128.0, "Ou seja: em qualquer situação não prevista, o semáforo fica no vermelho."],
  [129.06, 138.0, "No circuito, as seis lâmpadas são LEDs ligados às saídas %QX0.0 até %QX0.5."],
  [139.48, 147.9, "Elas correspondem aos GPIOs 18, 19, 21, 22, 23 e 25 do ESP32."],
  [148.42, 157.3, "Cada LED tem um resistor de 220 Ω, o que dá de 5 a 7 mA, bem dentro do limite do pino."],
  [157.86, 167.52, "Para testar, compilei o projeto no próprio OpenPLC Editor e executei no simulador dele, lendo as variáveis pelo depurador."],
  [167.84, 174.38, "Foram 4 ciclos completos, 5 injeções de estado inválido e testes de parar e religar o CLP."],
  [175.38, 180.78, "Em mais de 21 mil amostras, não houve nenhuma violação de segurança."],
  [181.48, 188.2, "Cada estado durou o tempo programado mais 20 milissegundos, o que é uma varredura do CLP."],
  [188.48, 192.9, "Por isso, o ciclo real ficou em 23,12 segundos."],
  [193.98, 204.46, "Depois, compilei o mesmo Ladder para a placa ESP32 e carreguei o firmware num ESP32 virtual, o simulador Wokwi, com o mesmo circuito."],
  [204.66, 213.7, "O semáforo partiu com um segundo de vermelho nas duas ruas e repetiu o ciclo de 23 segundos, em mais de 3.600 leituras dos LEDs."],
  [214.18, 217.26, "As duas ruas nunca ficaram liberadas ao mesmo tempo."],
  [218.5, 221.98, "Também fiz um painel supervisório web para visualizar o funcionamento."],
  [222.3, 227.62, "Ele é uma simulação em JavaScript e não executa o Ladder, mas usa as mesmas regras de intertravamento."],
];

// Falas do circuito físico (public/narracao-hardware.ogg), tempos dessa gravação. Transcritas com o mesmo Whisper e
// revisadas à mão.
const FRASES_HW: [number, number, string][] = [
  [0.8, 7.6, "Depois do simulador, montei o circuito de verdade: o ESP32 ligado ao computador pelo USB e os seis LEDs na protoboard,"],
  [8.08, 10.6, "cada um com seu resistor de 220 Ω."],
  [10.78, 16.9, "Gravei na placa o mesmo firmware que o OpenPLC Editor compilou a partir do Ladder."],
  [17.08, 21.2, "Como não tinha LED verde, usei um LED azul para indicar a rua liberada."],
  [21.72, 28.6, "Aqui dá pra ver a sequência: a Rua A liberada, o amarelo, as duas no vermelho e então a Rua B."],
  [28.96, 36.7, "Medindo pelo vídeo, quadro a quadro, a Rua B ficou liberada por 7 segundos, e cada passagem pelo amarelo e pelo vermelho nas duas durou 3 segundos, como programado."],
  [37.92, 46.4, "Com isso, o semáforo foi testado em três etapas: no simulador do OpenPLC, no ESP32 virtual e no circuito físico."],
  [47.34, 47.9, "Obrigado."],
];

const MAX = 84;
const paginar = (texto: string): string[] => {
  if (texto.length <= MAX) return [texto];
  const n = Math.ceil(texto.length / MAX);
  const alvo = texto.length / n;
  const palavras = texto.split(" ");
  const paginas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const cand = atual ? `${atual} ${p}` : p;
    // quebra perto do tamanho-alvo, preferindo depois de pontuação
    if (atual && (cand.length > MAX || (atual.length >= alvo * 0.8 && /[,.:;]$/.test(atual)) || atual.length >= alvo * 1.05)) {
      paginas.push(atual);
      atual = p;
    } else atual = cand;
  }
  if (atual) paginas.push(atual);
  return paginas;
};

export type Pagina = { texto: string; ini: number; fim: number }; // segundos do vídeo final

export const PAGINAS: Pagina[] = (() => {
  const out: Pagina[] = [];
  const todas = [...FRASES.map((x) => [...x, s2o] as const), ...FRASES_HW.map((x) => [...x, h2o] as const)];
  for (const [a, b, texto, conv] of todas) {
    const pags = paginar(texto);
    const total = pags.reduce((s, p) => s + p.length, 0);
    let t = a;
    for (const p of pags) {
      const d = ((b - a) * p.length) / total;
      out.push({ texto: p, ini: conv(t), fim: conv(t + d) });
      t += d;
    }
  }
  out.sort((x, y) => x.ini - y.ini);
  // mantém a legenda na tela até a próxima, se a pausa for curta (evita piscar)
  for (let i = 0; i < out.length; i++) {
    const prox = out[i + 1]?.ini ?? out[i].fim + 1.2;
    out[i].fim = prox - out[i].fim < 1.0 ? prox : out[i].fim + 0.35;
  }
  return out;
})();
