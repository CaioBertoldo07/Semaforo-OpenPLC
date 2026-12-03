/*
 * Testes da lógica do SIMULADOR WEB (simulação comportamental, não o Ladder).
 * Executar:  node --test 03-simulacao/simulador-web/testes/
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logica.js');

const PASSO = 10; // ms — resolução da verificação

/** Executa a máquina por `ms` em passos de PASSO e devolve amostras {t, estado, s}. */
function executar(m, ms) {
  const amostras = [];
  for (let t = 0; t < ms; t += PASSO) {
    amostras.push({ t: m.tempoTotal, estado: m.estado, s: m.saidas() });
    m.avancar(PASSO);
  }
  return amostras;
}

/** Agrupa amostras consecutivas com o mesmo estado: [{estado, inicio, dur}]. */
function segmentos(amostras) {
  const seg = [];
  for (const a of amostras) {
    const u = seg[seg.length - 1];
    if (u && u.estado === a.estado) u.dur += PASSO;
    else seg.push({ estado: a.estado, inicio: a.t, dur: PASSO });
  }
  return seg;
}

test('tabela: seis estados, ciclo de 23 s e marcos 0/10/12/13/20/22/23', () => {
  assert.equal(L.ESTADOS.length, 6);
  assert.equal(L.CICLO_MS, 23000);
  const marcos = [0, ...L.ESTADOS.map((e) => L.INICIO[e.n] + e.dur)];
  assert.deepEqual(marcos, [0, 10000, 12000, 13000, 20000, 22000, 23000]);
});

test('saídas de cada estado conferem com a especificação', () => {
  const esperado = {
    0: ['A_VERMELHO', 'B_VERMELHO'],
    1: ['A_VERDE', 'B_VERMELHO'],
    2: ['A_AMARELO', 'B_VERMELHO'],
    3: ['A_VERMELHO', 'B_VERMELHO'],
    4: ['A_VERMELHO', 'B_VERDE'],
    5: ['A_VERMELHO', 'B_AMARELO'],
    6: ['A_VERMELHO', 'B_VERMELHO'],
  };
  for (const [n, ativas] of Object.entries(esperado)) {
    const s = L.saidas(Number(n));
    const acesas = Object.keys(s).filter((k) => s[k]).sort();
    assert.deepEqual(acesas, [...ativas].sort(), `estado ${n}`);
  }
});

test('valores inválidos de ESTADO resultam em vermelho nas duas ruas', () => {
  for (const v of [-1, 7, 8, 9, 100, 32767, -32768]) {
    const s = L.saidas(v);
    assert.ok(s.A_VERMELHO && s.B_VERMELHO, `ESTADO=${v}`);
    assert.ok(!s.A_VERDE && !s.A_AMARELO && !s.B_VERDE && !s.B_AMARELO, `ESTADO=${v}`);
  }
});

test('partida: 1 s de vermelho total e depois E1', () => {
  const m = new L.Maquina();
  const seg = segmentos(executar(m, 1500));
  assert.equal(seg[0].estado, 0);
  assert.equal(seg[0].dur, 1000);
  assert.equal(seg[1].estado, 1);
});

test('três ciclos completos: sequência, durações e total de 23 s por ciclo', () => {
  const m = new L.Maquina();
  const seg = segmentos(executar(m, 1000 + 3 * 23000 + 500));
  const ciclo = seg.slice(1, 1 + 18);
  assert.deepEqual(ciclo.map((s) => s.estado), [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6]);
  for (const s of ciclo) assert.equal(s.dur, L.infoEstado(s.estado).dur, `E${s.estado} em t=${s.inicio}`);
  for (let k = 0; k < 3; k++) {
    const total = ciclo.slice(k * 6, k * 6 + 6).reduce((a, s) => a + s.dur, 0);
    assert.equal(total, 23000);
  }
  assert.equal(m.ciclos, 3);
});

test('invariantes de segurança em todas as amostras (3 ciclos, passo de 10 ms)', () => {
  const m = new L.Maquina();
  const amostras = executar(m, 1000 + 3 * 23000);
  for (const a of amostras) {
    const v = L.verificarSeguranca(a.s);
    assert.ok(v.ok, `t=${a.t} estado=${a.estado} ${JSON.stringify(v.regras)}`);
  }
});

test('vermelho total de 1 s entre a liberação de uma rua e a outra (12–13 s e 22–23 s)', () => {
  const m = new L.Maquina();
  m.avancar(1000); // fim da partida
  const amostras = executar(m, 23000);
  const totalVermelho = amostras.filter((a) => a.s.A_VERMELHO && a.s.B_VERMELHO);
  const faixa = (de, ate) => amostras.filter((a) => a.t - 1000 >= de && a.t - 1000 < ate);
  assert.ok(faixa(12000, 13000).every((a) => a.s.A_VERMELHO && a.s.B_VERMELHO));
  assert.ok(faixa(22000, 23000).every((a) => a.s.A_VERMELHO && a.s.B_VERMELHO));
  assert.equal(totalVermelho.length * PASSO, 2000);
});

test('estado inválido forçado: vermelho total e retorno a E0, depois ciclo normal', () => {
  const m = new L.Maquina();
  m.avancar(1000 + 15000); // meio de E4
  assert.equal(m.estado, 4);
  m.forcarEstado(9);
  assert.ok(L.verificarSeguranca(m.saidas()).ok);
  assert.ok(m.saidas().A_VERMELHO && m.saidas().B_VERMELHO);
  m.avancar(PASSO);
  assert.equal(m.estado, 0);
  const seg = segmentos(executar(m, 1000 + 23000 + 100));
  assert.deepEqual(seg.slice(0, 8).map((s) => s.estado), [0, 1, 2, 3, 4, 5, 6, 1]);
  assert.ok(m.eventos.some((e) => e.tipo === 'alarme'));
});

test('reiniciar volta para a partida segura (E0) e zera contadores', () => {
  const m = new L.Maquina();
  m.avancar(30000);
  m.reiniciar();
  assert.equal(m.estado, 0);
  assert.equal(m.tempoTotal, 0);
  assert.equal(m.ciclos, 0);
});

test('passos grandes (aba em segundo plano) não pulam estados indevidamente', () => {
  const a = new L.Maquina();
  const b = new L.Maquina();
  a.avancar(1000 + 23000 * 2 + 4321);
  for (let t = 0; t < 1000 + 23000 * 2 + 4321; t += 1) b.avancar(1);
  assert.equal(a.estado, b.estado);
  assert.equal(a.decorrido, b.decorrido);
  assert.equal(a.ciclos, b.ciclos);
});

test('mapeamento de E/S: endereços %QX0.0–%QX0.5 e GPIOs 18/19/21/22/23/25', () => {
  assert.deepEqual(
    L.SAIDAS.map((s) => [s.nome, s.end, s.gpio]),
    [
      ['A_VERMELHO', '%QX0.0', 18],
      ['A_AMARELO', '%QX0.1', 19],
      ['A_VERDE', '%QX0.2', 21],
      ['B_VERMELHO', '%QX0.3', 22],
      ['B_AMARELO', '%QX0.4', 23],
      ['B_VERDE', '%QX0.5', 25],
    ],
  );
});

test('transições informam o instante exato em que ocorreram, mesmo num passo grande', () => {
  const m = new L.Maquina();
  const trans = m.avancar(1000 + 13000 + 500);
  assert.deepEqual(trans.map((t) => [t.de, t.para, t.t]), [[0, 1, 1000], [1, 2, 11000], [2, 3, 13000], [3, 4, 14000]]);
});
