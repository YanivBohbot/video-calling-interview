import { BASE } from "./clip.mjs";

const today = () => new Date().toISOString().slice(0, 10);

// Demo mode ("Continue as Guest"): the interviewer side without a Clerk sign-in.
export const loginDemo = async (clip) => {
  const { page } = clip;
  await page.goto(BASE);
  const guest = page.getByRole("button", { name: /Continue as Guest/ });
  await guest.waitFor({ timeout: 30_000 });
  await clip.click(guest);
  await page.getByText("Upcoming Interviews").waitFor({ timeout: 30_000 });
};

// Fills the creation form and schedules the interview. Leaves the page on the
// confirmation (questions panel + invite link).
export const createInterview = async (clip, { candidate, email, company, language = "en", aiOptIn = true, delayMs = 30 }) => {
  const { page } = clip;
  await page.goto(`${BASE}/new`);
  await page.waitForLoadState("networkidle");
  await clip.typeInto(page.getByPlaceholder("e.g. Sarah Johnson"), candidate, delayMs);
  await clip.typeInto(page.getByPlaceholder("sarah@example.com"), email, delayMs);
  await clip.typeInto(page.getByPlaceholder("e.g. Acme Corp"), company, delayMs);
  await page.locator('select:has(option[value="he"])').selectOption(language);
  if (aiOptIn) await clip.click(page.getByLabel(/The AI interviewer may run this interview/));
  await page.locator('input[type="date"]').fill(today());
  await page.locator('input[type="time"]').fill("15:00");
  await clip.click(page.getByRole("button", { name: "Schedule Interview" }));
  await page.getByRole("button", { name: "Generate questions" }).waitFor({ timeout: 30_000 });
};

// Generates the AI questions (LangGraph workflow); fails loudly on the demo quota.
export const generateQuestions = async (clip) => {
  const { page } = clip;
  let quota = false;
  const onResponse = (res) => {
    if (res.url().includes("/questions") && res.status() === 429) quota = true;
  };
  page.on("response", onResponse);
  await clip.click(page.getByRole("button", { name: "Generate questions" }));
  const ready = page.getByRole("button", { name: "Select all" });
  for (let waited = 0; waited < 180; waited += 1) {
    if (quota) throw new Error("demo AI generation quota reached (5/h): wait and re-run");
    if (await ready.isVisible().catch(() => false)) break;
    await clip.pause(1);
  }
  page.off("response", onResponse);
  await ready.waitFor({ timeout: 1000 });
};

const questionRows = (page) =>
  page.locator(".space-y-3 > div").filter({ has: page.getByRole("button", { name: "Delete question" }) });

// Turns the first generated questions into ours (text, category, difficulty), keeps them, saves.
export const setQuestions = async (clip, questions, delayMs = 12) => {
  const { page } = clip;
  const rows = questionRows(page);
  for (const [i, q] of questions.entries()) {
    const row = rows.nth(i);
    const text = row.locator("textarea");
    await clip.click(text);
    await text.fill("");
    await text.pressSequentially(q.text, { delay: delayMs });
    const [category, difficulty] = [row.locator("select").nth(0), row.locator("select").nth(1)];
    await category.selectOption(q.category);
    await difficulty.selectOption(q.difficulty);
    await clip.click(row.getByRole("button", { name: /^Keep$/ }));
  }
  await clip.click(page.getByRole("button", { name: `Save ${questions.length} selected` }));
  await page.getByRole("status").filter({ hasText: /Saved \d+ question/ }).waitFor({ timeout: 30_000 });
};

// Creates the candidate's invite link; returns it with the interview id.
export const createInvite = async (clip) => {
  const { page } = clip;
  await clip.click(page.getByRole("button", { name: "Create candidate link" }));
  const link = page.getByText(/#invite=/).first();
  await link.waitFor({ timeout: 15_000 });
  const inviteUrl = (await link.textContent()).trim();
  const id = new URL(inviteUrl).pathname.split("/").at(-1);
  return { id, inviteUrl };
};
