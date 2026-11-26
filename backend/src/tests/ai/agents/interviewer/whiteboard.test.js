import { describe, it, expect } from "vitest";
import { AIMessage } from "langchain";
import { createWhiteboardDescriber } from "../../../../ai/agents/interviewer/whiteboard.js";
import { WHITEBOARD_PROMPT } from "../../../../ai/prompts/index.js";

describe("whiteboard describer", () => {
  it("sends the prompt and the image to the model and returns its text", async () => {
    const calls = [];
    const model = {
      invoke: async (messages) => {
        calls.push(messages);
        return new AIMessage("Load balancer, two API servers, Postgres");
      },
    };
    const describe = createWhiteboardDescriber({ model });

    const text = await describe("data:image/png;base64,AAA");

    expect(text).toBe("Load balancer, two API servers, Postgres");
    const content = calls[0][0].content;
    expect(content).toContainEqual({ type: "text", text: WHITEBOARD_PROMPT });
    expect(content).toContainEqual({ type: "image_url", image_url: { url: "data:image/png;base64,AAA" } });
  });
});
