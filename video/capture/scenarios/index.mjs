import { smoke } from "./smoke.mjs";
import { create } from "./create.mjs";

// Scenario name → function; `node record.mjs <out>` records them in this order.
export const SCENARIOS = { create, smoke };
