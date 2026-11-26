import { describe, it, expect, vi } from "vitest";
import { createReadWhiteboardTool, READ_WHITEBOARD_TOOL } from "../../../ai/tools/index.js";

const IMAGE = "data:image/png;base64,AAA";

describe("read_whiteboard tool", () => {
  it("says the board is empty when there is no image", async () => {
    const describeWhiteboard = vi.fn();
    const readTool = createReadWhiteboardTool({ describeWhiteboard });
    expect(readTool.name).toBe(READ_WHITEBOARD_TOOL);
    expect(await readTool.invoke({}, { context: {} })).toBe("(the whiteboard is empty)");
    expect(describeWhiteboard).not.toHaveBeenCalled();
  });

  it("returns the description of the image", async () => {
    const describeWhiteboard = vi.fn().mockResolvedValue("A box API → DB");
    const result = await createReadWhiteboardTool({ describeWhiteboard }).invoke({}, { context: { whiteboard: IMAGE } });
    expect(result).toContain("A box API → DB");
    expect(describeWhiteboard).toHaveBeenCalledWith(IMAGE);
  });

  it("does not throw when the describer fails", async () => {
    const describeWhiteboard = vi.fn().mockRejectedValue(new Error("model down"));
    const result = await createReadWhiteboardTool({ describeWhiteboard }).invoke({}, { context: { whiteboard: IMAGE } });
    expect(result).toBe("(the whiteboard could not be read)");
  });
});
