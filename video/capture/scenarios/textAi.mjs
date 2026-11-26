import { openCandidateRoom, cameraOff, leaveCall } from "../lib/room.mjs";

// Scene 7, the candidate's view: the text AI interviewer next to the editor.
export const textAi = async ({ clip, state }) => {
  const { page } = clip;
  await openCandidateRoom(page, state.text.inviteUrl);
  await cameraOff(page);
  const start = page.getByRole("button", { name: "Start AI interviewer" });
  if (!(await start.isVisible().catch(() => false))) await clip.click(page.getByRole("button", { name: "AI interviewer", exact: true }));
  await clip.click(start);
  clip.mark("started");
  const input = page.getByPlaceholder(/Ask, explain your idea/);
  await input.waitFor({ timeout: 60_000 });
  // The opening message arrives first; wait until the input is usable.
  await page.getByRole("button", { name: /Send/ }).waitFor({ timeout: 60_000 });
  await clip.pause(6);
  await clip.typeInto(input, "Should I aim for O(n) time here?", 40);
  await input.press("Enter");
  clip.mark("sent");
  await page.getByText("The interviewer is writing").waitFor({ state: "detached", timeout: 60_000 }).catch(() => {});
  await clip.pause(8);
  clip.mark("reply");
  await leaveCall(page);
};
