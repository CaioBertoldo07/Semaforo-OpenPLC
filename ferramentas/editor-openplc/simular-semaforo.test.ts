/**
 * Execucao do programa Ladder COMPILADO (simulator.wasm gerado por `openplc-cli compile --target "OpenPLC Simulator"`)
 * no modulo de simulacao oficial do editor (WasmSimulatorModule), lido pelo depurador oficial
 * (ModbusRtuClient + VirtualSerialPort), com relogio virtual: cada varredura de 20 ms e simulada sem esperar
 * o tempo real. Os tracos brutos sao gravados em JSON e analisados por 06-testes/analisar_tracos.py.
 * @jest-environment node
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { ModbusRtuClient } from '../../backend/shared/simulator/modbus-rtu-client'
import { PlcRuntimeState } from '../../backend/shared/simulator/types'
import { VirtualSerialPort } from '../../backend/shared/simulator/virtual-serial-port'
import { type SimulatorTimers, WasmSimulatorModule } from '../../backend/shared/simulator/wasm-simulator-module'

jest.setTimeout(30 * 60 * 1000)

const BUILD = process.env.SEMAFORO_BUILD ?? ''
const OUT = process.env.SEMAFORO_TRACOS ?? ''

interface Leaf {
  path: string
  arrayIdx: number
  elemIdx: number
  type: string
  size: number
}
const map = BUILD ? JSON.parse(readFileSync(join(BUILD, 'src', 'debug-map.json'), 'utf-8')) : { leaves: [] }
const leaves: Leaf[] = map.leaves
const leaf = (name: string): Leaf => {
  const l = leaves.find((x) => x.path === `INSTANCE0.${name}`)
  if (!l) throw new Error(`sem leaf ${name}`)
  return l
}
const index = (l: Leaf) => ((l.arrayIdx & 0xff) << 16) | (l.elemIdx & 0xffff)

const WATCH = [
  'ESTADO',
  'A_VERMELHO',
  'A_AMARELO',
  'A_VERDE',
  'B_VERMELHO',
  'B_AMARELO',
  'B_VERDE',
  'ESTADO_INVALIDO',
  'ST_E0',
  'ST_E1',
  'ST_E2',
  'ST_E3',
  'ST_E4',
  'ST_E5',
  'ST_E6',
].map(leaf)

function readInt(data: Uint8Array, offset: number, size: number): number {
  let value = 0
  for (let n = size - 1; n >= 0; n--) value = value * 256 + data[offset + n]
  const sign = 2 ** (size * 8 - 1)
  return value >= sign ? value - sign * 2 : value
}

/**
 * Relogio virtual controlado: o tempo simulado so avanca quando o teste chama step(). Cada passo do simulador
 * oficial vale 10 ms (MODBUS_STEP_US); duas etapas formam uma varredura de 20 ms (T#20ms).
 */
class GatedTimers implements SimulatorTimers {
  private t = 0
  private pending: { callback: () => void; delayMs: number } | null = null
  now = () => this.t
  schedule = (callback: () => void, delayMs: number) => {
    const entry = { callback, delayMs }
    this.pending = entry
    return () => {
      if (this.pending === entry) this.pending = null
    }
  }
  step(): boolean {
    const p = this.pending
    if (!p) return false
    this.pending = null
    this.t += p.delayMs
    p.callback()
    return true
  }
}

const tick = () => new Promise<void>((resolve) => setImmediate(resolve))

interface Sample {
  t_ms: number
  scan: number
  ESTADO: number
  A_VERMELHO: number
  A_AMARELO: number
  A_VERDE: number
  B_VERMELHO: number
  B_AMARELO: number
  B_VERDE: number
  ESTADO_INVALIDO: number
  ST: number[]
  running: boolean
}

async function startSession() {
  const timers = new GatedTimers()
  const simulator = new WasmSimulatorModule(timers)
  await simulator.loadAndRun(new Uint8Array(readFileSync(join(BUILD, 'simulator.wasm'))))
  const port = new VirtualSerialPort(simulator)
  const state = { gotData: false }
  port.on('data', () => {
    state.gotData = true
  })
  const client = new ModbusRtuClient({ slaveId: 1, timeout: 5000, readyDelayMs: 0, serialPort: port })
  const session = { simulator, client, timers, state }
  await drive(session, () => client.connect(), false)
  return session
}

/**
 * Executa uma requisicao do depurador avancando o simulador passo a passo apenas ate a resposta comecar a chegar
 * (o cliente oficial so conclui o quadro apos 10 ms reais sem bytes novos).
 */
async function drive<T>(
  s: { timers: GatedTimers; state: { gotData: boolean } },
  request: () => Promise<T>,
  needsResponse = true,
): Promise<T> {
  s.state.gotData = false
  let done = false
  const p = request().finally(() => {
    done = true
  })
  for (let guard = 0; !done && guard < 10000; guard++) {
    await tick()
    if (done) break
    if (!s.state.gotData && needsResponse) s.timers.step()
    else if (!needsResponse) s.timers.step()
    else await new Promise((r) => setTimeout(r, 2))
  }
  return p
}

type Session = Awaited<ReturnType<typeof startSession>>

async function sample(s: Session, running = true): Promise<Sample> {
  const r = await drive(s, () => s.client.getVariablesList(WATCH.map(index)))
  if (!r.success || !r.data) throw new Error(r.error ?? 'leitura falhou')
  let off = 0
  const v: number[] = []
  for (const l of WATCH) {
    v.push(readInt(r.data, off, l.size))
    off += l.size
  }
  return {
    t_ms: s.simulator.simulatedTimeUs / 1000,
    scan: s.simulator.scanCount,
    ESTADO: v[0],
    A_VERMELHO: v[1],
    A_AMARELO: v[2],
    A_VERDE: v[3],
    B_VERMELHO: v[4],
    B_AMARELO: v[5],
    B_VERDE: v[6],
    ESTADO_INVALIDO: v[7],
    ST: v.slice(8),
    running,
  }
}

