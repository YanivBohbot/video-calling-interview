import { BASE } from "./clip.mjs";

// Chrome's fake camera shows a test pattern: turn the camera off in the call (initials tile).
export const cameraOff = async (page) => {
  const button = page.getByTestId("video-mute-button");
  await button.waitFor({ timeout: 30_000 }).catch(() => {});
  if (await button.isVisible().catch(() => false)) await button.click();
};

// Leaves the video call, so the next take does not show this participant as a ghost tile.
export const leaveCall = async (page) => {
  const hangUp = page.getByRole("button", { name: "Leave call" });
  if (await hangUp.isVisible().catch(() => false)) await hangUp.click().catch(() => {});
  await page.waitForTimeout(1500);
};

// Opens the candidate's room from the invite link and waits for the editor.
export const openCandidateRoom = async (page, inviteUrl) => {
  await page.goto(inviteUrl);
  await page.locator(".monaco-editor").first().waitFor({ timeout: 60_000 });
};

// Opens the interviewer's room (demo login done) and waits for the editor.
export const openOwnerRoom = async (page, id) => {
  await page.goto(`${BASE}/interview/${id}`);
  await page.locator(".monaco-editor").first().waitFor({ timeout: 60_000 });
};

// The whiteboard canvas's top-left corner on screen.
export const whiteboardOrigin = async (page) => {
  const box = await page.locator(".tl-container").first().boundingBox();
  if (!box) throw new Error("whiteboard not visible");
  return { x: box.x, y: box.y };
};
