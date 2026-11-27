import { readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// The browser's recorder writes nothing while no avatar track is attached (before the first
// session, between sandbox sessions), and the m4a conversion closes those gaps: every reply then
// plays early. Each reply is still continuous, so it is moved back to where it really started on
// screen (`anchors`: the clip second its text appeared, one per speech interval).

const PAD = 0.3;

/**
 * Where each reply sits in the recorded audio (`cut`, audio seconds) and where it belongs
 * (`at`, audio seconds), plus the speech intervals moved onto the clip's real timeline.
 */
export const realignPlan = (speech, audioStart, anchors, pad = PAD) => {
  if (anchors.length !== speech.length) throw new Error(`${speech.length} speech intervals, ${anchors.length} anchors`);
  const pieces = speech.map((s, i) => {
    const from = Math.max(0, s.from - audioStart - pad);
    return { from, to: s.to - audioStart + pad, at: from + (anchors[i] - s.from) };
  });
  pieces.forEach((p, i) => {
    if (p.at < 0) throw new Error(`reply ${i} would start before the recording`);
    if (i > 0 && p.at < pieces[i - 1].at + (pieces[i - 1].to - pieces[i - 1].from)) throw new Error(`reply ${i} overlaps reply ${i - 1}`);
  });
  const moved = speech.map((s, i) => ({ from: +(anchors[i]).toFixed(2), to: +(s.to + anchors[i] - s.from).toFixed(2) }));
  return { pieces, speech: moved };
};

/** Rebuilds <name>.audio.m4a with every reply at its real time; keeps the original as .orig.m4a. */
export const realignAudio = (outDir, name, anchors) => {
  const jsonPath = join(outDir, `${name}.json`);
  const clip = JSON.parse(readFileSync(jsonPath, "utf8"));
  const audioStart = clip.marks.find((m) => m.name === "audioStart").t;
  const audio = join(outDir, clip.audio);
  const orig = audio.replace(/\.m4a$/, ".orig.m4a");
  if (!existsSync(orig)) copyFileSync(audio, orig);
  // Always from the speech as recorded (in the .orig audio), so a second run gives the same result.
  clip.speechRecorded ??= clip.speech;
  const { pieces, speech } = realignPlan(clip.speechRecorded, audioStart, anchors);
  const total = clip.marks.at(-1).t - audioStart;
  const parts = pieces.map((p, i) => {
    const ms = Math.round(p.at * 1000);
    return `[0:a]atrim=${p.from.toFixed(3)}:${p.to.toFixed(3)},asetpts=PTS-STARTPTS,adelay=${ms}|${ms}[p${i}]`;
  });
  // A silent bed as long as the take, so the mix starts at 0 and lasts the whole clip.
  const bed = `anullsrc=r=48000:cl=stereo,atrim=0:${total.toFixed(3)}[bed]`;
  const mix = `[bed]${pieces.map((_, i) => `[p${i}]`).join("")}amix=inputs=${pieces.length + 1}:normalize=0:duration=first[out]`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", orig, "-filter_complex", [bed, ...parts, mix].join(";"), "-map", "[out]", "-c:a", "aac", "-b:a", "160k", audio]);
  clip.speech = speech;
  writeFileSync(jsonPath, JSON.stringify(clip, null, 2));
  return speech;
};
