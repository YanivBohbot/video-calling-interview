import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { Clip, CURSOR_JS, SIZE } from "./clip.mjs";
import { buildConcat, rebaseMarks } from "./screencast.mjs";

// The installed Chrome; fake camera/mic so the room and the avatar never prompt.
const LAUNCH = {
  channel: "chrome",
  headless: false,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
};

export const newContext = async (browser) => {
  const context = await browser.newContext({ viewport: SIZE, permissions: ["microphone", "camera"] });
  await context.addInitScript(CURSOR_JS);
  return context;
};

const statePath = (outDir) => join(outDir, "state.json");
export const loadState = (outDir) => (existsSync(statePath(outDir)) ? JSON.parse(readFileSync(statePath(outDir), "utf8")) : {});
export const saveState = (outDir, state) => writeFileSync(statePath(outDir), JSON.stringify(state, null, 2));

/**
 * Records one scenario through the Chrome DevTools screencast: every frame keeps its real
 * timestamp, so the clip plays at true speed even on a busy machine (Playwright's own
 * recorder drifts into slow motion). Writes <name>.mp4 and <name>.json (marks, in seconds).
 * The scenario gets { browser, clip, state, outDir, extras } and may open other contexts.
 */
export const record = async (name, scenario, outDir) => {
  outDir = resolve(outDir);
  mkdirSync(outDir, { recursive: true });
  const framesDir = join(outDir, `_frames_${name}`);
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });
  const frames = [];
  const state = loadState(outDir);
  const extras = {};

  const browser = await chromium.launch(LAUNCH);
  const context = await newContext(browser);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const file = `${String(frames.length).padStart(6, "0")}.jpg`;
    writeFileSync(join(framesDir, file), Buffer.from(data, "base64"));
    frames.push({ ts: metadata.timestamp, file });
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, everyNthFrame: 2, maxWidth: SIZE.width, maxHeight: SIZE.height });

  const clip = new Clip(page);
  await page.mouse.move(960, 540);
  let failure = null;
  try {
    await scenario({ browser, clip, state, outDir, extras, name });
  } catch (err) {
    failure = err;
    clip.mark("error", { message: String(err?.message ?? err).slice(0, 300) });
  }
  clip.mark("end");
  if (extras.stopAudio) await extras.stopAudio().catch(() => {});
  await cdp.send("Page.stopScreencast").catch(() => {});
  await browser.close();
  saveState(outDir, state);

  if (frames.length === 0) throw failure ?? new Error(`${name}: no frames recorded`);
  frames.sort((a, b) => a.ts - b.ts);
  const t0 = frames[0].ts;
  writeFileSync(join(framesDir, "list.txt"), buildConcat(frames, clip.marks.at(-1).wall));
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "list.txt", "-vf", "fps=30,format=yuv420p",
      "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", join(outDir, `${name}.mp4`)],
    { cwd: framesDir, stdio: "inherit" },
  );
  rmSync(framesDir, { recursive: true, force: true });
  const json = { marks: rebaseMarks(clip.marks, t0), ...extras };
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(json, null, 2));
  console.log(name, JSON.stringify(json.marks));
  if (failure) throw failure;
};
