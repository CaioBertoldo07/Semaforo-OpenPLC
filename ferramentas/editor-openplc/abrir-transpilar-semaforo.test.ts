/**
 * Validacao de abertura do projeto Semaforo com o parser do proprio editor (parseProjectFiles,
 * o mesmo usado em "Abrir projeto"), verificacao de ida e volta (abrir -> salvar sem alteracoes
 * produz o mesmo arquivo) e exportacao do Structured Text gerado a partir do Ladder pelo
 * transpilador do editor (transpileToSt), o mesmo passo "Generating Structured Text..." da compilacao.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { transpileToSt } from '../../backend/shared/transpilers/st-transpiler'
import { fromPortShape } from '../../backend/shared/transpilers/transpile-from-port'
import { parseProjectFiles } from '../../backend/shared/utils/parse-project-files'
import { serializeGraphicalPouToString } from '../../frontend/utils/PLC/pou-text-serializer'
import type { PLCProjectData } from '../../middleware/shared/ports/types'

describe('Semaforo - abertura e transpilacao', () => {
  it('abre o projeto sem avisos, preserva o arquivo ao salvar e gera o ST', () => {
    const dir = process.env.SEMAFORO_OUT
    if (!dir) throw new Error('defina SEMAFORO_OUT')
    const read = (p: string) => readFileSync(join(dir, p), 'utf-8')
    const ldPath = 'pous/programs/main.ld'
    const ldText = read(ldPath)

    const parsed = parseProjectFiles(
      dir,
      read('project.json'),
      read('devices/configuration.json'),
      read('devices/pin-mapping.json'),
      [{ relativePath: join('pous', 'programs', 'main.ld'), content: ldText }],
      [],
      [],
    )
    const report = {
      warnings: parsed.warnings ?? [],
      fatalErrors: parsed.fatalErrors ?? [],
      pous: parsed.projectData.pous.map((p) => ({
        name: p.name,
        type: p.pouType,
        language: p.body.language,
        variables: p.interface?.variables.length,
        rungs: (p.body.value as { rungs: unknown[] }).rungs.length,
      })),
      board: parsed.deviceConfiguration?.deviceBoard,
    }
    expect(report.fatalErrors).toEqual([])
    expect(report.warnings).toEqual([])

    // Ida e volta: o POU aberto, serializado novamente, deve gerar o mesmo texto do disco
    const pou = parsed.projectData.pous[0]
    const again = serializeGraphicalPouToString(pou)
    const roundTrip = again === ldText

    const projectData = parsed.projectData as unknown as PLCProjectData
    const st = transpileToSt(fromPortShape(projectData))
    if (!st.programSt || st.errors.length > 0) throw new Error(st.errors.join('\n'))
    writeFileSync(join(dir, '..', 'semaforo.st'), st.programSt)
    writeFileSync(join(dir, '..', 'abertura-relatorio.json'), JSON.stringify({ ...report, roundTrip }, null, 2))
    expect(roundTrip).toBe(true)
  })
})
