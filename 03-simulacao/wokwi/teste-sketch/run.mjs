import { runClang } from '@yowasp/clang';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2];
const files = { 'Arduino.h': readFileSync(dir + '/Arduino.h'), 'sketch.cpp': readFileSync(dir + '/sketch.cpp'), 'stub.cpp': readFileSync(dir + '/stub.cpp') };
try {
  const out = await runClang(['clang++', '--target=wasm32-wasip1', '-std=c++17', '-O1', '-Wall', '-Wextra', '-o', 'teste.wasm', 'sketch.cpp', 'stub.cpp'], files);
  writeFileSync(dir + '/teste.wasm', out['teste.wasm']);
  console.log('compilou');
} catch (e) { console.log('ERRO', e.code, e.message); process.exit(1); }
