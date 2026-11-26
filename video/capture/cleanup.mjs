// Deletes the interviews the capture created (listed in <outDir>/state.json) with the same SQL
// delete as the app (AI sessions cascade). Demo visitors cannot delete through the app.
// Usage (repo root's docker compose running): node cleanup.mjs <outDir>
import { execFileSync } from "node:child_process";
import { loadState } from "./lib/record.mjs";

const outDir = process.argv[2];
if (!outDir) {
  console.error("usage: node cleanup.mjs <outDir>");
  process.exit(1);
}
const ids = Object.values(loadState(outDir))
  .map((entry) => entry?.id)
  .filter((id) => /^[a-z0-9]+$/.test(id ?? ""));
if (ids.length === 0) {
  console.log("nothing to delete");
  process.exit(0);
}
const list = ids.map((id) => `'${id}'`).join(",");
const out = execFileSync(
  "docker",
  ["compose", "exec", "-T", "postgres", "psql", "-U", "talentiq", "-d", "talentiq", "-c", `delete from interviews where id in (${list})`],
  { encoding: "utf8", cwd: new URL("../..", import.meta.url) },
);
console.log(out.trim(), `(${ids.join(", ")})`);
