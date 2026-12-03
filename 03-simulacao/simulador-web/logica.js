/*
 * Lógica do simulador web — SIMULAÇÃO COMPORTAMENTAL.
 *
 * Este arquivo NÃO executa o programa Ladder do OpenPLC. Ele reproduz, em JavaScript, o mesmo comportamento
 * especificado (tabela de estados, temporizações e intertravamento) para fins de visualização e didática.
 * As expressões de saída foram escritas espelhando as redes do Ladder (grupos 4, 5 e 6), para que o
 * comportamento exibido seja o mesmo do programa: estado decodificado -> permissões -> bobinas de saída.
 *
 * Funciona no navegador (script clássico, abre via file://) e no Node (module.exports) para os testes.
 */
(function (raiz) {
  'use strict';

  /** Tabela de estados do ciclo (durações em ms). */
  var ESTADOS = [
    { n: 1, id: 'E1', dur: 10000, a: 'verde', b: 'vermelho', desc: 'Rua A liberada' },
    { n: 2, id: 'E2', dur: 2000, a: 'amarelo', b: 'vermelho', desc: 'Rua A em atenção' },
    { n: 3, id: 'E3', dur: 1000, a: 'vermelho', b: 'vermelho', desc: 'Vermelho total (segurança)' },
    { n: 4, id: 'E4', dur: 7000, a: 'vermelho', b: 'verde', desc: 'Rua B liberada' },
    { n: 5, id: 'E5', dur: 2000, a: 'vermelho', b: 'amarelo', desc: 'Rua B em atenção' },
    { n: 6, id: 'E6', dur: 1000, a: 'vermelho', b: 'vermelho', desc: 'Vermelho total (segurança)' },
  ];
  /** Estado de partida segura (fora do ciclo): 1 s de vermelho nas duas ruas. */
  var PARTIDA = { n: 0, id: 'E0', dur: 1000, a: 'vermelho', b: 'vermelho', desc: 'Partida segura' };

  var CICLO_MS = ESTADOS.reduce(function (s, e) { return s + e.dur; }, 0); // 23000

  /** Início de cada estado dentro do ciclo (ms): E1=0, E2=10000, E3=12000, E4=13000, E5=20000, E6=22000. */
  var INICIO = {};
  (function () {
    var t = 0;
    ESTADOS.forEach(function (e) { INICIO[e.n] = t; t += e.dur; });
  })();

  /** Mapeamento de E/S (igual ao do projeto OpenPLC e do esquema elétrico). */
  var SAIDAS = [
    { nome: 'A_VERMELHO', end: '%QX0.0', gpio: 18, rua: 'A', cor: 'vermelho' },
    { nome: 'A_AMARELO', end: '%QX0.1', gpio: 19, rua: 'A', cor: 'amarelo' },
    { nome: 'A_VERDE', end: '%QX0.2', gpio: 21, rua: 'A', cor: 'verde' },
    { nome: 'B_VERMELHO', end: '%QX0.3', gpio: 22, rua: 'B', cor: 'vermelho' },
    { nome: 'B_AMARELO', end: '%QX0.4', gpio: 23, rua: 'B', cor: 'amarelo' },
    { nome: 'B_VERDE', end: '%QX0.5', gpio: 25, rua: 'B', cor: 'verde' },
  ];

  function infoEstado(n) {
    if (n === 0) return PARTIDA;
    for (var i = 0; i < ESTADOS.length; i++) if (ESTADOS[i].n === n) return ESTADOS[i];
    return null; // estado inválido
  }

  function proximo(n) {
    if (n === 0) return 1;
    if (n === 6) return 1;
    return n + 1;
  }

  /**
   * Saídas a partir do valor de ESTADO, espelhando o Ladder:
   *   ST_En = (ESTADO = n)
   *   LIB_A_VERDE   = ST_E1 AND NOT ST_E4 AND NOT ST_E5      LIB_A_AMARELO = ST_E2 AND NOT ST_E4 AND NOT ST_E5
   *   LIB_B_VERDE   = ST_E4 AND NOT ST_E1 AND NOT ST_E2      LIB_B_AMARELO = ST_E5 AND NOT ST_E1 AND NOT ST_E2
   *   x_VERDE = LIB_x_VERDE;  x_AMARELO = LIB_x_AMARELO AND NOT LIB_x_VERDE;
   *   x_VERMELHO = NOT LIB_x_VERDE AND NOT LIB_x_AMARELO
   */
  function saidas(estado) {
    var st = function (k) { return estado === k; };
    var libAVerde = st(1) && !st(4) && !st(5);
    var libAAmarelo = st(2) && !st(4) && !st(5);
    var libBVerde = st(4) && !st(1) && !st(2);
    var libBAmarelo = st(5) && !st(1) && !st(2);
    return {
      A_VERDE: libAVerde,
      A_AMARELO: libAAmarelo && !libAVerde,
      A_VERMELHO: !libAVerde && !libAAmarelo,
      B_VERDE: libBVerde,
      B_AMARELO: libBAmarelo && !libBVerde,
      B_VERMELHO: !libBVerde && !libBAmarelo,
    };
  }

  /** Verificação das regras de segurança sobre um conjunto de saídas. */
  function verificarSeguranca(s) {
    var umaA = (s.A_VERDE ? 1 : 0) + (s.A_AMARELO ? 1 : 0) + (s.A_VERMELHO ? 1 : 0);
    var umaB = (s.B_VERDE ? 1 : 0) + (s.B_AMARELO ? 1 : 0) + (s.B_VERMELHO ? 1 : 0);
    var abertaA = s.A_VERDE || s.A_AMARELO;
    var abertaB = s.B_VERDE || s.B_AMARELO;
    var regras = [
      { id: 'verdes', texto: 'Nunca verde nas duas ruas', ok: !(s.A_VERDE && s.B_VERDE) },
      { id: 'conflito', texto: 'Sem verde/amarelo simultâneo nas duas ruas', ok: !(abertaA && abertaB) },
      { id: 'unica', texto: 'Exatamente uma lâmpada acesa por rua', ok: umaA === 1 && umaB === 1 },
    ];
    return { ok: regras.every(function (r) { return r.ok; }), regras: regras };
  }

  /**
   * Máquina de estados com relógio próprio (ms inteiros). Comportamento equivalente ao Ladder:
   * partida em E0 (1 s), ciclo E1..E6, e qualquer valor fora de 0..6 é tratado como inválido:
   * vermelho nas duas ruas e retorno a E0 no passo seguinte.
   */
  function Maquina() { this.reiniciar(); }
  Maquina.prototype.reiniciar = function () {
    this.estado = 0;
    this.decorrido = 0; // ms no estado atual
    this.tempoTotal = 0; // ms desde a partida
    this.ciclos = 0;
    this.eventos = [];
    this.registrar('Partida: ESTADO = 0 (vermelho nas duas ruas por 1 s)');
  };
  Maquina.prototype.registrar = function (texto, tipo) {
    this.eventos.push({ t: this.tempoTotal, texto: texto, tipo: tipo || 'info' });
    if (this.eventos.length > 200) this.eventos.shift();
  };
  /** Força um valor qualquer em ESTADO (para demonstrar o tratamento de estado inválido). */
  Maquina.prototype.forcarEstado = function (valor) {
    this.estado = valor;
    this.decorrido = 0;
    var valido = infoEstado(valor) !== null;
    this.registrar('ESTADO forçado para ' + valor + (valido ? '' : ' (inválido)'), valido ? 'info' : 'alarme');
  };
  /** Avança o relógio em dt ms. Retorna a lista de transições ocorridas. */
  Maquina.prototype.avancar = function (dt) {
    var trans = [];
    var inicioEstado = this.tempoTotal - this.decorrido; // instante em que o estado atual começou
    this.tempoTotal += dt;
    if (infoEstado(this.estado) === null) {
      // grupo 4 do Ladder: ESTADO_INVALIDO -> MOVE 0 -> ESTADO
      this.registrar('Estado inválido detectado (ESTADO = ' + this.estado + '): vermelho nas duas ruas e retorno a E0', 'alarme');
      trans.push({ de: this.estado, para: 0, t: this.tempoTotal });
      this.estado = 0;
      this.decorrido = 0;
      return trans;
    }
    this.decorrido += dt;
    var guarda = 0;
    while (this.decorrido >= infoEstado(this.estado).dur && guarda++ < 100) {
      var dur = infoEstado(this.estado).dur;
      this.decorrido -= dur;
      inicioEstado += dur;
      var de = this.estado;
      this.estado = proximo(this.estado);
      if (de === 6) this.ciclos++;
      trans.push({ de: de, para: this.estado, t: inicioEstado });
    }
    return trans;
  };
  Maquina.prototype.info = function () { return infoEstado(this.estado); };
  Maquina.prototype.restante = function () {
    var i = this.info();
    return i ? Math.max(0, i.dur - this.decorrido) : 0;
  };
  /** Posição no ciclo de 23 s (ms), ou null durante a partida / estado inválido. */
  Maquina.prototype.posicaoCiclo = function () {
    if (!(this.estado >= 1 && this.estado <= 6)) return null;
    return INICIO[this.estado] + this.decorrido;
  };
  Maquina.prototype.saidas = function () { return saidas(this.estado); };

  var api = {
    ESTADOS: ESTADOS,
    PARTIDA: PARTIDA,
    CICLO_MS: CICLO_MS,
    INICIO: INICIO,
    SAIDAS: SAIDAS,
    infoEstado: infoEstado,
    proximo: proximo,
    saidas: saidas,
    verificarSeguranca: verificarSeguranca,
    Maquina: Maquina,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.SemaforoLogica = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