async function recordUntil(s: Session, trace: Sample[], untilMs: number, running = true) {
  while (s.simulator.simulatedTimeUs / 1000 < untilMs) trace.push(await sample(s, running))
}

async function forceEstado(s: Session, value: number | null) {
  const l = leaf('ESTADO')
  if (value === null) {
    const r = await drive(s, () => s.client.setVariable(index(l), false))
    if (!r.success) throw new Error(r.error ?? 'unforce falhou')
    return
  }
  const bytes = new Uint8Array(2)
  new DataView(bytes.buffer).setInt16(0, value, true)
  const r = await drive(s, () => s.client.setVariable(index(l), true, bytes))
  if (!r.success) throw new Error(r.error ?? 'force falhou')
}

const sessions: Session[] = []
afterEach(() => {
  for (const s of sessions.splice(0)) {
    s.client.disconnect()
    s.simulator.stop()
  }
})

const describeIf = BUILD && OUT ? describe : describe.skip

describeIf('Semaforo - execucao do Ladder compilado no simulador WASM do OpenPLC', () => {
  it('cenario A: partida a frio e 4 ciclos completos', async () => {
    const s = await startSession()
    sessions.push(s)
    const trace: Sample[] = []
    await recordUntil(s, trace, 1000 + 4 * 23000 + 3000)
    writeFileSync(
      join(OUT, 'traco-A-partida-4-ciclos.json'),
      JSON.stringify({ md5: map.md5, scanPeriodUs: s.simulator.scanPeriodUs, samples: trace }),
    )
    expect(trace.length).toBeGreaterThan(1000)
  })

  it('cenario B: injecao de estados invalidos via forcamento do depurador', async () => {
    const s = await startSession()
    sessions.push(s)
    const trace: Sample[] = []
    const events: { t_ms: number; acao: string }[] = []
    const mark = (acao: string) => events.push({ t_ms: s.simulator.simulatedTimeUs / 1000, acao })
    // Ate o meio de E4 (Rua B verde), depois injeta valores invalidos em pontos diferentes do ciclo
    let t = 1000 + 13000 + 3000
    await recordUntil(s, trace, t)
    for (const valor of [9, -1, 7, 100]) {
      mark(`force ESTADO=${valor}`)
      await forceEstado(s, valor)
      t = s.simulator.simulatedTimeUs / 1000 + 300
      await recordUntil(s, trace, t)
      mark(`unforce ESTADO (ultimo valor forcado ${valor})`)
      await forceEstado(s, null)
      t = s.simulator.simulatedTimeUs / 1000 + 4500
      await recordUntil(s, trace, t)
    }
    // Valor invalido injetado durante E1 (Rua A verde): forca por um curto intervalo
    t = s.simulator.simulatedTimeUs / 1000 + 12000
    await recordUntil(s, trace, t)
    mark('force ESTADO=8')
    await forceEstado(s, 8)
    await recordUntil(s, trace, s.simulator.simulatedTimeUs / 1000 + 100)
    mark('unforce ESTADO (ultimo valor forcado 8)')
    await forceEstado(s, null)
    await recordUntil(s, trace, s.simulator.simulatedTimeUs / 1000 + 26000)
    writeFileSync(
      join(OUT, 'traco-B-estados-invalidos.json'),
      JSON.stringify({ md5: map.md5, scanPeriodUs: s.simulator.scanPeriodUs, events, samples: trace }),
    )
    expect(events.length).toBe(10)
  })

  it('cenario C: STOP e RUN (reinicializacao do programa) e nova partida a frio', async () => {
    const s = await startSession()
    sessions.push(s)
    const trace: Sample[] = []
    const events: { t_ms: number; acao: string }[] = []
    const mark = (acao: string) => events.push({ t_ms: s.simulator.simulatedTimeUs / 1000, acao })
    await recordUntil(s, trace, 1000 + 10000 + 5000) // meio de E4
    mark('STOP')
    expect((await drive(s, () => s.client.setPlcState(PlcRuntimeState.STOPPED))).success).toBe(true)
    while ((await drive(s, () => s.client.getStatus())).running) trace.push(await sample(s, false))
    await recordUntil(s, trace, s.simulator.simulatedTimeUs / 1000 + 2000, false)
    mark('RUN')
    expect((await drive(s, () => s.client.setPlcState(PlcRuntimeState.RUNNING))).success).toBe(true)
    while (!(await drive(s, () => s.client.getStatus())).running) trace.push(await sample(s, false))
    mark('RUN confirmado')
    await recordUntil(s, trace, s.simulator.simulatedTimeUs / 1000 + 26000)
    // segunda partida a frio: nova instancia do modulo
    s.client.disconnect()
    s.simulator.stop()
    sessions.splice(0)
    const s2 = await startSession()
    sessions.push(s2)
    const trace2: Sample[] = []
    await recordUntil(s2, trace2, 3000)
    writeFileSync(
      join(OUT, 'traco-C-stop-run.json'),
      JSON.stringify({ md5: map.md5, scanPeriodUs: s.simulator.scanPeriodUs, events, samples: trace, segundaPartida: trace2 }),
    )
    expect(events.length).toBe(3)
  })
})
