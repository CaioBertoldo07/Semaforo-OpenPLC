/*
 * Interface do simulador web (simulação comportamental — não executa o Ladder).
 * Depende de logica.js (window.SemaforoLogica).
 */
(function () {
  'use strict';
  var L = window.SemaforoLogica;
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';

  var maquina = new L.Maquina();
  var rodando = false;
  var iniciado = false;
  var velocidade = 1;
  var ultimoQuadro = null;
  var eventosRenderizados = -1;
  var ultimoAlarme = null;

  var NOME_COR = { verde: 'verde', amarelo: 'amarelo', vermelho: 'vermelho' };

  // ---------- utilidades ----------
  function fmtSeg(ms, casas) {
    return (ms / 1000).toFixed(casas === undefined ? 1 : casas).replace('.', ',');
  }
  function fmtRelogio(ms) {
    var tot = Math.floor(ms / 100);
    var dec = tot % 10;
    var s = Math.floor(tot / 10);
    var m = Math.floor(s / 60);
    s = s % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + dec;
  }
  function el(tag, attrs, pai) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }
  function corDaRua(info, rua) { return info ? info[rua] : 'vermelho'; }

  // ---------- tabela de estados ----------
  function montarTabelaEstados() {
    var tb = $('tabela-estados').tBodies[0];
    var linhas = [L.PARTIDA].concat(L.ESTADOS);
    linhas.forEach(function (e) {
      var tr = document.createElement('tr');
      tr.dataset.estado = e.n;
      var inicio = e.n === 0 ? null : L.INICIO[e.n];
      var intervalo = e.n === 0 ? 'partida' : fmtSeg(inicio, 0) + '–' + fmtSeg(inicio + e.dur, 0) + ' s';
      tr.innerHTML =
        '<td class="id-estado">' + e.id + '</td>' +
        '<td><span class="sinal ' + e.a + '">' + e.a + '</span></td>' +
        '<td><span class="sinal ' + e.b + '">' + e.b + '</span></td>' +
        '<td class="num">' + fmtSeg(e.dur, 0) + ' s</td>' +
        '<td class="num">' + intervalo + '</td>' +
        '<td class="funcao">' + e.desc + '</td>';
      tb.appendChild(tr);
    });
  }

  // ---------- tabela de E/S ----------
  function montarTabelaIO() {
    var tb = $('tabela-io').tBodies[0];
    L.SAIDAS.forEach(function (s) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><span class="led ' + s.cor + '" data-saida="' + s.nome + '"></span></td>' +
        '<td>' + s.nome + '</td>' +
        '<td><code>' + s.end + '</code></td>' +
        '<td>GPIO' + s.gpio + '</td>' +
        '<td class="num"><span class="valor-bit" data-bit="' + s.nome + '">0</span></td>';
      tb.appendChild(tr);
    });
  }

  // ---------- diagrama de tempo ----------
  var DG = { x0: 172, x1: 978, topo: 46, alt: 34, nivel: 18 };
  var SINAIS = ['A_VERDE', 'A_AMARELO', 'A_VERMELHO', 'B_VERDE', 'B_AMARELO', 'B_VERMELHO'];
  var COR_TRACO = { VERDE: '#1b8f43', AMARELO: '#c99700', VERMELHO: '#c9372a' };
  var dgRefs = {};
  function xDe(ms) { return DG.x0 + (DG.x1 - DG.x0) * (ms / L.CICLO_MS); }

  function montarDiagrama() {
    var svg = $('diagrama');
    var yBase = DG.topo + SINAIS.length * DG.alt + 4;
    dgRefs.ativo = el('rect', { class: 'dg-ativo', y: DG.topo - 2, height: yBase - DG.topo + 2, x: 0, width: 0 }, svg);
    // faixas de vermelho total
    L.ESTADOS.forEach(function (e) {
      if (e.a === 'vermelho' && e.b === 'vermelho') {
        el('rect', { class: 'dg-faixa', x: xDe(L.INICIO[e.n]), width: xDe(e.dur) - DG.x0, y: DG.topo - 2, height: yBase - DG.topo + 2 }, svg);
      }
    });
    // marcos
    var marcos = [0];
    L.ESTADOS.forEach(function (e) { marcos.push(L.INICIO[e.n] + e.dur); });
    marcos.forEach(function (m) {
      el('line', { class: 'dg-marco', x1: xDe(m), x2: xDe(m), y1: DG.topo - 4, y2: yBase }, svg);
      var t = el('text', { class: 'dg-tick', x: xDe(m), y: yBase + 19, 'text-anchor': 'middle' }, svg);
      t.textContent = String(m / 1000);
    });
    el('line', { x1: DG.x0, x2: DG.x1, y1: yBase, y2: yBase, stroke: '#14284b', 'stroke-width': 1 }, svg);
    var unid = el('text', { class: 'dg-tick', x: DG.x1 + 13, y: yBase + 19, 'text-anchor': 'start' }, svg);
    unid.textContent = 's';
    // nomes dos estados
    L.ESTADOS.forEach(function (e) {
      var t = el('text', { class: 'dg-estado', x: xDe(L.INICIO[e.n] + e.dur / 2), y: DG.topo - 10, 'text-anchor': 'middle' }, svg);
      t.textContent = e.id;
    });
    // sinais
    SINAIS.forEach(function (sinal, i) {
      var base = DG.topo + i * DG.alt + 26;
      var cor = COR_TRACO[sinal.split('_')[1]];
      var info = L.SAIDAS.filter(function (s) { return s.nome === sinal; })[0];
      var r = el('text', { class: 'dg-rotulo', x: 8, y: base - 6 }, svg);
      r.textContent = sinal;
      var a = el('text', { class: 'dg-end', x: DG.x0 - 14, y: base - 6, 'text-anchor': 'end' }, svg);
      a.textContent = info.end;
      el('line', { class: 'dg-base', x1: DG.x0, x2: DG.x1, y1: base, y2: base }, svg);
      var d = '';
      var preenchimento = '';
      L.ESTADOS.forEach(function (e, k) {
        var on = L.saidas(e.n)[sinal];
        var y = on ? base - DG.nivel : base;
        var xa = xDe(L.INICIO[e.n]);
        var xb = xDe(L.INICIO[e.n] + e.dur);
        d += (k === 0 ? 'M' : 'L') + xa + ' ' + y + 'L' + xb + ' ' + y;
        if (on) preenchimento += 'M' + xa + ' ' + base + 'V' + (base - DG.nivel) + 'H' + xb + 'V' + base + 'Z';
      });
      if (preenchimento) el('path', { d: preenchimento, fill: cor, opacity: 0.13 }, svg);
      el('path', { d: d, fill: 'none', stroke: cor, 'stroke-width': 2.6, 'stroke-linejoin': 'miter' }, svg);
    });
    // máscara do trecho futuro e cursor
    dgRefs.futuro = el('rect', { class: 'dg-futuro', y: DG.topo - 2, height: yBase - DG.topo + 2, x: DG.x0, width: 0 }, svg);
    dgRefs.cursor = el('g', {}, svg);
    el('line', { class: 'dg-cursor', x1: 0, x2: 0, y1: 18, y2: yBase }, dgRefs.cursor);
    el('rect', { class: 'dg-cursor-cab', x: -27, y: 0, width: 54, height: 18, rx: 4 }, dgRefs.cursor);
    dgRefs.cursorTxt = el('text', { class: 'dg-cursor-txt', x: 0, y: 13, 'text-anchor': 'middle' }, dgRefs.cursor);
    dgRefs.partida = el('text', { class: 'dg-partida', x: DG.x0, y: 13 }, svg);
  }

  function atualizarDiagrama() {
    var pos = maquina.posicaoCiclo();
    var info = maquina.info();
    if (pos === null) {
      dgRefs.cursor.setAttribute('visibility', 'hidden');
      dgRefs.futuro.setAttribute('width', DG.x1 - DG.x0);
      dgRefs.ativo.setAttribute('width', 0);
      dgRefs.partida.textContent = info
        ? 'E0 — partida segura (fora do ciclo): ' + fmtSeg(maquina.restante()) + ' s para iniciar em E1'
        : 'Estado inválido: vermelho nas duas ruas';
      return;
    }
    dgRefs.partida.textContent = '';
    var x = xDe(pos);
    dgRefs.cursor.setAttribute('visibility', 'visible');
    dgRefs.cursor.setAttribute('transform', 'translate(' + x.toFixed(2) + ' 0)');
    dgRefs.cursorTxt.textContent = fmtSeg(pos) + ' s';
    dgRefs.futuro.setAttribute('x', x);
    dgRefs.futuro.setAttribute('width', Math.max(0, DG.x1 - x));
    dgRefs.ativo.setAttribute('x', xDe(L.INICIO[info.n]));
    dgRefs.ativo.setAttribute('width', xDe(info.dur) - DG.x0);
    // telas estreitas: o diagrama rola na horizontal; durante a execução, mantém o cursor visível
    var wrap = $('diagrama').parentNode;
    if (rodando && wrap.scrollWidth > wrap.clientWidth + 4) {
      var xpx = (x / 1000) * $('diagrama').getBoundingClientRect().width;
      var alvo = Math.max(0, xpx - wrap.clientWidth * 0.5);
      if (Math.abs(wrap.scrollLeft - alvo) > wrap.clientWidth * 0.3) wrap.scrollLeft = alvo;
    }
  }

  // ---------- regras de segurança ----------
  function montarRegras() {
    var ul = $('regras');
    L.verificarSeguranca(L.saidas(0)).regras.forEach(function (r) {
      var li = document.createElement('li');
      li.dataset.regra = r.id;
      li.innerHTML = '<svg class="ico"><use href="#i-check"/></svg><span>' + r.texto + '</span>';
      ul.appendChild(li);
    });
  }

  // ---------- atualização geral ----------
  function atualizar() {
    var info = maquina.info();
    var s = maquina.saidas();

    // lâmpadas do cruzamento e LEDs da tabela de E/S
    L.SAIDAS.forEach(function (o) {
      var v = !!s[o.nome];
      document.querySelectorAll('[data-lampada="' + o.nome + '"], [data-saida="' + o.nome + '"]').forEach(function (n) {
        n.setAttribute('data-aceso', v);
      });
      var bit = document.querySelector('[data-bit="' + o.nome + '"]');
      bit.textContent = v ? '1' : '0';
      bit.dataset.v = v ? '1' : '0';
    });

    // fluxo
    var fluxo = function (rua) {
      if (s[rua + '_VERDE']) return 'liberado';
      if (s[rua + '_AMARELO']) return 'atencao';
      return 'parado';
    };
    var fa = fluxo('A');
    var fb = fluxo('B');
    $('seta-A').dataset.fluxo = fa;
    $('seta-B').dataset.fluxo = fb;
    var txtFluxo = { liberado: 'liberada', atencao: 'em atenção', parado: 'parada' };
    $('fluxo-resumo').textContent = 'Rua A ' + txtFluxo[fa] + ' · Rua B ' + txtFluxo[fb];

    // estado
    $('estado-id').textContent = info ? info.id : String(maquina.estado);
    $('estado-desc').textContent = info ? info.desc : 'Estado inválido (ESTADO = ' + maquina.estado + ')';
    var ca = corDaRua(info, 'a');
    var cb = corDaRua(info, 'b');
    $('estado-ruas').innerHTML = 'Rua A <span class="c-' + NOME_COR[ca] + '">' + ca + '</span> · Rua B <span class="c-' + NOME_COR[cb] + '">' + cb + '</span>';
    $('contagem').textContent = fmtSeg(Math.ceil(maquina.restante() / 100) * 100);
    $('barra-estado').style.width = info ? (100 * maquina.decorrido / info.dur).toFixed(2) + '%' : '0%';
    var pos = maquina.posicaoCiclo();
    $('pos-ciclo').textContent = pos === null ? '—' : fmtSeg(pos);
    $('dur-estado').textContent = info ? fmtSeg(info.dur) + ' s' : '—';
    $('ciclos').textContent = maquina.ciclos;
    $('relogio').textContent = fmtRelogio(maquina.tempoTotal);
    $('execucao').textContent = rodando ? 'Em execução · ' + velocidade + '×' : (iniciado ? 'Pausado' : 'Pronto — pressione Iniciar');

    document.querySelectorAll('#tabela-estados tbody tr').forEach(function (tr) {
      tr.dataset.ativo = String(Number(tr.dataset.estado) === maquina.estado);
    });

    // segurança
    var v = L.verificarSeguranca(s);
    $('seguranca').dataset.ok = String(v.ok);
    $('seg-titulo').textContent = v.ok ? 'Intertravamento OK' : 'Violação de intertravamento';
    v.regras.forEach(function (r) {
      var li = document.querySelector('[data-regra="' + r.id + '"]');
      li.dataset.ok = String(r.ok);
      li.querySelector('use').setAttribute('href', r.ok ? '#i-check' : '#i-x');
    });
    if (ultimoAlarme) {
      $('alarme').hidden = false;
      $('alarme-texto').textContent = 'Último alarme em ' + fmtRelogio(ultimoAlarme.t) + ': ' + ultimoAlarme.texto;
    } else {
      $('alarme').hidden = true;
    }

    atualizarDiagrama();
    atualizarEventos();

    // botões
    $('btn-iniciar').disabled = rodando;
    $('btn-pausar').disabled = !rodando;
    $('btn-iniciar').lastChild.textContent = iniciado ? 'Continuar' : 'Iniciar';
  }

  function atualizarEventos() {
    var ev = maquina.eventos;
    if (ev.length === eventosRenderizados && ev.length < 200) return;
    eventosRenderizados = ev.length;
    var ol = $('eventos');
    ol.innerHTML = '';
    for (var i = ev.length - 1; i >= 0; i--) {
      var li = document.createElement('li');
      li.dataset.tipo = ev[i].tipo;
      li.innerHTML = '<time>' + fmtRelogio(ev[i].t) + '</time><span></span>';
      li.lastChild.textContent = ev[i].texto;
      ol.appendChild(li);
    }
    $('ev-contagem').textContent = ev.length + (ev.length === 1 ? ' evento' : ' eventos');
  }

  function registrarTransicoes(trans) {
    trans.forEach(function (t) {
      var para = L.infoEstado(t.para);
      if (t.para === 0) return; // já registrado pela máquina
      maquina.eventos.push({
        t: t.t,
        texto: (L.infoEstado(t.de) ? L.infoEstado(t.de).id : t.de) + ' → ' + para.id + ' · ' + para.desc +
          ' (A ' + para.a + ', B ' + para.b + ')',
        tipo: 'info',
      });
      if (maquina.eventos.length > 200) maquina.eventos.shift();
    });
  }

  // ---------- laço de tempo ----------
  function quadro(agora) {
    if (!rodando) { ultimoQuadro = null; return; }
    if (ultimoQuadro !== null) {
      // limita o passo para não "saltar" ao voltar de uma aba em segundo plano
      var dt = Math.min(agora - ultimoQuadro, 250) * velocidade;
      var trans = maquina.avancar(Math.round(dt));
      registrarTransicoes(trans);
      capturarAlarme();
    }
    ultimoQuadro = agora;
    atualizar();
    requestAnimationFrame(quadro);
  }

  function capturarAlarme() {
    for (var i = maquina.eventos.length - 1; i >= 0; i--) {
      if (maquina.eventos[i].tipo === 'alarme') { ultimoAlarme = maquina.eventos[i]; return; }
    }
  }

  function iniciar() {
    if (rodando) return;
    rodando = true;
    iniciado = true;
    ultimoQuadro = null;
    requestAnimationFrame(quadro);
    atualizar();
  }
  function pausar() {
    rodando = false;
    atualizar();
  }
  function reiniciar() {
    maquina.reiniciar();
    iniciado = rodando;
    ultimoAlarme = null;
    eventosRenderizados = -1;
    atualizar();
  }

  $('btn-iniciar').addEventListener('click', iniciar);
  $('btn-pausar').addEventListener('click', pausar);
  $('btn-reiniciar').addEventListener('click', reiniciar);
  $('btn-invalido').addEventListener('click', function () {
    maquina.forcarEstado(9);
    capturarAlarme();
    atualizar();
  });
  document.querySelectorAll('.velocidade button').forEach(function (b) {
    b.addEventListener('click', function () {
      velocidade = Number(b.dataset.vel);
      document.querySelectorAll('.velocidade button').forEach(function (o) {
        o.setAttribute('aria-checked', String(o === b));
      });
      atualizar();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ') { e.preventDefault(); if (rodando) pausar(); else iniciar(); }
    else if (e.key === 'r' || e.key === 'R') reiniciar();
  });

  montarTabelaEstados();
  montarTabelaIO();
  montarRegras();
  montarDiagrama();
  atualizar();

  // gancho para testes automatizados no navegador
  window.__semaforo = {
    maquina: maquina,
    avancar: function (ms) { registrarTransicoes(maquina.avancar(ms)); capturarAlarme(); atualizar(); },
    estado: function () { return { estado: maquina.estado, saidas: maquina.saidas(), rodando: rodando }; },
  };
})();
