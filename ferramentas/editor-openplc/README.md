# Ferramentas ligadas ao OpenPLC Editor

Estes três arquivos rodam **dentro do código-fonte oficial do OpenPLC Editor v4.4.0**. Eles usam as funções do
próprio editor e não implementam um formato próprio.

| Arquivo | O que faz |
|---|---|
| `gerar-semaforo.test.ts` | Gera o POU Ladder `main.ld` com as funções de construção de diagramas do editor (`nodesBuilder`, `connectNodes`, `relayoutRung`) e o valida com o esquema do editor (`zodLadderFlowSchema`). Também gera a impressão PDF das redes com o motor de impressão do editor |
| `abrir-transpilar-semaforo.test.ts` | Abre o projeto com o leitor oficial (`parseProjectFiles`), confirma que não há avisos nem erros, faz o teste de ida e volta (releitura e regravação idênticas) e exporta o ST com o transpilador do editor |
| `simular-semaforo.test.ts` | Carrega o `simulator.wasm` compilado no módulo de simulação oficial e lê as variáveis pelo depurador oficial (Modbus RTU), gravando os traços de `06-testes/tracos/` |

## Por que gerar o Ladder por código e não desenhar na interface?

Quando o Ladder foi gerado, o instalador oficial estava bloqueado pelo Controle Inteligente de Aplicativos do
Windows desta máquina. Por isso o editor foi executado a partir do código-fonte, sem interface gráfica para
desenhar as redes. Mais tarde o editor foi instalado pelo instalador oficial e compilou o mesmo projeto sem erros.

Gerar as redes com as **funções do próprio editor** garante um arquivo nativo, idêntico ao que a interface
salvaria. Isso foi confirmado pelo leitor oficial e pelo teste de ida e volta. O projeto abre normalmente na
interface do OpenPLC Editor para edição manual.

## Como reproduzir

```bash
git clone --branch v4.4.0 https://github.com/Autonomy-Logic/openplc-editor ope
cd ope
npm install --engine-strict=false     # o repositório pede Node 22; foi usado o Node 24
mkdir -p src/__semaforo__/__tests__
cp <repo>/ferramentas/editor-openplc/*.ts src/__semaforo__/__tests__/

# 1) Criar o projeto vazio com o CLI do editor (linguagem LD, tarefa de 20 ms)
electron release/app/dist/main/main.js --cli create Semaforo --path <pasta> --language ld --time "T#20ms" --user-data <ud>

# 2) Gerar o Ladder e depois abrir/transpilar (nesta ordem)
SEMAFORO_OUT=<pasta>/Semaforo npx jest --config jest.config.json gerar-semaforo
SEMAFORO_OUT=<pasta>/Semaforo npx jest --config jest.config.json abrir-transpilar

# 3) Compilar para o simulador
electron release/app/dist/main/main.js --cli compile <pasta>/Semaforo --target "OpenPLC Simulator" --user-data <ud>

# 4) Executar os cenários A, B e C e analisar
SEMAFORO_BUILD="<pasta>/Semaforo/build/OpenPLC Simulator" SEMAFORO_TRACOS=<repo>/06-testes/tracos \
  npx jest --config jest.config.json simular-semaforo --runInBand
python <repo>/06-testes/analisar_tracos.py
```

Antes do passo 3, o build precisa das ferramentas que o próprio editor baixa: STruC++ e clang WASM
(`npm run download-binaries`).

**Observação:** os blocos EQ e MOVE recebem identificadores aleatórios a cada geração. Por isso os nomes das
variáveis `_TMP_*` mudam no ST, mas a lógica não. Isso foi conferido comparando os dois ST com os nomes
normalizados.
