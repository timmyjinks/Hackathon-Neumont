import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import compiler from "./upstream/server/compiler/index.js";
import sandbox from "./upstream/server/sandbox/frame.js";

const output = new URL("../../public/dil-replica/", import.meta.url);
const programs = {};
for (const kind of ["worked_example", "comparison", "flow_diagram"]) {
  const source = readFileSync(new URL(`${kind}.dil`, import.meta.url), "utf8");
  const { code, constants, diagnostics } = compiler.compile(source);
  if (diagnostics.length) {
    throw new Error(`Could not compile ${kind}.dil: ${JSON.stringify(diagnostics)}`);
  }
  programs[kind] = { compiledDil: code, constants };
}

mkdirSync(output, { recursive: true });
cpSync(new URL("upstream/public/dil", import.meta.url), output, { recursive: true });
cpSync(new URL("upstream/LICENSE", import.meta.url), new URL("LICENSE", output));
for (const file of ["teaching-aid.js", "teaching-aid.css"]) {
  cpSync(new URL(file, import.meta.url), new URL(file, output));
}
writeFileSync(new URL("runner.html", output), sandbox.buildFrameHtml());
writeFileSync(new URL("programs.js", output), `export default ${JSON.stringify(programs)};\n`);
