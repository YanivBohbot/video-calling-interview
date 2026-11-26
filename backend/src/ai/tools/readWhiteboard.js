import { tool } from "langchain";
import { z } from "zod";

export const READ_WHITEBOARD_TOOL = "read_whiteboard";

// read_whiteboard: what the candidate drew on the whiteboard, sent with their current message
// as a PNG data URL (runtime context, never checkpointed). OpenAI tool messages carry text only,
// so the image goes through `describeWhiteboard` (a vision call) and the agent gets its text.
export const createReadWhiteboardTool = ({ describeWhiteboard }) =>
  tool(
    async (_args, runtime) => {
      const { whiteboard } = runtime?.context ?? {};
      if (!whiteboard) return "(the whiteboard is empty)";
      try {
        return `The candidate's whiteboard:\n${await describeWhiteboard(whiteboard)}`;
      } catch {
        return "(the whiteboard could not be read)";
      }
    },
    {
      name: READ_WHITEBOARD_TOOL,
      description:
        "Look at the candidate's whiteboard (their system-design diagram). Use it before commenting on their design.",
      schema: z.object({}).describe("No arguments"),
    },
  );
