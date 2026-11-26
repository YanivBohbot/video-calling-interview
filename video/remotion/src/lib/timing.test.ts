import { describe, it, expect } from "vitest";
import { segmentsSeconds, cueAt, audioPieces, at, spreadCues } from "./timing";

describe("segmentsSeconds", () => {
  it("adds each segment's length divided by its speed", () => {
    expect(segmentsSeconds([{ from: 0, to: 4, speed: 2 }, { from: 4, to: 6 }])).toBe(4);
  });
});

describe("cueAt", () => {
  const cues = [
    { from: 0, to: 2, text: "one" },
    { from: 3, to: 5, text: "two" },
  ];
  it("returns the active cue's text", () => {
    expect(cueAt(cues, 1)).toBe("one");
    expect(cueAt(cues, 4.9)).toBe("two");
  });
  it("returns null between cues", () => {
    expect(cueAt(cues, 2.5)).toBeNull();
  });
});

describe("at", () => {
  it("maps a source second to the output second through the segments", () => {
    const segments = [{ from: 2, to: 4, speed: 2 }, { from: 4, to: 10 }];
    expect(at(segments, 5)).toBe(2); // 1 s for the sped-up part, then 1 s into the second
    expect(at(segments, 3)).toBe(0.5);
  });
});

describe("spreadCues", () => {
  it("splits a paragraph into sentences timed by their length", () => {
    const cues = spreadCues("Hello there. A longer second sentence here.", 10, 20, "avatar");
    expect(cues.map((c) => c.text)).toEqual(["Hello there.", "A longer second sentence here."]);
    expect(cues[0].from).toBe(10);
    expect(cues[1].to).toBe(20);
    expect(cues[0].to).toBeCloseTo(10 + (10 * 12) / 42, 5);
    expect(cues.every((c) => c.speaker === "avatar")).toBe(true);
  });
  it("cuts a very long sentence at a comma or a space, under 110 characters", () => {
    const long = "word ".repeat(40).trim() + ".";
    expect(spreadCues(long, 0, 10).every((c) => c.text.length <= 110)).toBe(true);
  });
});

describe("audioPieces", () => {
  // Audio recorded from source second 5 (audioStart); 30 fps.
  it("plays the audio only on real-time segments, in sync with the footage", () => {
    const pieces = audioPieces(5, [{ from: 2, to: 4, speed: 2 }, { from: 6, to: 10 }], 30);
    expect(pieces).toEqual([{ fromFrame: 30, startFrom: 30, durationInFrames: 120 }]);
  });
  it("starts the audio later when the segment begins before the recording", () => {
    const pieces = audioPieces(5, [{ from: 3, to: 8 }], 30);
    expect(pieces).toEqual([{ fromFrame: 60, startFrom: 0, durationInFrames: 90 }]);
  });
});
