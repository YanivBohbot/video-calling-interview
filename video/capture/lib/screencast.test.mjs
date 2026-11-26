import { describe, it, expect } from "vitest";
import { buildConcat, rebaseMarks } from "./screencast.mjs";

describe("buildConcat", () => {
  it("gives each frame the time until the next one, the last until the end", () => {
    const text = buildConcat(
      [
        { ts: 10.0, file: "000000.jpg" },
        { ts: 10.5, file: "000001.jpg" },
        { ts: 11.0, file: "000002.jpg" },
      ],
      12.0,
    );
    expect(text.split("\n")).toEqual([
      "ffconcat version 1.0",
      "file '000000.jpg'",
      "duration 0.5000",
      "file '000001.jpg'",
      "duration 0.5000",
      "file '000002.jpg'",
      "duration 1.0000",
      "file '000002.jpg'",
    ]);
  });

  it("gives a last frame at the end time a minimal duration", () => {
    const text = buildConcat([{ ts: 5, file: "a.jpg" }], 5);
    expect(text).toContain("duration 0.0400");
  });
});

describe("rebaseMarks", () => {
  it("turns wall-clock marks into seconds from the first frame", () => {
    expect(rebaseMarks([{ name: "a", wall: 12.345 }], 10)).toEqual([{ name: "a", t: 2.35 }]);
  });
});
