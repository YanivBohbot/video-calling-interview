import type { Shot } from "./components/DemoScene";
import type { Cam } from "./components/Footage";
import { at, spreadCues, type Cue, type Segment } from "./lib/timing";
import create from "../public/clips/create.json";
import room from "../public/clips/room.json";
import textAi from "../public/clips/textAi.json";
import avatar from "../public/clips/avatarInterview.json";
import hebrew from "../public/clips/avatarHebrew.json";
import owner from "../public/clips/owner.json";

// Every time comes from the recordings' own marks and detected speech (video/capture), so a
// re-recorded take re-times its shots. Nothing here is invented: the avatar's words are the
// agent's real replies, spread over its real speech.

type Clip = {
  marks: { name: string; t: number; text?: string }[];
  audio?: string;
  avatarLines?: { at: string; text: string }[];
  speech?: { from: number; to: number }[];
};

const mark = (clip: Clip, name: string, nth = 0) => {
  const found = clip.marks.filter((m) => m.name === name)[nth];
  if (!found) throw new Error(`mark ${name}#${nth} missing`);
  return found.t;
};
const line = (clip: Clip, atMark: string) => clip.avatarLines?.find((l) => l.at === atMark)?.text ?? "";
const speech = (clip: Clip, i: number) => clip.speech![i];

const cam = (at: number, c: Omit<Cam, "at">): Cam => ({ at, ...c });
const FULL = { x: 0, y: 0, w: 1920 };
const FORM = { x: 580, y: 60, w: 1000 };
const WORK = { x: 0, y: 60, w: 1290 }; // editor + AI panel, no video tiles
const BOARD = { x: 0, y: 110, w: 1280 };
const OWNER_PANEL = { x: 510, y: 120, w: 780 };

const URL = "localhost:5174";

/** Product cue between two source seconds. */
const say = (segments: Segment[], from: number, to: number, text: string): Cue => ({ from: at(segments, from), to: at(segments, to), text });

/** The avatar's words, spread over its speech in source time, then mapped onto the shot. */
const avatarSays = (segments: Segment[], text: string, from: number, to: number): Cue[] =>
  spreadCues(text, from, to, "avatar")
    .map((c) => ({ ...c, from: at(segments, c.from), to: at(segments, c.to) }))
    .filter((c) => c.to - c.from >= 0.4);

// ---- Scene 4–5: creating the interview -----------------------------------------------------
const c = { d: mark(create, "dashboard"), cr: mark(create, "created"), g: mark(create, "generated"), s: mark(create, "saved"), i: mark(create, "invite") };
const createSegs: Segment[] = [
  { from: c.d - 0.5, to: c.d + 2 },
  { from: c.d + 2, to: c.cr, speed: 2.5 },
  { from: c.cr, to: c.g - 1.5, speed: (c.g - 1.5 - c.cr) / 3 },
  { from: c.g - 1.5, to: c.g + 4 },
  { from: c.g + 4, to: c.s, speed: 6 },
  { from: c.s, to: c.i + 2.5 },
];
export const CREATE: Shot = {
  name: "create",
  src: "clips/create.mp4",
  url: `${URL}/new`,
  chapter: "01",
  title: "The interviewer schedules",
  segments: createSegs,
  cams: [cam(0, FULL), cam(at(createSegs, c.d + 1.6), FULL), cam(at(createSegs, c.d + 2.6), FORM)],
  cues: [
    say(createSegs, c.d - 0.5, c.d + 2, "The interviewer's dashboard (demo mode)."),
    say(createSegs, c.d + 2, c.cr, "A new interview: company, language (English or Hebrew), and the AI interviewer may run it."),
    say(createSegs, c.cr, c.g + 4, "A LangGraph workflow drafts questions, grounded on real LeetCode problems."),
    say(createSegs, c.g + 4, c.s, "The interviewer keeps two: a coding problem and an AWS system-design question."),
    say(createSegs, c.s, c.i + 2.5, "The candidate gets a private invite link."),
  ],
};

