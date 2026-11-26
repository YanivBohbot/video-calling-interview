# Demo video — design

Date: 2026-11-26 · Status: draft, awaiting approval

## Intent

A presentation video of TalentIQ, made with Remotion from real recordings of the running app,
like the one already made for the market-intelligence project
(`F:\langchain-langgraph-mcp\Finance-Market-Intelligence-Multi-Agents-System\dev-market\video`).
It first explains what the project is for, the infrastructure, the languages and the GenAI tools,
then shows a clear, large demo of the whole product with explanatory subtitles. The AI avatar is
the highlight: viewers who turn the sound on **hear the avatar** asking the questions.

Audience: recruiters and interviewers (job interviews), LinkedIn, and the GitHub README.

## Goals

- Show the whole product: dashboard, interview creation, AI question generation, the room
  (video call, shared editor with Run, whiteboard), the text AI interviewer, the avatar interviewer,
  and the interviewer's side with the coach's report.
- Explain the purpose and the architecture before the demo (title cards + architecture scene).
- Understandable muted: every demo shot carries an English subtitle explaining what is happening,
  and the avatar's words are subtitled too.
- The avatar's real voice in the avatar scene.

## Non-goals

- No voice-over narration, no music (decided: option B).
- The candidate's voice is not needed (user, 2026-11-26): the candidate's answers are typed in
  "Type instead" and shown on screen / in subtitles.
- No change to the product's code for the video (capture-only helpers live under `video/`).

## Anti-goals

- Fake or mocked screens: everything shown comes from the real app, real models, real LiveAvatar.
- Unreadable footage: no full-screen 1080p UI at 100% on a phone. Shots zoom on the part that matters.
- A video that only makes sense with sound.

## Constraints

- LiveAvatar sandbox: a session lasts about 60 s, then the avatar disconnects; at most 10 avatar
  tokens per AI session (`MAX_AVATAR_TOKENS`). One question + a typed answer + the avatar's reply
  fit in one session; the next question is a Reconnect, cut in the edit.
- Playwright records video, not sound. The avatar's audio is recorded in the page (see Approach).
- Login: Playwright cannot sign in with Clerk (no passwords typed by automation). The interviewer
  side is recorded in demo mode ("Continue as Guest"), which behaves like an interviewer on the
  shared demo account (cannot delete; AI generation 5/h shared).
- The avatar needs a microphone: the capture browser runs with Chrome's fake media devices
  (`--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`); answers are typed.
- Machine memory is short: backend, frontend, Docker and a headful Chromium at once already got
  processes reaped today. Capture one scenario at a time.
- Dev database has drift: no `prisma migrate reset`. Capture data is created through the app and
  deleted afterwards.

## Approaches (sound)

- **A. Muted + subtitles everywhere.** Simplest, perfect muted, but the avatar loses its effect.
- **B. Subtitles everywhere + the avatar's real voice in the avatar scene.** ← chosen by the user.
- **C. B + a TTS voice-over for the whole video.** More "finished", but an artificial voice over
  everything, plus mixing work.

Spike (2026-11-26): recording the avatar's audio in the page works. An `AudioContext` takes every
remote audio track found on the page's `<video>/<audio>` elements (`srcObject`), a `MediaRecorder`
records the mix (`audio/webm;codecs=opus`). Measured: avatar speech clean at about -20 dB RMS,
synchronous with the session. The candidate's spoken answer did not reach the avatar because the
60 s sandbox session ended first, hence typed answers.

## The video

Three compositions of one edit (as in the market-intelligence video):

| Composition | Format | Length | Sound |
|---|---|---|---|
| `Interview` | 1920×1080 | ~3:15 | avatar voice in scenes 8–10 |
| `LinkedIn` | 1080×1350 (4:5) | ~2:20 | avatar voice in scenes 8–10; subtitles larger |
| `ReadmeGif` | 960×540 | ~16 s | none (GIF) |

Storyboard (Interview cut; LinkedIn keeps the same order, shorter shots):

1. **Title** (~5 s): "TalentIQ — technical interviews, run by an AI interviewer when you can't be there".
2. **Purpose** (~8 s): the problem (interviewer not available) → the AI runs the interview →
   the interviewer gets a report.
3. **Architecture** (~12 s), layered like `Architecture.tsx` in the market-intelligence video:
   - Interface: React 19 + Vite + TypeScript, Monaco editor, tldraw whiteboard, Stream video, LiveAvatar SDK
   - Realtime / API: Express 5, Socket.io, Clerk auth (interviewer · demo · candidate invite)
   - AI: LangChain `createAgent` agents (interviewer, coach), LangGraph question-generator workflow
     (planner → researcher → drafter → validator → human approval), shared middleware
     (turn limits, fallback model, logging, `forceToolFirst`), OpenAI models
   - Data: PostgreSQL + Prisma, LangGraph PostgresSaver checkpointer
   - Integrations: LiveAvatar (avatar), Piston (code runner, Docker), LeetCode GraphQL (sources)
