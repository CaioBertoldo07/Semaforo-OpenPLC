# Vídeo de apresentação (Remotion)

Edição do vídeo `05-defesa/video/apresentacao.mp4`: narração gravada pelo autor, legendas e cenas montadas com
gravações reais de tela e com os dados medidos nos testes.

## O que aparece em cada cena e de onde vem

| Cena | Conteúdo | Origem |
|---|---|---|
| 1 Abertura | Wokwi rodando o firmware do Ladder | vídeo real (`public/clips/wokwi-ladder.webm`) |
| 2 O problema | cruzamento e regras | vídeo real do painel web (simulação em JavaScript) |
| 3 A sequência | barra do ciclo de 23 s, ciclo e partida (E0) | animação + vídeo real do painel web |
| 4 O programa Ladder | páginas do Ladder com as redes ativas destacadas | páginas exportadas do OpenPLC Editor + traços A e B medidos no simulador do OpenPLC (reproduzidos) |
| 5 O circuito | LEDs no Wokwi, esquema elétrico, cálculo da corrente | vídeo real + `02-diagramas` |
| 6 Testes | diagrama de tempo do traço A, números do relatório | `06-testes/tracos`, `06-testes/relatorio-testes.md` |
| 7 ESP32 virtual | upload do firmware, partida e ciclo acelerado 3× | vídeo real do wokwi.com + leituras dos LEDs feitas na gravação |
| 8 Painel web | velocidade 5× e injeção de estado inválido | vídeo real do painel web |
| 9 Fechamento | pendências de hardware e o que foi validado | texto |

Cada trecho na tela tem um selo dizendo se é vídeo real, dado medido reproduzido ou desenho, e a velocidade
quando não é 1×. O painel web é uma simulação em JavaScript e não executa o Ladder. Não há nenhuma imagem de
hardware físico.

## Como regerar

```bash
npm install
python scripts/editar_audio.py          # public/narracao.wav -> public/narracao-editada.wav (cortes e silêncios)
node scripts/reduzir_dados.mjs          # traços e leituras do Wokwi -> src/dados/*.json
npx remotion studio                     # prévia
npx remotion render Apresentacao ../../05-defesa/video/apresentacao.mp4 --codec=h264 --crf=20
```

As gravações de tela já estão em `public/clips/`. Para gravá-las de novo (Playwright + Chrome), use
`scripts/gravar_simulador_web.py` e `scripts/gravar_wokwi.py`. Este último abre um projeto novo no wokwi.com sem
login e não salva nada.

## Narração e legendas

- `public/narracao.wav` é a gravação original normalizada.
- `scripts/editar_audio.py` remove 3 trechos repetidos e marca os cortes em `src/tempo.ts`. Os cortes foram
  conferidos transcrevendo as emendas com `scripts/transcrever-trecho.mts`.
- As legendas (`src/legendas.ts`) vieram da transcrição local com Whisper (`scripts/transcrever.mts`, modelo
  large-v3-turbo) e foram revisadas à mão.
- Todos os tempos do roteiro estão em segundos do áudio original. `s2o()` converte esses tempos para o vídeo
  final.
