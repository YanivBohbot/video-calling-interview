import { Clip } from "../lib/clip.mjs";
import { newContext } from "../lib/record.mjs";
import { loginDemo } from "../lib/app.mjs";
import { openOwnerRoom, openCandidateRoom, cameraOff, leaveCall } from "../lib/room.mjs";
import { typeCode } from "../lib/editor.mjs";

const SNIPPET = `// Live: whatever the candidate types shows up here
function greet(name) {
  return "Hello, " + name;
}`;

// Scene 6, the interviewer's view: video call, the shared editor filling up live as the
// candidate types (another browser), then the whiteboard tab.
export const room = async ({ browser, clip, state }) => {
  const { page } = clip;
  await loginDemo(clip);
  await openOwnerRoom(page, state.text.id);
  await cameraOff(page);

  const context = await newContext(browser);
  const candidate = new Clip(await context.newPage());
  await openCandidateRoom(candidate.page, state.text.inviteUrl);
  await cameraOff(candidate.page);
  await clip.pause(3);
  clip.mark("call");

  clip.mark("typing");
  await typeCode(candidate, SNIPPET, { lineDelayMs: 600 });
  await clip.pause(2);
  clip.mark("typed");

  await clip.click(page.getByRole("button", { name: "System Design" }));
  clip.mark("whiteboard");
  await clip.pause(3);
  await leaveCall(candidate.page);
  await leaveCall(page);
  await context.close();
};
