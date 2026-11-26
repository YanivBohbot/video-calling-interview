// Records the real TalentIQ app for the presentation video, one scenario at a time.
// Usage (backend :3001, frontend :5174, Docker up): node record.mjs <outDir> [scenario ...]
import { record } from "./lib/record.mjs";
import { SCENARIOS } from "./scenarios/index.mjs";

const [outDir, ...names] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: node record.mjs <outDir> [scenario ...]");
  process.exit(1);
}
for (const name of names.length ? names : Object.keys(SCENARIOS)) {
  const scenario = SCENARIOS[name];
  if (!scenario) throw new Error(`unknown scenario: ${name}`);
  await record(name, scenario, outDir);
}
