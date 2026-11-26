// Typing into the room's Monaco editor so the viewer sees the code written.

export const sameCode = (a, b) => a.replace(/\s+/g, "") === b.replace(/\s+/g, "");

const monacoEditor = "globalThis.monaco?.editor?.getEditors?.()[0]";

// Capture-only: turn off auto-closing and auto-indent in this page, so typed text lands as is.
const plainTyping = (page) =>
  page.evaluate(`(() => {
    const ed = ${monacoEditor};
    if (!ed) return false;
    ed.updateOptions({ autoClosingBrackets: 'never', autoClosingQuotes: 'never', autoIndent: 'none',
      autoSurround: 'never', formatOnType: false, quickSuggestions: false, suggestOnTriggerCharacters: false,
      acceptSuggestionOnEnter: 'off', wordBasedSuggestions: 'off' });
    return true;
  })()`);

export const readEditorValue = (page) => page.evaluate(`${monacoEditor}?.getValue() ?? ''`);

/**
 * Clears the editor and writes `code` line by line (one input event per line, then a short
 * pause): the room's editor is a controlled component, and per-keystroke typing on a busy
 * machine (avatar video + screencast) loses characters. Throws if the editor does not end up
 * holding `code`.
 */
export const typeCode = async (clip, code, { lineDelayMs = 220 } = {}) => {
  const { page } = clip;
  const lines = page.locator(".monaco-editor .view-lines").first();
  await clip.click(lines);
  if (!(await plainTyping(page))) throw new Error("Monaco editor not found in the page");
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Delete");
  for (const [i, line] of code.split("\n").entries()) {
    if (i > 0) await page.keyboard.press("Enter");
    if (line) await page.keyboard.insertText(line);
    await page.waitForTimeout(lineDelayMs);
  }
  await page.waitForTimeout(500);
  const value = await readEditorValue(page);
  if (!sameCode(value, code)) throw new Error(`editor holds different code:\n${value}`);
};
