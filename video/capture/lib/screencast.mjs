// Pure helpers of the screencast recorder: frames with real timestamps → an ffconcat list
// (each frame lasts until the next one), and wall-clock marks → seconds into the clip.

export const buildConcat = (frames, endTs) => {
  const lines = ["ffconcat version 1.0"];
  frames.forEach(({ ts, file }, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].ts : Math.max(endTs, ts + 0.04);
    lines.push(`file '${file}'`, `duration ${Math.max(next - ts, 0.001).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1).file}'`);
  return lines.join("\n");
};

export const rebaseMarks = (marks, t0) =>
  marks.map(({ wall, ...rest }) => ({ ...rest, t: Math.round((wall - t0) * 100) / 100 }));
