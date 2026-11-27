import { describe, it, expect } from "vitest";
import { realignPlan } from "./realign.mjs";

describe("realignPlan", () => {
  const speech = [{ from: 17.88, to: 39.09 }, { from: 88.08, to: 113.95 }];

  it("cuts each reply from the recorded audio and moves it to its anchor", () => {
    const { pieces, speech: moved } = realignPlan(speech, 11.64, [25.75, 96.75], 0.3);
    expect(pieces[0].from).toBeCloseTo(5.94);
    expect(pieces[0].to).toBeCloseTo(27.75);
    expect(pieces[0].at).toBeCloseTo(13.81); // 25.75 - 11.64 - 0.3
    expect(pieces[1].at).toBeCloseTo(84.81);
    expect(moved).toEqual([{ from: 25.75, to: 46.96 }, { from: 96.75, to: 122.62 }]);
  });

  it("refuses a wrong number of anchors or overlapping replies", () => {
    expect(() => realignPlan(speech, 11.64, [25.75])).toThrow(/2 speech intervals, 1 anchors/);
    expect(() => realignPlan(speech, 11.64, [25.75, 40])).toThrow(/overlaps/);
  });
});
