// One recorded page and its timeline marks. Ported from the market-intelligence recorder.
export const BASE = process.env.APP_URL ?? "http://localhost:5174";
export const SIZE = { width: 1920, height: 1080 };

// Screencasts show no cursor: draw one, plus a ripple on each click (TalentIQ purple).
export const CURSOR_JS = `
(() => {
  const install = () => {
    if (document.getElementById('__rec_cursor')) return;
    const c = document.createElement('div');
    c.id = '__rec_cursor';
    Object.assign(c.style, {position:'fixed', left:'-40px', top:'-40px', width:'22px', height:'22px',
      borderRadius:'50%', background:'rgba(124,58,237,0.35)', border:'2px solid rgba(124,58,237,0.95)',
      zIndex:2147483647, pointerEvents:'none', transform:'translate(-50%,-50%)'});
    document.body.appendChild(c);
    document.addEventListener('mousemove', e => { c.style.left = e.clientX+'px'; c.style.top = e.clientY+'px'; }, true);
    document.addEventListener('mousedown', e => {
      const r = document.createElement('div');
      Object.assign(r.style, {position:'fixed', left:e.clientX+'px', top:e.clientY+'px', width:'14px', height:'14px',
        borderRadius:'50%', border:'3px solid rgba(124,58,237,0.85)', zIndex:2147483646, pointerEvents:'none',
        transform:'translate(-50%,-50%)', transition:'all 450ms ease-out'});
      document.body.appendChild(r);
      requestAnimationFrame(() => { r.style.width='56px'; r.style.height='56px'; r.style.opacity='0'; });
      setTimeout(() => r.remove(), 500);
    }, true);
  };
  if (document.body) install(); else document.addEventListener('DOMContentLoaded', install);
})();
`;

export class Clip {
  constructor(page) {
    this.page = page;
    this.marks = [];
  }

  // Wall-clock seconds, the screencast's clock; rebased onto the first frame later.
  mark(name, extra = {}) {
    this.marks.push({ name, wall: Date.now() / 1000, ...extra });
  }

  pause(seconds) {
    return this.page.waitForTimeout(Math.round(seconds * 1000));
  }

  async moveTo(locator, steps = 25) {
    const box = await locator.boundingBox();
    if (box) await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
  }

  // The locator is re-resolved at each step, so a re-render in between does not break it.
  async click(locator) {
    await locator.waitFor({ state: "visible", timeout: 30_000 });
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    await this.moveTo(locator).catch(() => {});
    await this.pause(0.3);
    await locator.click();
  }

  async typeInto(locator, text, delayMs = 45) {
    await this.click(locator);
    await locator.pressSequentially(text, { delay: delayMs });
  }
}
