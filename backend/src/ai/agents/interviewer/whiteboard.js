import { HumanMessage, initChatModel } from "langchain";
import { WHITEBOARD_PROMPT } from "../../prompts/index.js";
import { textOf } from "./messages.js";

// The vision call behind read_whiteboard: the board's PNG in, a factual description out.
// `model`: a "provider:model" string (built once, on first use) or a chat model instance.
export const createWhiteboardDescriber = ({ model }) => {
  let chat = typeof model === "string" ? null : model;
  return async (dataUrl) => {
    chat ??= await initChatModel(model);
    const reply = await chat.invoke([
      new HumanMessage({
        content: [
          { type: "text", text: WHITEBOARD_PROMPT },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      }),
    ]);
    return textOf(reply.content);
  };
};