// ---- Scene 6: the room ---------------------------------------------------------------------
const r = { call: mark(room, "call"), typed: mark(room, "typed"), wb: mark(room, "whiteboard"), end: mark(room, "end") };
const roomSegs: Segment[] = [
  { from: r.call - 1.5, to: r.typed + 1, speed: 2.5 },
  { from: r.typed + 1, to: r.end },
];
export const ROOM: Shot = {
  name: "room",
  src: "clips/room.mp4",
  url: `${URL}/interview`,
  chapter: "02",
  title: "The interview room",
  segments: roomSegs,
  cams: [cam(0, FULL)],
  cues: [
    say(roomSegs, r.call - 1.5, r.wb - 0.3, "Video call + a code editor shared live: the candidate types, the interviewer sees it (Socket.io)."),
    say(roomSegs, r.wb - 0.3, r.end, "And a whiteboard for system design (tldraw)."),
  ],
};

// ---- Scene 7: the text AI interviewer ----------------------------------------------------------
const x = { started: mark(textAi, "started"), sent: mark(textAi, "sent"), reply: mark(textAi, "reply"), end: mark(textAi, "end") };
const textSegs: Segment[] = [
  { from: x.started - 1, to: x.sent - 3, speed: (x.sent - 3 - x.started + 1) / 4 },
  { from: x.sent - 3, to: x.sent + 0.5 },
  { from: x.sent + 0.5, to: x.reply - 1, speed: 3 },
  { from: x.reply - 1, to: x.end - 0.3 },
  // Hold the reply on screen (~3 s) so it can be read.
  { from: x.end - 0.3, to: x.end, speed: 0.1 },
];
const CHAT = { x: 480, y: 160, w: 1000 }; // end of the editor + the AI chat
export const TEXT_AI: Shot = {
  name: "textAi",
  src: "clips/textAi.mp4",
  url: `${URL}/room`,
  chapter: "03",
  title: "AI interviewer — text chat",
  segments: textSegs,
  cams: [cam(0, WORK), cam(at(textSegs, x.sent - 3) - 0.6, WORK), cam(at(textSegs, x.sent - 3) + 0.4, CHAT)],
  cues: [
    say(textSegs, x.started - 1, x.sent - 3, "A LangChain agent asks the interview's question and chats with the candidate next to the editor."),
    { ...say(textSegs, x.sent - 3, x.reply - 1, "Should I aim for O(n) time here?"), speaker: "candidate" },
    say(textSegs, x.reply - 1, x.end, "The agent answers in real time (streamed), without giving the solution away."),
  ],
};

// ---- Scene 8: the avatar, coding question --------------------------------------------------------
const a = {
  sp0: speech(avatar, 0),
  sp1: speech(avatar, 1),
  sp2: speech(avatar, 2),
  coding: mark(avatar, "coding"),
  run: mark(avatar, "run"),
  answered0: mark(avatar, "answered", 0),
  answered1: mark(avatar, "answered", 1),
  drawing: mark(avatar, "drawing"),
  drawn: mark(avatar, "drawn"),
  audioStart: mark(avatar, "audioStart"),
};
const CODE = { x: 0, y: 100, w: 1290 };
const codeSegs: Segment[] = [
  { from: a.sp0.from - 2.5, to: a.sp0.to + 0.5 },
  { from: a.coding - 0.5, to: a.run + 1.5, speed: 1.3 },
  { from: a.answered0 - 1.5, to: a.sp1.to + 0.5 },
];
export const AVATAR_CODE: Shot = {
  name: "avatarCode",
  src: "clips/avatarInterview.mp4",
  url: `${URL}/room`,
  chapter: "04",
  title: "AI avatar — coding question",
  segments: codeSegs,
  cams: [cam(0, FULL), cam(at(codeSegs, a.coding - 0.5) - 0.4, FULL), cam(at(codeSegs, a.coding), CODE), cam(at(codeSegs, a.answered0 - 1.5) - 0.4, CODE), cam(at(codeSegs, a.answered0 - 1.5) + 0.4, FULL)],
  cues: [
    say(codeSegs, a.sp0.from - 2.5, a.sp0.from, "The interviewer is away: the candidate starts the interview with the AI avatar (LiveAvatar)."),
    ...avatarSays(codeSegs, line(avatar, "asked"), a.sp0.from, a.sp0.to),
    say(codeSegs, a.coding - 0.5, a.run + 1.5, "The candidate writes a real solution and runs it (Piston, in Docker)."),
    { ...say(codeSegs, a.answered0 - 1.5, a.sp1.from, "I'm done. I used a stack and checked that nothing is left open at the end."), speaker: "candidate" },
    ...avatarSays(codeSegs, line(avatar, "replied"), a.sp1.from, a.sp1.to),
  ],
  audio: { src: `clips/${avatar.audio}`, start: a.audioStart },
};

