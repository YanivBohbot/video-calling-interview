import { z } from "zod";
import { EDITOR_LANGUAGES } from "../integrations/piston/client.js";

const language = z.enum(EDITOR_LANGUAGES, { message: `language must be one of: ${EDITOR_LANGUAGES.join(", ")}` });

export const startPracticeBody = z.object({ language, mode: z.enum(["text", "avatar"]).default("text") });

export const practiceMessageBody = z.object({
  text: z
    .string({ message: "text (string) is required" })
    .trim()
    .min(1, "text must not be empty")
    .max(4000, "text is limited to 4000 characters"),
  code: z.string().max(50000, "code is limited to 50000 characters").default(""),
  language,
  // The candidate's whiteboard as a PNG data URL, when it is not empty (read_whiteboard).
  whiteboard: z
    .string()
    .startsWith("data:image/png;base64,", "whiteboard must be a PNG data URL")
    .max(4_000_000, "whiteboard is limited to 4 MB")
    .optional(),
});

export const practiceSessionParams = z.object({ id: z.string().min(1), sid: z.string().min(1) });
