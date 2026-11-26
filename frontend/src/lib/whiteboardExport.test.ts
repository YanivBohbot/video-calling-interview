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

  it('exports again smaller when the image is over the size cap', async () => {
    const { editor, toImageDataUrl } = editorWith(['shape:a'], { w: 1600, h: 1000 });
    toImageDataUrl
      .mockResolvedValueOnce({ url: `data:image/png;base64,${'A'.repeat(4_000_000)}`, width: 1600, height: 1000 })
      .mockResolvedValueOnce({ url: 'data:image/png;base64,SMALL', width: 800, height: 500 });
    expect(await exportWhiteboard(editor)).toBe('data:image/png;base64,SMALL');
    expect(toImageDataUrl).toHaveBeenLastCalledWith(['shape:a'], { format: 'png', background: true, scale: 0.5 });
  });

  it('gives up (null) rather than send an image the server would refuse', async () => {
    const { editor, toImageDataUrl } = editorWith(['shape:a'], { w: 1600, h: 1000 });
    toImageDataUrl.mockResolvedValue({ url: `data:image/png;base64,${'A'.repeat(4_000_000)}`, width: 1, height: 1 });
    expect(await exportWhiteboard(editor)).toBeNull();
  });

  it('never upscales a small drawing', async () => {
    const { editor, toImageDataUrl } = editorWith(['shape:a'], { w: 400, h: 300 });
    await exportWhiteboard(editor);
    expect(toImageDataUrl).toHaveBeenCalledWith(['shape:a'], { format: 'png', background: true, scale: 1 });
  });
});
