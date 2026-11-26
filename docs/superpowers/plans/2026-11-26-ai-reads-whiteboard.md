# AI Reads the Whiteboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The AI interviewer (text and avatar) can look at the candidate's whiteboard through a `read_whiteboard` tool, and the candidate's drawing survives tab switches and reloads.

**Architecture:** The candidate's browser exports the tldraw board as a PNG data URL and sends it with each AI turn, next to `code`/`language`. The agent's runtime context carries it (never checkpointed); `read_whiteboard` passes it to a vision call that returns a text description.

**Tech Stack:** Express 5, zod, LangChain 1.5 (`createAgent`, `tool`, `initChatModel`), React 19, tldraw 4, vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-ai-reads-whiteboard-design.md`

## Global Constraints

- Whiteboard payload: a string starting with `data:image/png;base64,`, at most 4 MB (4_000_000 chars); optional.
- Body limit: 5 MB on `/api/interviews/:id/ai` only; every other route keeps express's default 100 kB.
- Export: PNG, background on, longest side ≤ 1600 px (`scale = min(1, 1600 / longest side)`); no shapes → no image (`null`).
- Persistence key: `talentiq-whiteboard-${interviewId}`.
- Outside `src/ai/`, code imports only `ai/agents/<x>/index.js`, `ai/workflows/<x>/index.js`, `ai/checkpointer.js`; `tools/`, `prompts/` never import an agent (`tests/architecture/aiWiring.test.js`). Nothing in `src/ai/` reads `process.env`.
- Never checkpoint the image: it lives in the runtime context only.
- No `Co-Authored-By` / Claude lines in commits.

## Review Focus

1. A turn with no whiteboard (text questions, empty board): the body omits `whiteboard`, the tool answers "(the whiteboard is empty)", nothing breaks. → Task 1 and Task 2 tests.
2. A large board (> 100 kB) on the AI route is accepted, while a 200 kB body on another route still gets 413. → Task 2 HTTP test.
3. The describer fails (model error / timeout): the tool returns a short failure text instead of throwing, so the turn continues. → Task 1 test.
4. Switching Code → System Design → Code → System Design keeps the drawing (component stays mounted). → Task 3 manual check.
5. Avatar mode sends the board too (not only the text panel). → Task 3 check in `useAvatarInterviewer`.

---

### Task 1: `read_whiteboard` tool and the whiteboard describer

**Files:**
- Create: `backend/src/ai/tools/readWhiteboard.js`, `backend/src/ai/prompts/whiteboard.js`, `backend/src/ai/agents/interviewer/whiteboard.js`
- Modify: `backend/src/ai/tools/index.js`, `backend/src/ai/prompts/index.js`
- Test: `backend/src/tests/ai/tools/readWhiteboard.test.js`, `backend/src/tests/ai/agents/interviewer/whiteboard.test.js`

**Interfaces:**
- Produces: `createReadWhiteboardTool({ describeWhiteboard }) → tool` named `read_whiteboard` (`READ_WHITEBOARD_TOOL`), no arguments, reads `runtime.context.whiteboard`.
- Produces: `createWhiteboardDescriber({ model }) → (dataUrl: string) => Promise<string>`; `model` is a `"provider:model"` string (→ `initChatModel`) or a chat model instance.
- Produces: `WHITEBOARD_PROMPT` (string) in `ai/prompts/whiteboard.js`.

- [ ] **Step 1: Write the failing tests**

`readWhiteboard.test.js`:
- `"says the board is empty when there is no image"`: invoke with `{ context: {} }` → `"(the whiteboard is empty)"`; `describeWhiteboard` not called.
- `"returns the description of the image"`: context `{ whiteboard: "data:image/png;base64,AAA" }`, describer resolves `"A box API → DB"` → result contains `"A box API → DB"`; describer called with that data URL.
- `"does not throw when the describer fails"`: describer rejects → result is `"(the whiteboard could not be read)"`.

`whiteboard.test.js` (describer):
- `"sends the prompt and the image to the model and returns its text"`: a fake model whose `invoke(messages)` records its input and returns `new AIMessage("Load balancer, two API servers, Postgres")` → returns that text; the human message content holds a text part with `WHITEBOARD_PROMPT` and an `image_url` part with the data URL.

- [ ] **Step 2: Run them, expect failures** — `cd backend && npx vitest run src/tests/ai/tools/readWhiteboard.test.js src/tests/ai/agents/interviewer/whiteboard.test.js` → FAIL (modules missing).

- [ ] **Step 3: Implement**
- Tool: like `readCandidateCode.js`; description: look at the candidate's whiteboard (system-design diagrams) before commenting on their design.
- Describer: one `model.invoke([new HumanMessage({ content: [{ type: "text", text: WHITEBOARD_PROMPT }, { type: "image_url", image_url: { url: dataUrl } }] })])`, returns the text content. String model → `await initChatModel(model)` once, lazily.
- Prompt: list the components, the connections (arrows, with direction) and any text written on the board, factually, without judging the design; say so if it is unreadable.

- [ ] **Step 4: Run them, expect PASS.**

- [ ] **Step 5: Commit** — `feat(ai): read_whiteboard tool and whiteboard describer`

### Task 2: Wire the whiteboard through the API and the agent

**Files:**
- Modify: `backend/src/validators/practice.schemas.js` (`practiceMessageBody`), `backend/src/app.js`, `backend/src/services/practice.service.js` (`streamMessage`), `backend/src/ai/agents/interviewer/agent.js` (`contextSchema`, tools, `streamTurn`, factory params), `backend/src/ai/prompts/interviewer.js` (both prompts)
- Test: `backend/src/tests/http/validation.test.js`, `backend/src/tests/http/practice.test.js`, `backend/src/tests/ai/agents/interviewer/agent.test.js`, `backend/src/tests/ai/prompts/interviewer.test.js`

**Interfaces:**
- Consumes: Task 1's `createReadWhiteboardTool`, `createWhiteboardDescriber`.
- Produces: `createPracticeInterviewer({ ..., describeWhiteboard? })` — default `createWhiteboardDescriber({ model })`; `streamTurn({ ..., whiteboard? })`; message body field `whiteboard`.

- [ ] **Step 1: Write the failing tests**
- validation: `POST …/ai/sessions/:sid/messages` with `whiteboard: "data:image/jpeg;base64,AA"` → 400; with a valid PNG data URL → not 400.
- practice (HTTP): a message with a 300 kB PNG data URL is accepted (not 413) and the fake interviewer receives `whiteboard`; a 200 kB JSON body on `POST /api/interviews` → 413.
- agent: with `describeWhiteboard` faked and a model that calls `read_whiteboard`, the tool event is emitted and the next model call sees the fake description in a tool message; without `whiteboard` in the turn → `"(the whiteboard is empty)"`.
- prompts: both `buildInterviewerPrompt(...)` and `buildAvatarInterviewerPrompt(...)` contain `read_whiteboard`.

- [ ] **Step 2: Run them, expect failures.**

- [ ] **Step 3: Implement**
- Schema: `whiteboard: z.string().startsWith("data:image/png;base64,", …).max(4_000_000, …).optional()`.
- `app.js`: before the global `express.json()`, `app.use("/api/interviews/:id/ai", express.json({ limit: "5mb" }))` (body-parser skips an already-parsed body).
- Service: pass `whiteboard` to `streamTurn` only (not to `claimMessage`).
- Agent: `contextSchema` gains `whiteboard: z.string().optional()`; add the tool; `streamTurn` puts `whiteboard` in `context`.
- Prompts, one line each: for system-design questions, the candidate draws on the whiteboard; call `read_whiteboard` before commenting on their design.

- [ ] **Step 4: Run the full backend suite** — `cd backend && npm test` → all pass (482 before this plan, plus the new ones), including `tests/architecture/aiWiring.test.js`.

- [ ] **Step 5: Commit** — `feat(ai): the interviewer reads the candidate's whiteboard`

