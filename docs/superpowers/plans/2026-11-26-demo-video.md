# Demo Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Remotion presentation video of TalentIQ (16:9, 4:5 LinkedIn, README GIF) built from real recordings of the running app, with English subtitles and the avatar's real voice.

**Architecture:** `video/capture/` (Node + Playwright) drives the real app scenario by scenario and records each as `<name>.mp4` (CDP screencast, true timestamps) + `<name>.json` (marks), plus `<name>.audio.webm` for avatar scenes (in-page recorder of the avatar's remote audio). `video/remotion/` edits those clips with title cards, an architecture scene, camera moves, subtitles and the avatar audio, after the market-intelligence video (`F:\langchain-langgraph-mcp\Finance-Market-Intelligence-Multi-Agents-System\dev-market\video`).

**Tech Stack:** Node 24, Playwright (Chromium), ffmpeg (on PATH), Remotion 4.0.541 (as the reference project), React 19, TypeScript, vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-demo-video-design.md`

## Global Constraints

- Everything shown comes from the real app, real models, real LiveAvatar (sandbox). No mocked screens.
- Subtitles in English. No voice-over, no music. Avatar voice in scenes 8–10 only; the GIF is silent.
- Formats: `Interview` 1920×1080 (~3:15), `LinkedIn` 1080×1350 (~2:20), `ReadmeGif` 960×540 (~16 s), 30 fps.
- Capture viewport 1920×1080; record one scenario at a time (memory is short).
- Interviewer side in demo mode ("Continue as Guest (Demo Mode)"); no Clerk sign-in, no passwords typed.
- Capture browser flags: `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`; the candidate's camera is turned off in the call.
- Candidate's spoken answers are typed in "Type instead"; each avatar question is its own sandbox take (≤ 60 s).
- No product code changes. Capture-only code lives under `video/`.
- Clips, audio, renders, `state.json` are gitignored. Capture data (interviews on the demo account) is deleted with SQL afterwards (`delete from interviews where id in (...)`; AI sessions cascade). Never `prisma migrate reset`.
- Remotion versions pinned exactly as in the reference `package.json` (4.0.541 family, react 19.3.1).
- No `Co-Authored-By` / Claude lines in commits.

## Content (fixed by the spec)

- Coding question (question 0): "Valid Parentheses — given a string of `()[]{}`, return true if every bracket is closed in the right order." Category `technical`, difficulty `easy`. The candidate's JavaScript solution (stack + map) and a `console.log` of three cases; Run prints `true`, `false`, `true`.
- System-design question (question 1): "Design a photo-sharing service on AWS for 10 million users: uploads, a personalized feed, low latency worldwide. Walk me through your architecture, caching and database choices." Category `system-design`, difficulty `hard`.
- Diagram: `Users` → `CloudFront (CDN)` → `ALB` → `API service (ECS)`; `API service` → `ElastiCache (Redis)` (label `feed cache`), → `RDS PostgreSQL` (label `users, posts`), → `S3 (photos)` (label `upload`), → `SQS` → `Thumbnail worker` → `S3`.
- Typed candidate lines: code ("I'm done, I used a stack and checked the leftovers at the end."), design ("My design is on the whiteboard: CloudFront in front, Redis for the feed, Postgres for users and posts, S3 and SQS for photo processing.").

## Review Focus

1. Monaco auto-closing brackets/quotes double characters when typing the solution → the editor's final text must equal the solution exactly (Task 3 test).
2. The avatar's 60 s sandbox session ends mid-reply → the take must still contain the full question and the reply start; the scenario reconnects per question (Task 4: assert marks `asked` and `replied` exist in each take's JSON).
3. Demo AI generation is 5/h shared → re-running `create` may get 429; the scenario must fail loudly with that message, not record an empty screen (Task 2).
4. Audio and video drift → the audio's start is a mark in the same clock as the screencast frames; Remotion places it with `audioStartFrame()` (Task 6 test).
5. A drawn arrow not snapping to its boxes → `read_whiteboard`'s description must still name the boxes; the scenario checks the avatar's reply names ≥ 3 of `CloudFront`, `Redis`/`ElastiCache`, `PostgreSQL`/`RDS`, `S3`, `SQS` (Task 4).

---

### Task 1: Capture harness (screencast recorder, marks, cursor)

**Files:**
- Create: `video/.gitignore`, `video/capture/package.json`, `video/capture/lib/screencast.mjs`, `video/capture/lib/clip.mjs`, `video/capture/lib/record.mjs`, `video/capture/record.mjs`, `video/capture/scenarios/index.mjs`, `video/capture/scenarios/smoke.mjs`
- Test: `video/capture/lib/screencast.test.mjs`

**Interfaces:**
- Produces: `buildConcat(frames: {ts: number, file: string}[], endTs: number): string` (ffconcat text, each frame's duration = next ts − ts, last = max(endTs − ts, 0.04), last file repeated); `rebaseMarks(marks: {name, wall, ...}[], t0: number): {name, t, ...}[]` (`t` rounded to 0.01 s).
- Produces: `class Clip { constructor(page); page; marks; mark(name, extra?); pause(seconds); click(locator); typeInto(locator, text, delayMs = 45) }` with a visible cursor (init script); `record(name, scenario, outDir, { setup? })` → writes `<outDir>/<name>.mp4` and `<name>.json`; scenarios are `async (ctx) => void` where `ctx = { browser, clip, newClip(page), state }`.
- Produces: CLI `node record.mjs <outDir> [scenario...]`; `scenarios/index.mjs` exports `SCENARIOS` (name → function).

- [ ] **Step 1: Write the failing tests** (`screencast.test.mjs`): `buildConcat` with frames at 10.0, 10.5, 11.0 and end 12.0 → durations `0.5000`, `0.5000`, `1.0000`, last file repeated; one frame with end equal to its ts → duration `0.0400`; `rebaseMarks([{name:'a', wall: 12.345}], 10)` → `[{ name: 'a', t: 2.35 }]`.
- [ ] **Step 2: Run, expect FAIL** — `cd video/capture && npm i && npx vitest run` → module not found.
- [ ] **Step 3: Implement** `screencast.mjs`; `record.mjs` ports the reference `record()` (Chromium launched with the fake-media flags, viewport 1920×1080, `Page.startScreencast` jpeg q88 everyNthFrame 2, frames to a temp dir, ffmpeg concat → `fps=30,format=yuv420p` libx264 crf 18); `clip.mjs` ports the reference `Clip` + `CURSOR_JS`; `smoke.mjs` opens `http://localhost:5174`, marks `loaded`, pauses 2 s.
- [ ] **Step 4: Verify** — `npx vitest run` → PASS; with the app running, `node record.mjs ../remotion/public/clips smoke` → `smoke.mp4` exists, `ffprobe` duration ≥ 2 s, `smoke.json` has `loaded` and `end`.
- [ ] **Step 5: Commit** — `feat(video): capture harness (screencast recorder)`

### Task 2: App helpers and the `create` scenario (dashboard → interview → questions)

**Files:**
- Create: `video/capture/lib/app.mjs`, `video/capture/lib/content.mjs`, `video/capture/scenarios/create.mjs`
- Modify: `video/capture/scenarios/index.mjs`

**Interfaces:**
- Consumes: Task 1's `Clip`, `record`.
- Produces: `content.mjs` exports `CODING_QUESTION`, `DESIGN_QUESTION`, `SOLUTION` (JS string), `DIAGRAM` (`{ boxes: {id, label, x, y, w, h}[], arrows: {from, to, label?}[] }`, page coordinates inside the whiteboard), `LINES` (`{ code, design }`); `app.mjs` exports `loginDemo(page)`, `createInterview(clip, { candidate, company, language, aiOptIn, generate }) → { id, inviteUrl }`, `setQuestions(clip, [q0, q1])` (edits the first two generated questions' text, category, difficulty, keeps only those two, saves).
- Produces: `state.json` in the clips dir: `{ text: {id, inviteUrl}, avatar: {id, inviteUrl}, hebrew: {id, inviteUrl} }`.

- [ ] **Step 1:** Write `create.mjs`: demo login; dashboard (mark `dashboard`); new interview for "Maya Cohen", company "Acme Corp", English, AI opt-in, generate questions (mark `generated`), `setQuestions` with the coding and design questions (mark `saved`), create the invite link (mark `invite`). Then, off camera (no marks), create the `text` interview (no opt-in, coding question only) and the `hebrew` interview (Hebrew, opt-in, same two questions). On a 429 from generation, throw `Error("demo AI generation quota reached (5/h): wait and re-run")`.
- [ ] **Step 2: Verify** — `node record.mjs ../remotion/public/clips create` → `create.mp4` + marks `dashboard`, `generated`, `saved`, `invite`, `end`; `state.json` has three ids; in the DB the avatar interview's `questions` has 2 items with categories `technical`, `system-design`.
- [ ] **Step 3: Commit** — `feat(video): create scenario (interview, AI questions, invite)`

### Task 3: Room, coding and whiteboard helpers; `room` and `textAi` scenarios

**Files:**
- Create: `video/capture/lib/editor.mjs`, `video/capture/lib/draw.mjs`, `video/capture/scenarios/room.mjs`, `video/capture/scenarios/textAi.mjs`
- Test: `video/capture/lib/draw.test.mjs`, `video/capture/lib/editor.test.mjs`
- Modify: `video/capture/scenarios/index.mjs`

**Interfaces:**
- Consumes: `content.mjs` (`SOLUTION`, `DIAGRAM`), `state.json`.
- Produces: `typeCode(clip, code)` — selects all and deletes the starter code, then types each line of `code` with its leading indentation stripped and presses Enter between lines (Monaco auto-indents, and typing a closing bracket it auto-inserted overtypes it); `readEditorValue(page): Promise<string>` (the visible editor text, `.view-lines` innerText); `sameCode(a, b): boolean` (equal once all whitespace is removed); `diagramActions(diagram): Action[]` where `Action = { tool: 'r'|'a', from: [x,y], to: [x,y], label?: string }` (boxes → rectangle drag + label; arrows from the source box's edge midpoint to the target's, facing each other); `drawDiagram(clip, diagram, origin)` performs them in the whiteboard.

- [ ] **Step 1: Write the failing test** (`draw.test.mjs`): two boxes `A {x:0,y:0,w:100,h:50}` and `B {x:300,y:0,w:100,h:50}` with one arrow A→B labelled `x` → first two actions are rectangles from `[0,0]` to `[100,50]` and `[300,0]` to `[400,50]` with labels `A.label`, `B.label`; the arrow goes from `[100,25]` to `[300,25]` with label `x`. A box below another → the arrow goes bottom-edge → top-edge.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement** `draw.mjs`, `editor.mjs`; `room.mjs`: owner (demo) and candidate contexts on the `text` interview; candidate camera off; marks `call`, `typing` (owner types two lines, candidate sees them), `whiteboard`. `textAi.mjs`: candidate starts the text AI, sends one message, marks `sent`, `reply`.
- [ ] **Step 4: Verify** — `npx vitest run` → PASS (add to `draw.test.mjs`'s sibling `editor.test.mjs`: `sameCode("a(b) {\n  c;\n}", "a(b){c;}")` → true, `sameCode("a(b))", "a(b)")` → false); record `room` and `textAi`; in `room`, after `typeCode`, `sameCode(readEditorValue, typed)` holds (assert in the scenario, throw otherwise).
- [ ] **Step 5: Commit** — `feat(video): room, coding and whiteboard helpers`

### Task 4: Avatar takes (code, design, Hebrew) with audio, and the owner's report

**Files:**
- Create: `video/capture/lib/avatarAudio.mjs`, `video/capture/scenarios/avatarCode.mjs`, `video/capture/scenarios/avatarDesign.mjs`, `video/capture/scenarios/avatarHebrew.mjs`, `video/capture/scenarios/owner.mjs`
- Modify: `video/capture/lib/record.mjs` (optional audio output), `video/capture/scenarios/index.mjs`

**Interfaces:**
- Produces: `startAvatarAudio(clip) → { stop(): Promise<void> }` — init script mixing every remote audio track of the page's `<video>/<audio>` elements into a `MediaRecorder` (`audio/webm;codecs=opus`, 1 s chunks) sent to Node through `page.exposeBinding('__videoAudioChunk')`; writes `<name>.audio.webm`; marks `audioStart` (same wall clock as `mark`).
- Produces: each avatar take's JSON has marks `asked` (the banner shows the question), `answered` (typed line sent), `replied` (the avatar's reply text appeared), plus `avatarLines: string[]` (the avatar's reply texts, for subtitles).

- [ ] **Step 1:** `avatarCode.mjs`: candidate opens the avatar interview, starts audio, starts the avatar (mark `asked` when the banner shows question 0), types `SOLUTION` with `typeCode`, clicks Run (mark `run` when the console shows `true`), types `LINES.code` in "Type instead" (mark `answered`), waits for the reply (mark `replied`), stops audio.
- [ ] **Step 2:** `avatarDesign.mjs`: same interview, Reconnect; avatar asks question 1 (mark `asked`; the room switches to the whiteboard); `drawDiagram(DIAGRAM)` (mark `drawn`); types `LINES.design` (mark `answered`); mark `replied`; assert the reply names ≥ 3 of CloudFront / Redis or ElastiCache / PostgreSQL or RDS / S3 / SQS, else throw.
- [ ] **Step 3:** `avatarHebrew.mjs`: the Hebrew interview, avatar greets and asks question 0 (mark `asked`), 8 s. `owner.mjs`: owner opens the avatar interview room (badge, conversation), clicks End, waits for the report (mark `report`), scrolls it.
- [ ] **Step 4: Verify** — record the four scenarios; each avatar take has `.audio.webm` whose ffmpeg RMS over the reply window is louder than −35 dB; JSON marks present as listed.
- [ ] **Step 5: Commit** — `feat(video): avatar takes with audio and the owner's report`

### Task 5: Remotion project, title cards and architecture scene

**Files:**
- Create: `video/remotion/` (`package.json` pinned like the reference, `remotion.config.ts`, `tsconfig.json`, `src/index.ts`, `src/Root.tsx`, `src/theme.ts`, `src/components/Background.tsx`, `src/scenes/TitleCards.tsx` (`Intro`, `Purpose`, `Outro`), `src/scenes/Architecture.tsx`)

**Interfaces:**
- Produces: compositions `Interview`, `LinkedIn`, `ReadmeGif` registered in `Root.tsx` (durations computed from the scene list in Task 6; title-only for now); `theme.ts` exports `C` (TalentIQ purple `#7c3aed` family, dark background), `FONT`, `MONO`.
- Architecture layers and nodes exactly as the spec's scene 3 list.

- [ ] **Step 1:** Scaffold from the reference project's structure; restyle; write the scenes.
- [ ] **Step 2: Verify** — `npx tsc --noEmit` clean; `npx remotion still Interview --frame=90 out/intro.png` and an Architecture frame render; look at both PNGs.
- [ ] **Step 3: Commit** — `feat(video): Remotion project, title and architecture scenes`

### Task 6: Demo scenes, subtitles, avatar audio, shots and renders

**Files:**
- Create: `video/remotion/src/lib/timing.ts`, `video/remotion/src/lib/timing.test.ts`, `video/remotion/src/components/Footage.tsx` (port), `video/remotion/src/components/DemoScene.tsx`, `video/remotion/src/components/Subtitles.tsx`, `video/remotion/src/shots.ts`, `video/remotion/src/Videos.tsx`, `video/README.md`, `video/capture/cleanup.mjs`

**Interfaces:**
- Consumes: clips + JSON marks + `.audio.webm` from Tasks 2–4.
- Produces: `segmentsSeconds(segments)`, `cueAt(cues: {from, to, text}[], t): string | null`, `audioStartFrame(marks, segments, fps): number` (the output frame where the clip's `audioStart` falls, given the shot's segments and speeds; a mark inside a sped-up segment maps proportionally); `Shot = { src, audio?, segments, cams, camsPortrait?, subtitles: {from,to,text}[], title }`.

- [ ] **Step 1: Write the failing tests** (`timing.test.ts`): `segmentsSeconds([{from:0,to:4,speed:2},{from:4,to:6}])` → `4`; `cueAt` returns the active cue's text, null between cues; `audioStartFrame` with `audioStart` at source 5 s, segments `[{from:2,to:4,speed:2},{from:4,to:10}]`, 30 fps → frame `(1 + 1) * 30 = 60`.
- [ ] **Step 2: Run, expect FAIL** — `npx vitest run`.
- [ ] **Step 3: Implement** the helpers; `Footage` (port); `DemoScene` landscape (footage large, subtitle bar under it) and portrait (footage on top, larger subtitles); `Subtitles` (one line, product subtitle + avatar line styled differently); `<Audio>` for avatar shots starting at `audioStartFrame`; `shots.ts` with timings read off the JSON marks; `Videos.tsx` with the spec's scene order for each cut; `ReadmeGif` (create → avatar asked → drawn diagram → report, silent).
- [ ] **Step 4: Verify** — `npx vitest run` PASS, `npx tsc --noEmit` clean; render `Interview`, `LinkedIn`, `ReadmeGif` to `out/`; `ffprobe` durations within ±15 s of the spec; make `out/readme.gif` with ffmpeg (palettegen, 12 fps, 960 px); watch the Interview render's avatar scenes for lip/voice sync.
- [ ] **Step 5:** `cleanup.mjs`: reads `state.json`, deletes those interview ids via `docker compose exec -T postgres psql …`; run it.
- [ ] **Step 6: Commit** — `feat(video): demo scenes, subtitles, avatar audio and renders`