// ---- Scene 9: the avatar, AWS system design ------------------------------------------------------
const designSegs: Segment[] = [
  { from: a.drawing, to: a.drawn, speed: 3 },
  { from: a.drawn, to: a.drawn + 1.5 },
  { from: a.answered1 - 1.5, to: a.sp2.to + 0.5 },
];
const designLine = avatar.marks.filter((m) => m.name === "answered")[1]?.text ?? "";
export const AVATAR_DESIGN: Shot = {
  name: "avatarDesign",
  src: "clips/avatarInterview.mp4",
  url: `${URL}/room`,
  chapter: "05",
  title: "AI avatar — AWS system design",
  segments: designSegs,
  cams: [cam(0, BOARD), cam(at(designSegs, a.drawn + 1.5) - 0.3, BOARD), cam(at(designSegs, a.drawn + 1.5) + 0.5, FULL)],
  cues: [
    say(designSegs, a.drawing, a.drawn + 1.5, "The candidate draws the architecture: CloudFront, ALB, ECS, ElastiCache, RDS, S3, SQS."),
    { ...say(designSegs, a.answered1 - 1.5, a.answered1 + 3, designLine), speaker: "candidate" },
    say(designSegs, a.answered1 + 3, a.sp2.from, "The agent calls read_whiteboard: a vision model describes the diagram."),
    ...avatarSays(designSegs, line(avatar, "replied2"), a.sp2.from, a.sp2.to),
  ],
  audio: { src: `clips/${avatar.audio}`, start: a.audioStart },
};

// ---- Scene 10: Hebrew ----------------------------------------------------------------------------
const h = { sp: speech(hebrew, 0), audioStart: mark(hebrew, "audioStart") };
const hebrewSegs: Segment[] = [{ from: h.sp.from - 0.5, to: Math.min(h.sp.to, h.sp.from + 12) }];
export const HEBREW: Shot = {
  name: "hebrew",
  src: "clips/avatarHebrew.mp4",
  url: `${URL}/room`,
  chapter: "06",
  title: "The same avatar, in Hebrew",
  segments: hebrewSegs,
  cams: [cam(0, FULL)],
  cues: avatarSays(hebrewSegs, line(hebrew, "asked"), h.sp.from, h.sp.to),
  audio: { src: `clips/${hebrew.audio}`, start: h.audioStart },
};

// ---- Scene 11: the interviewer's side and the report ----------------------------------------------
const o = { conv: mark(owner, "conversation"), ended: mark(owner, "ended"), report: mark(owner, "report"), end: mark(owner, "reportEnd") };
const ownerSegs: Segment[] = [
  { from: o.conv - 1, to: o.ended + 1 },
  // The coach writing the report: fast-forwarded to ~2 s.
  { from: o.ended + 1, to: Math.max(o.ended + 1.1, o.report - 0.5), speed: Math.max(1, (o.report - 1.5 - o.ended) / 2) },
  { from: Math.max(o.ended + 1.1, o.report - 0.5), to: o.end + 0.5 },
];
export const OWNER: Shot = {
  name: "owner",
  src: "clips/owner.mp4",
  url: `${URL}/interview`,
  chapter: "07",
  title: "The interviewer gets the report",
  segments: ownerSegs,
  cams: [cam(0, OWNER_PANEL)],
  cues: [
    say(ownerSegs, o.conv - 1, o.ended, "The interviewer sees the whole avatar conversation."),
    say(ownerSegs, o.ended, o.end + 0.5, "A coach agent writes the report: strengths, weaknesses, complexity, and only tests that really ran."),
  ],
};

