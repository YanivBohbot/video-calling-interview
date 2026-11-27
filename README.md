# TalentIQ — Interview Platform

Technical interviews, run by an AI interviewer when you can't be there.

![TalentIQ demo](docs/media/talentiq-demo.gif)

A full-stack platform for technical interviews: a video call with a shared code editor and a
whiteboard, plus GenAI agents that write the questions, interview the candidate (in a text chat
or as a talking avatar, in English or Hebrew), read their code and their system-design diagram,
and write the interviewer's report.

The presentation videos (3:50 16:9 and 3:00 LinkedIn cut) are built with Remotion from real
recordings of the app: see [`video/`](video/README.md).

---

## Features

- **Dashboard and scheduling**: interviews, stats, recent activity; company, role and interview language (English / Hebrew)
- **AI question generator**: a LangGraph workflow (planner → researcher → drafter → validator → human approval) drafts coding and system-design questions grounded on real LeetCode problems
- **Live interview room**: video call (Stream.io), collaborative Monaco editor synced over Socket.io, tldraw whiteboard, code runs on a self-hosted Piston
- **Private invite links**: the candidate joins with a link, no account needed
- **AI interviewer (text chat)**: a LangChain agent asks the interview's question, chats with the candidate next to the editor, reads and runs their code
- **AI avatar interviewer**: the same agent speaks through a LiveAvatar avatar when the interviewer is away; it reads the whiteboard with a vision model to discuss the candidate's architecture
- **Coach report**: a second agent writes the interviewer's report (strengths, weaknesses, complexity) and keeps only tests that really ran
- **Guest mode**: try everything without an account

---

## Try It Without an Account

