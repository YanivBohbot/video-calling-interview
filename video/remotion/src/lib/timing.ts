// Pure timing helpers for the edit: a shot plays slices (segments) of a recording at given
// speeds; subtitles and the avatar's audio are placed on the shot's output timeline.

/** One slice of the source clip, in source seconds, played at `speed`. */
export type Segment = { from: number; to: number; speed?: number };
/** A subtitle line, in output seconds of its shot. */
export type Cue = { from: number; to: number; text: string; speaker?: "avatar" | "candidate" };
/** An <Audio> piece: placed at `fromFrame` of the shot, starting `startFrom` frames into the audio. */
export type AudioPiece = { fromFrame: number; startFrom: number; durationInFrames: number };

export const segmentsSeconds = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + (s.to - s.from) / (s.speed ?? 1), 0);

export const cueAt = (cues: Cue[], t: number): string | null => cues.find((c) => t >= c.from && t < c.to)?.text ?? null;

const MAX_CUE = 110;

// Sentences, and any sentence over MAX_CUE characters cut at the last comma or space before it.
const chunks = (text: string): string[] =>
  (text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((sentence) => {
      const out: string[] = [];
      let rest = sentence;
      while (rest.length > MAX_CUE) {
        const window = rest.slice(0, MAX_CUE);
        const cut = Math.max(window.lastIndexOf(", ") + 1, window.lastIndexOf(" "));
        const at = cut > 20 ? cut : MAX_CUE;
        out.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) out.push(rest);
      return out;
    });

/** A paragraph as subtitle cues over [from, to], each lasting in proportion to its length. */
export const spreadCues = (text: string, from: number, to: number, speaker?: Cue["speaker"]): Cue[] => {
  const parts = chunks(text);
  const total = parts.reduce((n, p) => n + p.length, 0) || 1;
  let t = from;
  return parts.map((p, i) => {
    const end = i === parts.length - 1 ? to : t + ((to - from) * p.length) / total;
    const cue: Cue = { from: t, to: end, text: p, ...(speaker ? { speaker } : {}) };
    t = end;
    return cue;
  });
};

/** The output second where source second `source` falls (clamped to the segments). */
export const at = (segments: Segment[], source: number) => {
  let out = 0;
  for (const s of segments) {
    const speed = s.speed ?? 1;
    if (source <= s.from) return out;
    if (source < s.to) return out + (source - s.from) / speed;
    out += (s.to - s.from) / speed;
  }
  return out;
};

/**
 * The avatar's audio (recorded from source second `audioStart`) under a shot: one piece per
 * real-time segment, so the voice is never played sped up or out of sync.
 */
export const audioPieces = (audioStart: number, segments: Segment[], fps: number): AudioPiece[] => {
  const pieces: AudioPiece[] = [];
  let out = 0;
  for (const s of segments) {
    const speed = s.speed ?? 1;
    const len = (s.to - s.from) / speed;
    const from = Math.max(s.from, audioStart);
    if (speed === 1 && from < s.to) {
      pieces.push({
        fromFrame: Math.round((out + (from - s.from)) * fps),
        startFrom: Math.round((from - audioStart) * fps),
        durationInFrames: Math.round((s.to - from) * fps),
      });
    }
    out += len;
  }
  return pieces;
};