// README GIF: a silent mini-version of the 16:9 cut (same chapters and subtitles, shorter slices).
const gCreate: Segment[] = [
  { from: c.d + 2, to: c.cr, speed: Math.max(1, (c.cr - c.d - 2) / 2.5) },
  { from: c.cr, to: c.g + 3, speed: Math.max(1, (c.g + 3 - c.cr) / 3) },
  { from: c.s, to: c.i + 2 },
];
const gChat: Segment[] = [
  { from: x.sent - 3, to: x.sent + 0.5, speed: 1.5 },
  { from: x.reply - 0.5, to: x.end - 0.3 },
  { from: x.end - 0.3, to: x.end, speed: 0.12 },
];
const gAvatar: Segment[] = [{ from: a.sp0.from - 0.5, to: a.sp0.from + 7 }];
const gCode: Segment[] = [
  { from: a.coding, to: a.run + 1.5, speed: 2 },
  { from: a.sp1.from, to: a.sp1.from + 5 },
];
const gDesign: Segment[] = [
  { from: a.drawing, to: a.drawn, speed: 8 },
  { from: a.drawn, to: a.drawn + 1 },
  { from: a.sp2.from, to: a.sp2.from + 7 },
];
const gReport: Segment[] = [{ from: o.report - 0.5, to: o.report + 5 }];

export const GIF_SHOTS: Shot[] = [
  {
    ...CREATE,
    segments: gCreate,
    cams: [cam(0, FORM)],
    cues: [
      say(gCreate, c.d + 2, c.cr, "A new interview: company, role, English or Hebrew."),
      say(gCreate, c.cr, c.s, "A LangGraph workflow drafts the questions from real LeetCode problems."),
      say(gCreate, c.s, c.i + 2, "The candidate gets a private invite link."),
    ],
  },
  {
    ...TEXT_AI,
    segments: gChat,
    cams: [cam(0, CHAT)],
    cues: [
      { ...say(gChat, x.sent - 3, x.reply - 0.5, "Should I aim for O(n) time here?"), speaker: "candidate" },
      say(gChat, x.reply - 0.5, x.end, "A LangChain agent answers live, next to the shared editor."),
    ],
  },
  { ...AVATAR_CODE, segments: gAvatar, cams: [cam(0, FULL)], cues: avatarSays(gAvatar, line(avatar, "asked"), a.sp0.from, a.sp0.to), audio: undefined },
  {
    ...AVATAR_CODE,
    name: "gifCode",
    segments: gCode,
    cams: [cam(0, CODE), cam(at(gCode, a.sp1.from) - 0.4, CODE), cam(at(gCode, a.sp1.from) + 0.3, FULL)],
    cues: [
      say(gCode, a.coding, a.run + 1.5, "The candidate writes a real solution and runs it (Piston)."),
      ...avatarSays(gCode, line(avatar, "replied"), a.sp1.from, a.sp1.to),
    ],
    audio: undefined,
  },
  {
    ...AVATAR_DESIGN,
    segments: gDesign,
    cams: [cam(0, BOARD), cam(at(gDesign, a.drawn + 1) - 0.3, BOARD), cam(at(gDesign, a.drawn + 1) + 0.4, FULL)],
    cues: [
      say(gDesign, a.drawing, a.drawn + 1, "AWS system design on the whiteboard: CloudFront, ALB, ECS, ElastiCache, RDS, S3, SQS."),
      ...avatarSays(gDesign, line(avatar, "replied2"), a.sp2.from, a.sp2.to),
    ],
    audio: undefined,
  },
  { ...OWNER, segments: gReport, cues: [say(gReport, o.report - 0.5, o.report + 5, "A coach agent writes the interviewer's report.")] },
];