On the sign-in page, click **Continue as Guest** to enter the app with the shared demo account
(it cannot delete interviews; AI generation is limited to 5 per hour across all guests).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router 7 |
| Auth | Clerk (interviewers), signed demo tokens (guests), invite secrets (candidates) |
| Video | Stream.io Video React SDK |
| Code editor / whiteboard | Monaco Editor / tldraw 4 |
| Real-time | Socket.io |
| Code execution | Piston (self-hosted, Docker) |
| Backend | Express 5 (ESM), layered: routes → controllers → services → repositories |
| Database | PostgreSQL 16 (Docker), Prisma 6 |
| GenAI | LangChain `createAgent` (interviewer, coach), LangGraph (question generator), PostgresSaver checkpointer, OpenAI models (`gpt-4o-mini`, fallback `gpt-4o`) |
| Avatar | LiveAvatar (HeyGen) |
| Video edit | Remotion, Playwright (capture) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Postgres + Piston; on Windows Piston needs cgroup v2, see `CLAUDE.md`)
- A [Clerk](https://clerk.com/) account, a [Stream.io](https://getstream.io/) account, an OpenAI API key
- Optional: a LiveAvatar API key for the avatar interviewer

---

## Getting Started

### 1. Clone and start the services

```bash
git clone https://github.com/YanivBohbot/video-calling-interview.git
cd video-calling-interview
docker compose up -d                  # Postgres on host port 6300, Piston on 127.0.0.1:2000
cd backend && npm install && npm run piston:install   # once: languages for the Run button
```

### 2. Environment variables (names only; see `backend/.env.example`)

**`backend/.env`**: `PORT`, `DATABASE_URL` (`postgresql://talentiq:talentiq_secret@127.0.0.1:6300/talentiq`),
`CLIENT_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `DEMO_TOKEN_SECRET` (≥ 32 chars),
`STREAM_API_KEY`, `STREAM_API_SECRET`, `PISTON_URL`, `OPENAI_API_KEY`, `AI_MODEL`, `AI_MODEL_FALLBACK`,
`AI_QUESTION_COUNT`, `LIVEAVATAR_API_KEY` (empty = no avatar), `LIVEAVATAR_AVATAR_ID`, `LIVEAVATAR_SANDBOX`.

**`frontend/.env`**: `VITE_API_URL`, `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_STREAM_API_KEY`.

### 3. Database

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
npm run seed        # optional, wipes and reseeds: demo users, coding sessions, interviews
```

### 4. Run

```bash
cd backend && npm run dev      # http://localhost:3000
cd frontend && npm run dev     # http://localhost:5173
```

### 5. Tests

```bash
cd backend && npm test         # unit + HTTP contract + AI agent tests (fake models, no key, no DB)
cd frontend && npm test
```

---

## Project Structure

```
backend/src/
  server.js, app.js, container.js   boot, Express app, composition root
  auth/                              principals: Clerk interviewer, demo guest, invited candidate
  routes/ controllers/ services/ repositories/ validators/
  realtime/                          Socket.io: shared editor, questions, presence
  ai/
    agents/interviewer/              LangChain agent: asks, reads/runs code, reads the whiteboard
    agents/coach/                    LangChain agent: the interviewer's report (structured output)
    workflows/questionGenerator/     LangGraph StateGraph with human approval
    tools/ prompts/ middleware/      shared tools, prompts, turn limits / fallback
  integrations/                      Piston, LeetCode, LiveAvatar HTTP clients
frontend/src/
  pages/                             Dashboard, NewInterview, InterviewRoom, CandidateRoom, …
  components/                        CollaborativeEditor, Whiteboard, ai/AiInterviewerPanel, ai/AvatarInterviewer
  lib/                               API client, credentials, AI interviewer hooks (SSE)
video/                               Remotion presentation video + Playwright capture
```

---

## API Reference

Base URL: `http://localhost:3000/api`. Every route except `GET /health` and `POST /api/auth/demo`
needs a credential; an interviewer only ever sees their own interviews (others answer 404).

| Method | Path | Who | Description |
|---|---|---|---|
| `POST` | `/auth/demo` | anyone | Demo (guest) token |
| `GET` / `PUT` | `/users/me` | interviewer | Profile |
| `GET` | `/users/me/stats` | interviewer | Interview stats |
| `GET` / `POST` | `/interviews` | interviewer | List / create |
| `GET` / `PATCH` / `DELETE` | `/interviews/:id` | interviewer | Read / edit / delete |
| `PATCH` | `/interviews/:id/status` | interviewer | `scheduled`, `live`, `completed`, `cancelled` |
| `GET` | `/interviews/stats`, `/interviews/activity` | interviewer | Dashboard data |
| `POST` | `/interviews/:id/invite` | interviewer | (Re)generate the candidate's invite link |
| `GET` | `/interviews/:id/room` | both | Reduced room view |
| `POST` | `/interviews/:id/questions/generate`, `/approve` | interviewer | AI question generator |
| `POST` | `/interviews/:id/ai/sessions` | candidate | Start the AI interviewer (`text` or `avatar`) |
| `GET` | `/interviews/:id/ai/sessions/current`, `/sessions/:sid` | both | Session, conversation, report (owner) |
| `POST` | `/interviews/:id/ai/sessions/:sid/messages` | candidate | Message (SSE stream; may carry the whiteboard image) |
| `POST` | `/interviews/:id/ai/sessions/:sid/finish`, `/report` | both / owner | End the session, write the report again |
| `POST` | `/interviews/:id/ai/sessions/:sid/avatar-token` | candidate | LiveAvatar session token |
| `GET` | `/sessions`, `/sessions/:id` | any | Coding problem library |
| `GET` | `/stream/token` | any | Stream.io video token |
| `POST` | `/code/run` | any | Run code on Piston |

---

## Authentication

| Principal | Credential | Access |
|---|---|---|
| Interviewer | `Authorization: Bearer <Clerk session token>` | their own interviews, profile, AI generation (10/h) |
| Guest (demo) | `Authorization: Bearer <demo token>` from `POST /api/auth/demo` | the shared demo account, cannot delete, AI 5/h |
| Candidate | `x-invite-token` from the invite link `/room/<id>#invite=<secret>` | that interview's room and AI interviewer only |

---

## Docker

`docker-compose.yml` runs PostgreSQL 16 (host port **6300**, `talentiq` / `talentiq_secret`,
volume `postgres_data`) and Piston (127.0.0.1:2000).

```bash
docker compose up -d      # start
docker compose down       # stop (data is kept)
```
