import type { Editor } from 'tldraw';

type ExportingEditor = Pick<Editor, 'getCurrentPageShapeIds' | 'getCurrentPageBounds' | 'toImageDataUrl'>;

// The candidate's whiteboard as a PNG data URL for the AI interviewer (read_whiteboard), or
// null when nothing is drawn. Never upscaled; the longest side is capped at `maxSide` px.
export const exportWhiteboard = async (editor: ExportingEditor, maxSide = 1600): Promise<string | null> => {
  const ids = [...editor.getCurrentPageShapeIds()];
  if (ids.length === 0) return null;
  const bounds = editor.getCurrentPageBounds();
  const longest = Math.max(bounds?.w ?? 0, bounds?.h ?? 0);
  const scale = longest > maxSide ? maxSide / longest : 1;
  const { url } = await editor.toImageDataUrl(ids, { format: 'png', background: true, scale });
  return url;
};
