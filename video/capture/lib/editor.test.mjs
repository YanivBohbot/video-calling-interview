import { describe, it, expect } from "vitest";
import { sameCode } from "./editor.mjs";

describe("sameCode", () => {
  it("ignores whitespace and indentation", () => {
    expect(sameCode("a(b) {\n  c;\n}", "a(b){c;}")).toBe(true);
  });

  it("catches a doubled bracket", () => {
    expect(sameCode("a(b))", "a(b)")).toBe(false);
  });
});
