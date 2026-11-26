# The AI interviewer reads the whiteboard — design

Date: 2026-11-26 · Status: approved by the user (2026-11-26) · Size: small change

## Why

System-design questions are answered on the whiteboard, but the AI interviewer (text or avatar)
cannot see it: its tools read and run code only. The user wants the AI to comment on the
candidate's actual diagram, and to show it in the demo video
(`2026-11-26-demo-video-design.md`), which waits for this feature.

## Today

- `components/Whiteboard.tsx` is a bare `<Tldraw>`: no sync, no persistence. Each person has
  their own board, and both rooms mount it only on the "System Design" tab
  (`{activeTab === 'design' && <Whiteboard />}`), so switching tabs erases the drawing.
- The code reaches the agent with every candidate message (`code`, `language` in the turn body);
  `read_candidate_code` reads it from the runtime context, never checkpointed.
- `express.json()` keeps its default 100 kB body limit.

## Goals

- The agent can look at the candidate's whiteboard when it needs to, in text and avatar mode.
- The candidate's drawing survives tab switches (and a reload).

## Non-goals (user, 2026-11-26)

- A shared live whiteboard (the interviewer seeing the candidate draw): later, separately.
- The coach's report using the whiteboard.

## Approaches

- **Image with the message + a describing tool** ← chosen. The candidate's browser exports the
  board as a PNG data URL and sends it with each message when the board is not empty, like the
  code. `read_whiteboard` hands it to a vision call that describes the diagram, and returns that
  text. Images never enter the checkpointed thread; works with any provider.
- Image returned by the tool itself: OpenAI tool messages accept text only. Ruled out.
- Upload the board to the server on every change, the tool fetches the latest: more moving parts
  (storage, upload endpoint, staleness) for the same result. Ruled out.

## Design

- **Frontend**
  - `Whiteboard` keeps its drawing: `persistenceKey={`talentiq-whiteboard-${interviewId}`}`,
    and both rooms keep it mounted on every tab (hidden when not active), like the editor.
  - `Whiteboard` exposes `exportPng(): Promise<string | null>` (null when the page has no
    shapes): `editor.toImageDataUrl(ids, { format: 'png', background: true, scale ≤ 1 })`,
    longest side capped at 1600 px.
  - The candidate's turn (text panel and avatar) sends `whiteboard` (the data URL) next to
    `code` and `language`.
- **Backend**
  - Turn body schema: `whiteboard`, optional, a `data:image/png;base64,` string, at most 4 MB.
  - Body limit 5 MB on the AI routes only (`/api/interviews/:id/ai`), 100 kB elsewhere.
  - Runtime context gains `whiteboard`. New tool `read_whiteboard` (no arguments): no image →
    "(the whiteboard is empty)"; else returns `describeWhiteboard(dataUrl)`.
  - `describeWhiteboard` is injected (like `runCode`); `container.js` builds it from `AI_MODEL`
    (vision-capable) with a short prompt in `ai/prompts/` asking for the components, the
    connections and any text on the board, factually, without judging the design.
  - Both interviewer prompts: for system-design questions, call `read_whiteboard` before
    commenting on the candidate's design.
- **Tests**: tool (empty / described), turn schema (accepted, wrong prefix, too big), body limit
  per route, agent wiring with a fake describer; frontend export helper (no shapes → null).
  A real-model check: a drawn diagram is described.

## Left to the builder

- Exact copy of the vision prompt and the tool description.
- How the hidden whiteboard is laid out (CSS) as long as it stays mounted.
