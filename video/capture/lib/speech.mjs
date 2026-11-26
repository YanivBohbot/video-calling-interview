import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

/**
 * ffmpeg silencedetect log → speech intervals (the gaps between silences), in the clip's
 * seconds: `offset` is the clip second the audio starts at (its `audioStart` mark).
 */
export const speechFromSilences = (log, duration, offset) => {
  const events = [...log.matchAll(/silence_(start|end): ([\d.]+)/g)].map(([, kind, t]) => ({ kind, t: Number(t) }));
  const speech = [];
  let from = 0;
  let inSilence = false;
  for (const { kind, t } of events) {
    if (kind === "start") {
      if (!inSilence && t > from) speech.push({ from, to: t });
      inSilence = true;
    } else {
      from = t;
      inSilence = false;
    }
  }
  if (!inSilence && duration > from) speech.push({ from, to: duration });
  const r = (x) => Math.round(x * 100) / 100;
  return speech.filter((s) => s.to - s.from >= 0.3).map((s) => ({ from: r(s.from + offset), to: r(s.to + offset) }));
};

/** Adds `speech` (avatar speech intervals, clip seconds) to <name>.json from its audio. */
export const annotateSpeech = (outDir, name) => {
  const jsonPath = join(outDir, `${name}.json`);
  const clip = JSON.parse(readFileSync(jsonPath, "utf8"));
  const audio = join(outDir, clip.audio);
  const offset = clip.marks.find((m) => m.name === "audioStart").t;
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio], { encoding: "utf8" });
  const run = spawnSync("ffmpeg", ["-hide_banner", "-i", audio, "-af", "silencedetect=noise=-45dB:d=1.2", "-f", "null", "-"], { encoding: "utf8" });
  clip.speech = speechFromSilences(run.stderr, Number(probe.stdout), offset);
  writeFileSync(jsonPath, JSON.stringify(clip, null, 2));
  return clip.speech;
};