4. **Dashboard → new interview** (~15 s): company, language (EN / עברית), "AI interviewer may run it".
5. **AI question generation** (~15 s): the workflow drafts questions grounded on real LeetCode
   problems; the interviewer keeps them.
6. **The room** (~12 s): video call, shared Monaco editor synced live, whiteboard.
7. **Text AI interviewer** (~12 s, short): the other mode, a chat panel next to the editor.
8. **Avatar interview 🔊 — coding question** (~35 s): the interviewer is absent → the candidate
   starts the avatar; it greets and asks question 0 (a coding problem, shown in the banner). The
   candidate **writes a real solution in the code editor** and runs it (Run → Piston output), then
   says they are done; the avatar calls `read_candidate_code` / `run_code` and follows up
   (complexity, an edge case).
9. **Avatar interview 🔊 — system-design question** (~40 s): the avatar asks question 1, a real,
   complex design question set by the interviewer, e.g. "Design a photo-sharing service on AWS for
   10M users: uploads, feed, low latency". The room switches to the whiteboard; the candidate
   **draws the architecture**: CloudFront (CDN) → Application Load Balancer → API service on ECS,
   ElastiCache (Redis) cache, RDS PostgreSQL, S3 for photos, SQS + a worker for thumbnails, with
   labelled arrows. The candidate says the design is on the board; the avatar calls
   `read_whiteboard` and asks about the cache strategy / database scaling, naming the drawn parts.
10. **Hebrew excerpt 🔊** (~6 s): the same avatar in Hebrew.
11. **Interviewer side + report** (~15 s): "Avatar interview" badge, the conversation, End,
   the coach's report.
12. **Outro** (~6 s): stack chips, GitHub link.

The two questions of the avatar interview are set by the interviewer at creation (scene 5 shows
the generated LeetCode-grounded questions; the capture then edits question 0 to a short coding
problem and question 1 to the AWS system-design question, category `system-design`). The
candidate's code is typed into Monaco and the diagram drawn with the mouse by the capture script
(tldraw rectangle / arrow / text tools), so the viewer sees them being written and drawn. Each
avatar question is its own sandbox take (≤ 60 s), cut together in the edit.

Subtitles: one short English line per shot explaining what is happening (product subtitles), plus
the avatar's words while it speaks (taken from the agent's reply text, recorded with the clip).

## How it is built

```
video/
  capture/     Node + Playwright scripts, one scenario per file; records <name>.mp4 + <name>.json
               (timestamps of key moments) and, for the avatar, <name>.audio.webm
  remotion/    Remotion project: Root, compositions, scenes (TitleCards, Architecture, DemoScene),
               shots.ts (per-shot clip, trim, zoom/camera, subtitle), theme.ts
  README.md    how to record and render
```

- Capture: Playwright for Node (the repo is JS), recording through the Chrome DevTools screencast
  with real frame timestamps, as in the market-intelligence `record.py` (Playwright's own recorder
  drifts into slow motion on a busy machine). Clips and audio are gitignored.
- Avatar audio: the in-page recorder from the spike, started when the avatar connects; its start
  time is written to the clip's JSON so Remotion places the `<Audio>` at the right frame.
- One AI session per interview, so the capture creates three interviews on the demo account:
  one for the text AI interviewer (scene 7), one English avatar interview (scenes 8, 9, 11), one
  Hebrew avatar interview (the Hebrew excerpt). Demo visitors cannot delete: the capture data is
  removed afterwards with the same SQL delete as the app (AI sessions cascade).
- Two browser contexts when both sides must be live (owner + candidate in the room, scenes 6–7).
  The avatar scene (8) only needs the candidate context (the owner must be absent).
- Remotion reuses the market-intelligence structure (`TransitionSeries` with fades, `shots.ts`,
  `DemoScene` with camera moves, `TitleCards`, `Architecture`), restyled to TalentIQ's purple.
- Render: `npx remotion render Interview|LinkedIn|ReadmeGif`; the GIF made from the ReadmeGif mp4.

## Left to the builder

- Exact shot timings and zoom boxes, read off the recordings.
- The camera tile in the room: Chrome's fake camera shows a test pattern; turn the candidate's
  camera off (initials tile) unless it looks fine.
- Remotion version (latest stable, pinned) and font choice.
- Cleaning up the capture data (interviews created on the demo account) after recording.
