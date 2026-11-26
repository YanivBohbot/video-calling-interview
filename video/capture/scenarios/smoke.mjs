import { BASE } from "../lib/clip.mjs";

// Checks the recorder: the landing page, two seconds.
export const smoke = async ({ clip }) => {
  await clip.page.goto(BASE);
  await clip.page.waitForLoadState("networkidle");
  clip.mark("loaded");
  await clip.pause(2);
};
