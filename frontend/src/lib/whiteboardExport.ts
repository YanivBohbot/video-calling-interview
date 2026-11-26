import type { Editor } from 'tldraw';

type ExportingEditor = Pick<Editor, 'getCurrentPageShapeIds' | 'getCurrentPageBounds' | 'toImageDataUrl'>;

// The server refuses a whiteboard over 4 MB (and the whole message with it): stay below.
const MAX_DATA_URL = 3_900_000;
const TRIES = 3;

// The candidate's whiteboard as a PNG data URL for the AI interviewer (read_whiteboard), or
// null when nothing is drawn. Never upscaled; the longest side is capped at `maxSide` px.
// A dense board is exported again at half the scale; if it is still too big it is left out
// (null) so the candidate's message always goes through.
export const exportWhiteboard = async (editor: ExportingEditor, maxSide = 1600): Promise<string | null> => {
  const ids = [...editor.getCurrentPageShapeIds()];
  if (ids.length === 0) return null;
  const bounds = editor.getCurrentPageBounds();
  const longest = Math.max(bounds?.w ?? 0, bounds?.h ?? 0);
  let scale = longest > maxSide ? maxSide / longest : 1;
  for (let i = 0; i < TRIES; i++) {
    const { url } = await editor.toImageDataUrl(ids, { format: 'png', background: true, scale });
    if (url.length <= MAX_DATA_URL) return url;
    scale /= 2;
  }
  return null;
};
