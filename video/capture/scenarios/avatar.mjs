import { loginDemo } from "../lib/app.mjs";
import { openCandidateRoom, openOwnerRoom, whiteboardOrigin, cameraOff } from "../lib/room.mjs";
import { typeCode } from "../lib/editor.mjs";
import { drawDiagram } from "../lib/draw.mjs";
import { startAvatarAudio } from "../lib/avatarAudio.mjs";
import { startAvatar, waitSpeechDone, freshAvatar, sayTyped, avatarLine } from "../lib/avatar.mjs";
import { SOLUTION, DIAGRAM, LINES } from "../lib/content.mjs";

const banner = (page, text) => page.getByText(text, { exact: false }).first();

// The avatar's line once it is shown (it can appear a little after the banner).
const nextLine = async (clip, previous = "") => {
  for (let i = 0; i < 60; i++) {
    const line = await avatarLine(clip.page);
    if (line && line !== previous) return line;
    await clip.pause(0.5);
  }
  return "";
};

// Scenes 8–9, one continuous take (a reload would lose the question banner):
// coding — the avatar asks the coding question, the candidate writes and runs a real
// solution and says they are done, the avatar reads/runs the code and moves on;
// design — the AWS question switches the room to the whiteboard, the candidate draws the
// architecture and explains it, the avatar reads the board and follows up.
// Marks: asked, coding, run, reconnected, answered, replied, design, drawing, drawn,
// reconnected2, answered, replied2. `avatarLines`: [{ at: mark, text }].
export const avatarInterview = async ({ clip, state, outDir, extras, name }) => {
  const { page } = clip;
  const lines = (extras.avatarLines = []);
  await openCandidateRoom(page, state.avatar.inviteUrl);
  await page.getByRole("button", { name: "Start the interview with the AI interviewer" }).waitFor({ timeout: 60_000 });
  const audio = await startAvatarAudio(clip, outDir, name, extras);
  await startAvatar(clip);
  await banner(page, "Valid Parentheses").waitFor({ timeout: 90_000 });
  clip.mark("asked");
  lines.push({ at: "asked", text: await nextLine(clip) });
  await waitSpeechDone(clip);

  clip.mark("coding");
  await typeCode(clip, SOLUTION);
  await clip.click(page.getByRole("button", { name: "Run" }));
  await page.locator("pre").filter({ hasText: "false" }).waitFor({ timeout: 60_000 });
  clip.mark("run");
  await clip.pause(2);

  await freshAvatar(clip, "reconnected");
  lines.push({ at: "replied", text: await sayTyped(clip, LINES.code) });
  clip.mark("replied");
  await waitSpeechDone(clip);

  // The avatar usually moves on by itself; otherwise the candidate asks for the next question.
  const design = banner(page, "photo-sharing service on AWS");
  if (!(await design.isVisible().catch(() => false))) {
    await freshAvatar(clip, "reconnectedNext");
    lines.push({ at: "design", text: await sayTyped(clip, "Thanks! Can we move on to the next question?") });
    await design.waitFor({ timeout: 90_000 });
    await waitSpeechDone(clip);
  }
  clip.mark("design");

  await page.locator(".tl-container").first().waitFor({ state: "visible", timeout: 30_000 });
  const origin = await whiteboardOrigin(page);
  clip.mark("drawing");
  await drawDiagram(clip, DIAGRAM, { x: origin.x + 10, y: origin.y + 40 });
  clip.mark("drawn");
  await clip.pause(2);

  await freshAvatar(clip, "reconnected2");
  const reply = await sayTyped(clip, LINES.design);
  lines.push({ at: "replied2", text: reply });
  clip.mark("replied2");
  const named = [/CloudFront/i, /Redis|ElastiCache/i, /Postgres|RDS/i, /\bS3\b/i, /SQS/i].filter((re) => re.test(reply));
  if (named.length < 3) throw new Error(`the avatar's reply names only ${named.length} of the drawn services: ${reply}`);
  await waitSpeechDone(clip);
  await clip.pause(1);
  await audio.stop();
};

// Scene 10: the same avatar in Hebrew, greeting and asking the first question.
export const avatarHebrew = async ({ clip, state, outDir, extras, name }) => {
  const { page } = clip;
  extras.avatarLines = [];
  await openCandidateRoom(page, state.hebrew.inviteUrl);
  await page.getByRole("button", { name: "Start the interview with the AI interviewer" }).waitFor({ timeout: 60_000 });
  const audio = await startAvatarAudio(clip, outDir, name, extras);
  await startAvatar(clip);
  await banner(page, "Valid Parentheses").waitFor({ timeout: 90_000 });
  clip.mark("asked");
  await waitSpeechDone(clip);
  extras.avatarLines.push({ at: "asked", text: await nextLine(clip) });
  await clip.pause(1);
  await audio.stop();
};

// Scene 11: the interviewer's side: "Avatar interview" badge, the conversation, End, report.
export const owner = async ({ clip, state }) => {
  const { page } = clip;
  await loginDemo(clip);
  await openOwnerRoom(page, state.avatar.id);
  await cameraOff(page);
  const badge = page.getByText("Avatar interview", { exact: false }).first();
  if (!(await badge.isVisible().catch(() => false))) await clip.click(page.getByRole("button", { name: "AI interviewer", exact: true }));
  await badge.waitFor({ timeout: 30_000 });
  clip.mark("conversation");
  await clip.pause(4);
  const end = page.getByRole("button", { name: "End", exact: true });
  if (await end.isVisible().catch(() => false)) await clip.click(end);
  clip.mark("ended");
  // The coach writes the report in the background: wait for its content, not its heading.
  const strengths = page.getByText(/^Strengths$/i).first();
  await strengths.waitFor({ timeout: 240_000 });
  clip.mark("report");
  await clip.pause(2);
  await page.getByRole("heading", { name: "Report" }).scrollIntoViewIfNeeded();
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 250);
    await clip.pause(0.8);
  }
  clip.mark("reportEnd");
};