### Task 3: Frontend — keep the drawing and send it with each turn

**Files:**
- Create: `frontend/src/lib/whiteboardExport.ts`, test `frontend/src/lib/whiteboardExport.test.ts`
- Modify: `frontend/src/components/Whiteboard.tsx`, `frontend/src/pages/CandidateRoom.tsx`, `frontend/src/pages/InterviewRoom.tsx`, `frontend/src/lib/aiInterviewer.ts` (`send` body type), `frontend/src/components/ai/AiInterviewerPanel.tsx`, `frontend/src/lib/useAvatarInterviewer.ts`

**Interfaces:**
- Produces: `exportWhiteboard(editor: Pick<Editor, 'getCurrentPageShapeIds' | 'getCurrentPageBounds' | 'toImageDataUrl'>, maxSide = 1600): Promise<string | null>`; `WhiteboardHandle = { exportPng(): Promise<string | null> }`; `<Whiteboard interviewId ref>`; `getWhiteboard?: () => Promise<string | null>` prop on `AiInterviewerPanel` and option on `useAvatarInterviewer`.

- [ ] **Step 1: Write the failing test** (`whiteboardExport.test.ts`)
- `"returns null when the page has no shapes"`: fake editor with an empty set → `null`, `toImageDataUrl` not called.
- `"exports a PNG capped at 1600 px on the longest side"`: fake editor with one shape and `getCurrentPageBounds()` → `{ w: 3200, h: 1000 }`; `toImageDataUrl` resolves `{ url: 'data:image/png;base64,X', width: 1600, height: 500 }` → returns that URL; called once with the shape ids and `{ format: 'png', background: true, scale: 0.5 }`.
- `"never upscales a small drawing"`: bounds `{ w: 400, h: 300 }` → `scale: 1`.

- [ ] **Step 2: Run it, expect FAIL** — `cd frontend && npx vitest run src/lib/whiteboardExport.test.ts`.

- [ ] **Step 3: Implement**
- `whiteboardExport.ts` as above.
- `Whiteboard.tsx`: `persistenceKey`, `onMount` keeps the editor, `useImperativeHandle(ref, () => ({ exportPng }))`.
- Both rooms: the whiteboard stays mounted on every tab (`className={activeTab === 'design' ? 'h-full' : 'hidden'}`), with `interviewId`; the candidate room keeps a `ref` and passes `getWhiteboard` to the panel and the avatar hook.
- `aiInterviewer.send` body: `{ text, code, language, whiteboard?: string }`; the panel and `useAvatarInterviewer.runTurn` await `getWhiteboard()` before sending and omit the field when null.

- [ ] **Step 4: Verify** — `cd frontend && npx tsc -b && npm test` → typecheck clean, all tests pass.

- [ ] **Step 5: Commit** — `feat(room): the candidate's whiteboard persists and goes to the AI interviewer`

### Task 4: End-to-end check with the real model

- [ ] **Step 1:** Start backend and frontend; in Chrome, open a candidate room of an interview with a system-design question; draw boxes "Client", "API", "DB" with arrows on the whiteboard; switch to Code and back: the drawing is still there.
- [ ] **Step 2:** In the AI panel (text mode), write "Here is my design, what do you think?" → the backend log shows `read_whiteboard`, and the reply names the drawn components.
- [ ] **Step 3:** Reload the room → the drawing is still there.
- [ ] **Step 4:** Delete the test interview (SQL delete as the app does), commit nothing else.
