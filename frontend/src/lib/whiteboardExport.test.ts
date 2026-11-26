import { describe, it, expect, vi } from 'vitest';
import { exportWhiteboard } from './whiteboardExport';

const editorWith = (ids: string[], bounds: { w: number; h: number } | undefined) => {
  const toImageDataUrl = vi.fn().mockResolvedValue({ url: 'data:image/png;base64,X', width: 1600, height: 500 });
  return {
    editor: {
      getCurrentPageShapeIds: () => new Set(ids),
      getCurrentPageBounds: () => bounds,
      toImageDataUrl,
    } as unknown as Parameters<typeof exportWhiteboard>[0],
    toImageDataUrl,
  };
};

describe('exportWhiteboard', () => {
  it('returns null when the page has no shapes', async () => {
    const { editor, toImageDataUrl } = editorWith([], undefined);
    expect(await exportWhiteboard(editor)).toBeNull();
    expect(toImageDataUrl).not.toHaveBeenCalled();
  });

  it('exports a PNG capped at 1600 px on the longest side', async () => {
    const { editor, toImageDataUrl } = editorWith(['shape:a'], { w: 3200, h: 1000 });
    expect(await exportWhiteboard(editor)).toBe('data:image/png;base64,X');
    expect(toImageDataUrl).toHaveBeenCalledTimes(1);
    expect(toImageDataUrl).toHaveBeenCalledWith(['shape:a'], { format: 'png', background: true, scale: 0.5 });
  });

  it('never upscales a small drawing', async () => {
    const { editor, toImageDataUrl } = editorWith(['shape:a'], { w: 400, h: 300 });
    await exportWhiteboard(editor);
    expect(toImageDataUrl).toHaveBeenCalledWith(['shape:a'], { format: 'png', background: true, scale: 1 });
  });
});
