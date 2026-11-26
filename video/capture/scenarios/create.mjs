import { Clip } from "../lib/clip.mjs";
import { newContext } from "../lib/record.mjs";
import { loginDemo, createInterview, generateQuestions, setQuestions, createInvite } from "../lib/app.mjs";
import { CANDIDATE, CODING_QUESTION, DESIGN_QUESTION } from "../lib/content.mjs";

// Scenes 4–5: dashboard → new interview (company, language, AI opt-in) → AI questions →
// our two questions → invite link. Then, off camera, the text-mode and Hebrew interviews.
export const create = async ({ browser, clip, state }) => {
  await loginDemo(clip);
  clip.mark("dashboard");
  await clip.pause(2);

  await createInterview(clip, { candidate: CANDIDATE.name, email: CANDIDATE.email, company: CANDIDATE.company });
  clip.mark("created");
  await generateQuestions(clip);
  clip.mark("generated");
  await clip.pause(3);
  await setQuestions(clip, [CODING_QUESTION, DESIGN_QUESTION]);
  clip.mark("saved");
  state.avatar = await createInvite(clip);
  clip.mark("invite");
  await clip.pause(2);

  // Off camera: a second recorder-less context for the other two interviews.
  const context = await newContext(browser);
  const other = new Clip(await context.newPage());
  await loginDemo(other);
  await createInterview(other, { candidate: "Daniel Levi", email: "daniel.levi@example.com", company: "Acme Corp", aiOptIn: false, delayMs: 0 });
  await generateQuestions(other);
  await setQuestions(other, [CODING_QUESTION], 0);
  state.text = await createInvite(other);
  await createInterview(other, { candidate: "Noa Mizrahi", email: "noa.mizrahi@example.com", company: "Acme Corp", language: "he", delayMs: 0 });
  await generateQuestions(other);
  await setQuestions(other, [CODING_QUESTION, DESIGN_QUESTION], 0);
  state.hebrew = await createInvite(other);
  await context.close();
};
