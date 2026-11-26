import { describe, it, expect } from "vitest";
import { diagramActions } from "./draw.mjs";

const A = { id: "a", label: "A box", x: 0, y: 0, w: 100, h: 50 };
const B = { id: "b", label: "B box", x: 300, y: 0, w: 100, h: 50 };

describe("diagramActions", () => {
  it("draws the boxes, then an arrow between the facing edges", () => {
    const actions = diagramActions({ boxes: [A, B], arrows: [{ from: "a", to: "b", label: "x" }] });
    expect(actions).toEqual([
      { tool: "r", from: [0, 0], to: [100, 50], label: "A box" },
      { tool: "r", from: [300, 0], to: [400, 50], label: "B box" },
      { tool: "a", from: [100, 25], to: [300, 25], label: "x" },
    ]);
  });

  it("goes bottom edge to top edge for a box below", () => {
    const C = { id: "c", label: "C", x: 0, y: 200, w: 100, h: 50 };
    const [, , arrow] = diagramActions({ boxes: [A, C], arrows: [{ from: "a", to: "c" }] });
    expect(arrow).toEqual({ tool: "a", from: [50, 50], to: [50, 200] });
  });

  it("goes left edge to right edge for a box on the left", () => {
    const [, , arrow] = diagramActions({ boxes: [A, B], arrows: [{ from: "b", to: "a" }] });
    expect(arrow).toEqual({ tool: "a", from: [300, 25], to: [100, 25] });
  });
});
