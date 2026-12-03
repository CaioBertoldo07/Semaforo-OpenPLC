// Renderiza quadros avulsos para conferência. Uso: node scripts/stills.mjs 120 900 4300 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Apresentacao" });
for (const a of process.argv.slice(2)) {
  const frame = Number(a);
  await renderStill({ serveUrl, composition, frame, output: `scripts/saida/stills/f${String(frame).padStart(5, "0")}.png`, scale: 0.5 });
  console.log("ok", frame);
}
