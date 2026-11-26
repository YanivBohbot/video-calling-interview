// Draws an architecture diagram on the room's tldraw whiteboard with the mouse and the
// keyboard (rectangle / arrow tools, Enter to type a label), so the viewer sees it drawn.

const mid = (b) => ({ left: [b.x, b.y + b.h / 2], right: [b.x + b.w, b.y + b.h / 2], top: [b.x + b.w / 2, b.y], bottom: [b.x + b.w / 2, b.y + b.h] });

// From the source box's edge facing the target to the target's edge facing back.
const edges = (a, b) => {
  const [ma, mb] = [mid(a), mid(b)];
  if (b.x >= a.x + a.w) return [ma.right, mb.left];
  if (b.x + b.w <= a.x) return [ma.left, mb.right];
  return b.y >= a.y + a.h ? [ma.bottom, mb.top] : [ma.top, mb.bottom];
};

/** Boxes first (rectangle drags with their label), then arrows (optionally labelled). */
export const diagramActions = ({ boxes, arrows }) => {
  const byId = Object.fromEntries(boxes.map((b) => [b.id, b]));
  return [
    ...boxes.map((b) => ({ tool: "r", from: [b.x, b.y], to: [b.x + b.w, b.y + b.h], label: b.label })),
    ...arrows.map(({ from, to, label }) => {
      const [start, end] = edges(byId[from], byId[to]);
      return { tool: "a", from: start, to: end, ...(label ? { label } : {}) };
    }),
  ];
};

/** Performs the actions in the whiteboard; `origin` is the board's top-left on screen. */
export const drawDiagram = async (clip, diagram, origin, { typeDelayMs = 35 } = {}) => {
  const { page } = clip;
  const at = ([x, y]) => [origin.x + x, origin.y + y];
  for (const action of diagramActions(diagram)) {
    await page.keyboard.press("Escape");
    await page.keyboard.press(action.tool);
    const [x0, y0] = at(action.from);
    const [x1, y1] = at(action.to);
    await page.mouse.move(x0, y0, { steps: 12 });
    await page.mouse.down();
    await page.mouse.move(x1, y1, { steps: 18 });
    await page.mouse.up();
    if (action.label) {
      await page.keyboard.press("Enter");
      // The label editor needs a moment: a key typed at once lands out of order.
      await clip.pause(0.35);
      await page.keyboard.type(action.label, { delay: typeDelayMs });
      await page.keyboard.press("Escape");
    }
    await clip.pause(0.15);
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("v");
};
