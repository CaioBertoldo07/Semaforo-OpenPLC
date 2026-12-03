/**
 * Gerador do POU Ladder "main" do projeto Semaforo (OpenPLC Editor v4.4.0).
 *
 * Usa EXCLUSIVAMENTE as funcoes do proprio editor para construir cada rede:
 *  - nodesBuilder (mesmos construtores usados ao arrastar elementos no editor)
 *  - connectNodes (ligacao serie, como no editor)
 *  - relayoutRung (o resolvedor de layout real do editor)
 *  - serializeGraphicalPouToString (o mesmo serializador que grava o .ld)
 *  - zodLadderFlowSchema (o mesmo schema que valida o .ld na abertura)
 *  - renderProjectToPdf (a funcao "Imprimir / Exportar PDF" do editor)
 *
 * Diferenca em relacao a buildRungFromSpec (rung-spec.ts): o controle de execucao
 * (EN/ENO) dos blocos segue o padrao do editor ao soltar um bloco na rede
 * (EQ e MOVE com EN/ENO; TON sem), em vez de ser forcado para desligado.
 *
 * Execucao: SEMAFORO_OUT=<pasta do projeto> npx jest src/__semaforo__/gerar-semaforo.test.ts
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Edge, Node } from '@xyflow/react'

import { renderProjectToPdf } from '../../backend/shared/print'
import { getEmbeddedFontSet } from '../../backend/shared/print/fonts/embedded-font-set'
import { nodesBuilder, defaultCustomNodesStyles } from '../../frontend/components/_atoms/graphical-editor/ladder/node-builders'
import type { BlockVariant } from '../../frontend/components/_atoms/graphical-editor/ladder/utils/types'
import { connectNodes } from '../../frontend/components/_molecules/graphical-editor/ladder/rung/ladder-utils/edges'
import type { RungLadderState } from '../../frontend/store/slices/ladder/types'
import { newGraphicalEditorNodeID } from '../../frontend/utils/new-graphical-editor-node-id'
import { serializeGraphicalPouToString } from '../../frontend/utils/PLC/pou-text-serializer'
import { stlibsToSystemLibraries } from '../../frontend/utils/stlib-to-system-library'
import { zodLadderFlowSchema } from '../../middleware/shared/ports/flow-schemas'
import type { PLCPou, PLCVariable } from '../../middleware/shared/ports/types'
import { relayoutRung } from '../../middleware/shared/utils/ladder-layout'
import type { LadderLabelSource } from '../../middleware/shared/utils/ladder-layout/labels'

// ----------------------------------------------------------------------------------------------
// Variaveis do programa
// ----------------------------------------------------------------------------------------------
const bool = (name: string, documentation: string, location = ''): PLCVariable => ({
  name,
  class: 'local',
  type: { definition: 'base-type', value: 'BOOL' },
  location,
  initialValue: null,
  documentation,
  debug: false,
})
const ton = (name: string, documentation: string): PLCVariable => ({
  name,
  class: 'local',
  type: { definition: 'derived', value: 'TON' },
  location: '',
  initialValue: null,
  documentation,
  debug: false,
})

const ESTADOS = [0, 1, 2, 3, 4, 5, 6]
const TEMPOS: Record<number, string> = { 0: 'T#1s', 1: 'T#10s', 2: 'T#2s', 3: 'T#1s', 4: 'T#7s', 5: 'T#2s', 6: 'T#1s' }
const PROXIMO: Record<number, number> = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 1 }
const DESCRICAO: Record<number, string> = {
  0: 'Partida: vermelho nas duas ruas',
  1: 'E1: A verde, B vermelho',
  2: 'E2: A amarelo, B vermelho',
  3: 'E3: vermelho nas duas ruas',
  4: 'E4: A vermelho, B verde',
  5: 'E5: A vermelho, B amarelo',
  6: 'E6: vermelho nas duas ruas',
}

const variables: PLCVariable[] = [
  {
    name: 'ESTADO',
    class: 'local',
    type: { definition: 'base-type', value: 'INT' },
    location: '',
    initialValue: '0',
    documentation: 'Estado atual: 0 = partida segura (vermelho total 1 s); 1 a 6 = E1 a E6',
    debug: false,
  },
  ...ESTADOS.map((n) => bool(`ST_E${n}`, `Decodificação: TRUE quando ESTADO = ${n} (${DESCRICAO[n]})`)),
  ...ESTADOS.map((n) => ton(`T${n}`, `Temporizador do estado ${n === 0 ? 'de partida' : `E${n}`} (${TEMPOS[n]})`)),
  ...ESTADOS.map((n) => bool(`FIM_E${n}`, `Tempo do estado ${n === 0 ? 'de partida' : `E${n}`} concluído (saída Q de T${n})`)),
  bool('ESTADO_INVALIDO', 'TRUE quando ESTADO não corresponde a nenhum estado de 0 a 6'),
  bool('LIB_A_VERDE', 'Permissão interna: verde da Rua A (Rua B sem verde/amarelo)'),
  bool('LIB_A_AMARELO', 'Permissão interna: amarelo da Rua A (Rua B sem verde/amarelo)'),
  bool('LIB_B_VERDE', 'Permissão interna: verde da Rua B (Rua A sem verde/amarelo)'),
  bool('LIB_B_AMARELO', 'Permissão interna: amarelo da Rua B (Rua A sem verde/amarelo)'),
  bool('A_VERMELHO', 'Saída física Rua A vermelho (ESP32 GPIO18)', '%QX0.0'),
  bool('A_AMARELO', 'Saída física Rua A amarelo (ESP32 GPIO19)', '%QX0.1'),
  bool('A_VERDE', 'Saída física Rua A verde (ESP32 GPIO21)', '%QX0.2'),
  bool('B_VERMELHO', 'Saída física Rua B vermelho (ESP32 GPIO22)', '%QX0.3'),
  bool('B_AMARELO', 'Saída física Rua B amarelo (ESP32 GPIO23)', '%QX0.4'),
  bool('B_VERDE', 'Saída física Rua B verde (ESP32 GPIO25)', '%QX0.5'),
]

// ----------------------------------------------------------------------------------------------
// Especificacao das redes (todas em serie: contatos, blocos e bobinas)
// ----------------------------------------------------------------------------------------------
type El =
  | { kind: 'contact'; v: string; neg?: boolean }
  | { kind: 'coil'; v: string }
  | { kind: 'block'; type: string; instance?: string; pins: Record<string, string> }
type Rung = { comment: string; elements: El[] }

const c = (v: string): El => ({ kind: 'contact', v })
const nc = (v: string): El => ({ kind: 'contact', v, neg: true })
const coil = (v: string): El => ({ kind: 'coil', v })

const rungs: Rung[] = []

// G1 - Inicializacao segura e decodificacao do estado
ESTADOS.forEach((n) =>
  rungs.push({
    comment:
      (n === 0
        ? 'G1 INICIALIZAÇÃO SEGURA E DECODIFICAÇÃO. ESTADO inicia em 0 (vermelho nas duas ruas por 1 s). '
        : 'G1 Decodificação. ') + `ST_E${n} := (ESTADO = ${n}) -> ${DESCRICAO[n]}.`,
    elements: [{ kind: 'block', type: 'EQ', pins: { IN1: 'ESTADO', IN2: String(n), OUT: `ST_E${n}` } }],
  }),
)

// G2 - Temporizadores TON independentes
ESTADOS.forEach((n) =>
  rungs.push({
    comment:
      (n === 0 ? 'G2 TEMPORIZADORES TON. ' : 'G2 ') +
      `T${n} (${TEMPOS[n]}) conta enquanto ST_E${n} = TRUE; ao sair do estado, IN = FALSE reinicia o temporizador.`,
    elements: [c(`ST_E${n}`), { kind: 'block', type: 'TON', instance: `T${n}`, pins: { PT: TEMPOS[n] } }, coil(`FIM_E${n}`)],
  }),
)

// G3 - Transicoes entre estados
ESTADOS.forEach((n) =>
  rungs.push({
    comment:
      (n === 0 ? 'G3 TRANSIÇÕES (uma por varredura: os bits ST_E foram decodificados no início da varredura). ' : 'G3 ') +
      `Estado ${n === 0 ? 'de partida' : `E${n}`} concluído -> ESTADO := ${PROXIMO[n]}${n === 6 ? ' (reinicia o ciclo)' : ''}.`,
    elements: [
      c(`ST_E${n}`),
      c(`FIM_E${n}`),
      { kind: 'block', type: 'MOVE', pins: { IN: String(PROXIMO[n]), OUT: 'ESTADO' } },
    ],
  }),
)

// G4 - Intertravamento e tratamento de estados invalidos
rungs.push({
  comment: 'G4 INTERTRAVAMENTO E ESTADOS INVÁLIDOS. Nenhum ST_E ativo -> ESTADO fora de 0..6 -> ESTADO_INVALIDO.',
  elements: [...ESTADOS.map((n) => nc(`ST_E${n}`)), coil('ESTADO_INVALIDO')],
})
rungs.push({
  comment: 'G4 Recuperação: estado inválido -> ESTADO := 0 (vermelho nas duas ruas por 1 s e reinício em E1).',
  elements: [c('ESTADO_INVALIDO'), { kind: 'block', type: 'MOVE', pins: { IN: '0', OUT: 'ESTADO' } }],
})
rungs.push({
  comment: 'G4 Permissão do verde da Rua A: somente em E1 e somente se a Rua B não estiver em verde (E4) nem amarelo (E5).',
  elements: [c('ST_E1'), nc('ST_E4'), nc('ST_E5'), coil('LIB_A_VERDE')],
})
rungs.push({
  comment: 'G4 Permissão do amarelo da Rua A: somente em E2 e com a Rua B fora de E4/E5.',
  elements: [c('ST_E2'), nc('ST_E4'), nc('ST_E5'), coil('LIB_A_AMARELO')],
})
rungs.push({
  comment: 'G4 Permissão do verde da Rua B: somente em E4 e somente se a Rua A não estiver em verde (E1) nem amarelo (E2).',
  elements: [c('ST_E4'), nc('ST_E1'), nc('ST_E2'), coil('LIB_B_VERDE')],
})
rungs.push({
  comment: 'G4 Permissão do amarelo da Rua B: somente em E5 e com a Rua A fora de E1/E2.',
  elements: [c('ST_E5'), nc('ST_E1'), nc('ST_E2'), coil('LIB_B_AMARELO')],
})

// G5 / G6 - Saidas fisicas (uma unica bobina por saida)
for (const [g, rua] of [
  ['G5', 'A'],
  ['G6', 'B'],
] as const) {
  rungs.push({
    comment: `${g} SAÍDAS DA RUA ${rua}. Verde aceso somente com a permissão LIB_${rua}_VERDE.`,
    elements: [c(`LIB_${rua}_VERDE`), coil(`${rua}_VERDE`)],
  })
  rungs.push({
    comment: `${g} Amarelo aceso com LIB_${rua}_AMARELO e sem verde (exclusividade dos sinais da Rua ${rua}).`,
    elements: [c(`LIB_${rua}_AMARELO`), nc(`LIB_${rua}_VERDE`), coil(`${rua}_AMARELO`)],
  })
  rungs.push({
    comment: `${g} Vermelho aceso sempre que não houver verde nem amarelo: estado seguro por padrão (Rua ${rua}).`,
    elements: [nc(`LIB_${rua}_VERDE`), nc(`LIB_${rua}_AMARELO`), coil(`${rua}_VERMELHO`)],
  })
}

// ----------------------------------------------------------------------------------------------
// Construcao das redes com as funcoes do editor
// ----------------------------------------------------------------------------------------------
const stlibsDir = join(process.cwd(), 'node_modules', 'strucpp', 'libs')
const systemLibraries = stlibsToSystemLibraries(
  readdirSync(stlibsDir)
    .filter((f) => f.endsWith('.stlib'))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(stlibsDir, f), 'utf-8'))),
)

function resolveBlock(blockType: string): BlockVariant {
  const pou = systemLibraries.flatMap((lib) => lib.pous).find((p) => p.name.toLowerCase() === blockType.toLowerCase())
  if (!pou) throw new Error(`bloco ${blockType} nao encontrado`)
  return {
    name: pou.name,
    type: pou.type,
    variables: pou.variables.map((v) => ({ name: v.name, class: v.class, type: v.type })),
    documentation: pou.documentation,
    extensible: pou.extensible ?? false,
  }
}

const findVar = (name: string) => {
  const v = variables.find((x) => x.name.toLowerCase() === name.toLowerCase())
  if (!v) throw new Error(`variavel ${name} nao declarada`)
  return v
}

const DEFAULT_BOUNDS: [number, number] = [300, 100]
const labels: LadderLabelSource = { pouVariables: variables, globalVariables: [] }

function buildRung(index: number, spec: Rung): RungLadderState {
  const rungId = `rung_main_${newGraphicalEditorNodeID('RUNG').split('_').pop()}`
  const { powerRail } = defaultCustomNodesStyles
  const leftRail = nodesBuilder.powerRail({
    id: `left-rail-${rungId}`,
    posX: 0,
    posY: DEFAULT_BOUNDS[1] / 2 - powerRail.height / 2,
    connector: 'right',
    handleX: powerRail.width,
    handleY: DEFAULT_BOUNDS[1] / 2,
  })
  const rightRail = nodesBuilder.powerRail({
    id: `right-rail-${rungId}`,
    posX: DEFAULT_BOUNDS[0],
    posY: DEFAULT_BOUNDS[1] / 2 - powerRail.height / 2,
    connector: 'left',
    handleX: DEFAULT_BOUNDS[0] - powerRail.width,
    handleY: DEFAULT_BOUNDS[1] / 2,
  })
  const nodes: Node[] = [{ ...leftRail, selected: false }]
  let edges: Edge[] = [
    {
      id: `e_${leftRail.id}_${rightRail.id}`,
      source: leftRail.id,
      target: rightRail.id,
      sourceHandle: leftRail.data.handles[0].id,
      targetHandle: rightRail.data.handles[0].id,
      type: 'smoothstep',
    },
  ]
  let previous = leftRail.id
  const wire = (node: Node) => {
    nodes.push(node)
    const soFar: RungLadderState = {
      id: rungId,
      comment: spec.comment,
      defaultBounds: DEFAULT_BOUNDS,
      reactFlowViewport: DEFAULT_BOUNDS,
      selectedNodes: [],
      nodes: [...nodes, rightRail],
      edges,
    }
    edges = connectNodes(soFar, previous, node.id, 'serial')
    previous = node.id
  }

  for (const el of spec.elements) {
    if (el.kind === 'contact' || el.kind === 'coil') {
      const id = newGraphicalEditorNodeID(el.kind.toUpperCase())
      const variant = el.kind === 'contact' && el.neg ? 'negated' : 'default'
      const built =
        el.kind === 'contact'
          ? nodesBuilder.contact({ id, posX: 0, posY: 0, handleX: 0, handleY: 0, variant })
          : nodesBuilder.coil({ id, posX: 0, posY: 0, handleX: 0, handleY: 0, variant: 'default' })
      wire({ ...built, selected: false, data: { ...built.data, variable: findVar(el.v) } })
      continue
    }
    const variant = resolveBlock(el.type)
    const built = nodesBuilder.block({
      id: newGraphicalEditorNodeID('BLOCK'),
      posX: 0,
      posY: 0,
      handleX: 0,
      handleY: 0,
      variant,
      // undefined = padrao do editor ao soltar o bloco (EN/ENO quando IN/OUT nao sao BOOL)
      executionControl: undefined as unknown as boolean,
    })
    const railIn = built.data.inputHandles[0]?.id
    const railOut = built.data.outputHandles[0]?.id
    const inputIds = new Set(built.data.inputHandles.map((h) => h.id))
    const connectedVariables = Object.entries(el.pins).map(([pin, value]) => {
      if (pin === railIn || pin === railOut) throw new Error(`${el.type}.${pin} e conector de trilho`)
      if (!built.data.inputHandles.concat(built.data.outputHandles).some((h) => h.id === pin))
        throw new Error(`${el.type} nao possui o pino ${pin}`)
      const declared = variables.find((v) => v.name === value)
      return {
        handleId: pin,
        type: inputIds.has(pin) ? 'input' : 'output',
        variable: declared ?? { name: value },
      }
    })
    wire({
      ...built,
      selected: false,
      data: {
        ...built.data,
        variable: el.instance ? findVar(el.instance) : built.data.variable,
        connectedVariables,
      },
    } as Node)
  }
  nodes.push({ ...rightRail, selected: false })

  const laid = relayoutRung(
    {
      id: rungId,
      comment: spec.comment,
      defaultBounds: DEFAULT_BOUNDS,
      reactFlowViewport: DEFAULT_BOUNDS,
      selectedNodes: [],
      nodes,
      edges,
    },
    labels,
  )
  void index
  return { ...laid, nodes: laid.nodes.map((n) => ({ ...n, selected: false })) }
}

describe('Semaforo - geracao do POU Ladder', () => {
  it('gera main.ld, valida com o schema do editor e exporta o PDF de impressao', async () => {
    const out = process.env.SEMAFORO_OUT
    if (!out) throw new Error('defina SEMAFORO_OUT')

    const builtRungs = rungs.map((r, i) => buildRung(i, r))
    const body = { name: 'main', rungs: builtRungs }

    // Mesmo schema usado pelo editor para validar o corpo LD ao abrir o projeto
    const parsed = zodLadderFlowSchema.safeParse(body)
    if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues.slice(0, 5)))

    const pou: PLCPou = {
      name: 'main',
      pouType: 'program',
      interface: { variables },
      body: { language: 'ld', value: body },
      documentation:
        'Semáforo de cruzamento (Rua A x Rua B) - máquina de estados em Ladder com TON independentes. UEA - Automação Industrial.',
    }
    const text = serializeGraphicalPouToString(pou)
    mkdirSync(join(out, 'pous', 'programs'), { recursive: true })
    writeFileSync(join(out, 'pous', 'programs', 'main.ld'), text)

    // Resumo legivel das redes (para documentacao)
    const resumo = rungs.map((r, i) => ({
      rede: i + 1,
      comentario: r.comment,
      elementos: r.elements.map((e) =>
        e.kind === 'contact'
          ? `${e.neg ? '[/' : '['}${e.v}]`
          : e.kind === 'coil'
            ? `(${e.v})`
            : `${e.type}${e.instance ? ` ${e.instance}` : ''}{${Object.entries(e.pins)
                .map(([k, v]) => `${k}=${v}`)
                .join(', ')}}`,
      ),
    }))
    writeFileSync(join(out, '..', 'redes-ladder.json'), JSON.stringify(resumo, null, 2))

    // Exportacao "Imprimir / PDF" do proprio editor (desenho real das redes Ladder)
    const pdf = await renderProjectToPdf(
      {
        projectName: 'Semaforo',
        mode: 'normal',
        pagePolicy: 'new-page-per-pou',
        page: { size: 'a4', orientation: 'portrait', marginsPt: { top: 36, right: 36, bottom: 36, left: 36 } },
        pous: [
          {
            name: 'main',
            kind: 'ld',
            rungs: builtRungs,
            variables: variables.map((v) => ({
              name: v.name,
              varClass: v.class ?? '',
              flag: v.flag ?? '',
              type: v.type.value,
              location: v.location,
              initialValue: v.initialValue ?? '',
              documentation: v.documentation,
              debug: v.debug ?? false,
            })),
            labels,
          },
        ],
      },
      getEmbeddedFontSet(),
    )
    writeFileSync(join(out, '..', 'ladder-impressao-editor.pdf'), pdf)
    expect(builtRungs.length).toBe(rungs.length)
  })
})
