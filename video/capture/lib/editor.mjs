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

/** Clears the editor and types `code`; throws if the editor does not end up holding it. */
export const typeCode = async (clip, code, { delayMs = 18 } = {}) => {
  const { page } = clip;
  const lines = page.locator(".monaco-editor .view-lines").first();
  await clip.click(lines);
  if (!(await plainTyping(page))) throw new Error("Monaco editor not found in the page");
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Delete");
  await page.keyboard.type(code, { delay: delayMs });
  const value = await readEditorValue(page);
  if (!sameCode(value, code)) throw new Error(`editor holds different code:\n${value}`);
};
