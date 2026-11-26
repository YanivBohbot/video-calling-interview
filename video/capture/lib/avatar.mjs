// Driving the candidate's avatar interview in the room.

const SPEAKING = "The interviewer is speaking…";

export const startAvatar = async (clip) => {
  await clip.click(clip.page.getByRole("button", { name: "Start the interview with the AI interviewer" }));
};

// The avatar's latest line (its reply text), or "".
export const avatarLine = (page) =>
  page.evaluate(`(() => {
    const label = [...document.querySelectorAll('span')].find((s) => s.textContent === 'Interviewer');
    return label ? label.parentElement.textContent.replace(/^Interviewer/, '').trim() : '';
  })()`);

const isVisible = (locator) => locator.isVisible().catch(() => false);

// Waits until the avatar has started speaking (up to 15 s), then until it has finished or
// dropped (up to `timeoutS`).
export const waitSpeechDone = async (clip, timeoutS = 90) => {
  const { page } = clip;
  const speaking = () => isVisible(page.getByText(SPEAKING));
  const dropped = () => isVisible(page.getByRole("button", { name: "Reconnect" }));
  for (let i = 0; i < 30 && !(await speaking()) && !(await dropped()); i++) await clip.pause(0.5);
  for (let i = 0; i < timeoutS * 2; i++) {
    if ((await dropped()) || !(await speaking())) return;
    await clip.pause(0.5);
  }
};

// The sandbox ends an avatar session after ~60 s: wait for that, then reconnect, so the next
// exchange gets a fresh session (its own take in the edit).
export const freshAvatar = async (clip, mark) => {
  const { page } = clip;
  const reconnect = page.getByRole("button", { name: "Reconnect" });
  await reconnect.waitFor({ timeout: 90_000 });
  await clip.click(reconnect);
  await page.getByText(/Listening — answer out loud/).waitFor({ timeout: 60_000 });
  clip.mark(mark);
};

// Types a line in "Type instead" and returns the avatar's reply text once it is shown.
export const sayTyped = async (clip, text) => {
  const { page } = clip;
  const input = page.getByPlaceholder("Type instead");
  await input.waitFor({ timeout: 60_000 });
  const before = await avatarLine(page);
  await clip.typeInto(input, text, 25);
  await input.press("Enter");
  clip.mark("answered", { text });
  for (let i = 0; i < 120; i++) {
    const line = await avatarLine(page);
    if (line && line !== before) return line;
    await clip.pause(0.5);
  }
  throw new Error("the avatar did not reply");
};
