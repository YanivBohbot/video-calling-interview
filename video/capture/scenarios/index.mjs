import { smoke } from "./smoke.mjs";
import { create } from "./create.mjs";
import { room } from "./room.mjs";
import { textAi } from "./textAi.mjs";
import { avatarInterview, avatarHebrew, owner } from "./avatar.mjs";

// Scenario name → function; `node record.mjs <out>` records them in this order.
export const SCENARIOS = { create, room, textAi, avatarInterview, avatarHebrew, owner, smoke };
