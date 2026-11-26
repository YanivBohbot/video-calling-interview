import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "../components/Background";
import { C, FONT, LAYER, MONO } from "../theme";

const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const rise = (t: number, at: number, dur = 0.7) =>
  interpolate(t, [at, at + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

export const Logo: React.FC<{ size: number }> = ({ size }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.24,
      background: "linear-gradient(135deg, #8B5CF6, #6D28D9)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: "0 20px 60px rgba(124,58,237,0.5)",
    }}
  >
    {/* The app's camera icon */}
    <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </svg>
  </div>
);

export const Chip: React.FC<{ label: string; color: string; o: number; size: number }> = ({ label, color, o, size }) => (
  <div
    style={{
      opacity: o,
      translate: `0px ${(1 - o) * 14}px`,
      border: `1.5px solid ${color}`,
      color,
      borderRadius: 999,
      padding: `${8 * size}px ${18 * size}px`,
      fontFamily: MONO,
      fontSize: 20 * size,
      fontWeight: 700,
      backgroundColor: "rgba(15,15,35,0.7)",
    }}
  >
    {label}
  </div>
);

const STACK: [string, string][] = [
  ["LangChain createAgent", LAYER.ai],
  ["LangGraph", LAYER.ai],
  ["LiveAvatar", LAYER.integrations],
  ["React 19 · Monaco · tldraw", LAYER.interface],
  ["Express 5 · Socket.io", LAYER.api],
  ["PostgreSQL · Prisma", LAYER.data],
];

export const Intro: React.FC<{ portrait?: boolean }> = ({ portrait = false }) => {
  const t = useT();
  const s = portrait ? 0.9 : 1;
  return (
    <AbsoluteFill>
      <Background />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT, padding: 80, textAlign: "center" }}>
        <div style={{ opacity: rise(t, 0.1), scale: String(0.8 + 0.2 * rise(t, 0.1)) }}>
          <Logo size={110 * s} />
        </div>
        <div style={{ opacity: rise(t, 0.5), translate: `0px ${(1 - rise(t, 0.5)) * 20}px`, color: C.text, fontSize: 104 * s, fontWeight: 800, letterSpacing: -2, marginTop: 36 }}>
          TalentIQ
        </div>
        <div style={{ opacity: rise(t, 1.0), color: C.muted, fontSize: portrait ? 40 : 36, fontWeight: 500, marginTop: 18, maxWidth: 1250, lineHeight: 1.35 }}>
          Technical interviews, run by an AI interviewer when you can't be there.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", marginTop: 46, maxWidth: 1300 }}>
          {STACK.map(([label, color], i) => (
            <Chip key={label} label={label} color={color} o={rise(t, 1.6 + i * 0.12, 0.5)} size={portrait ? 1.3 : s} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const STEPS: [string, string, string][] = [
  ["1", "The interviewer schedules", "role, company, language, AI-generated questions grounded on real LeetCode problems"],
  ["2", "The candidate joins", "video call, shared code editor, whiteboard — and, if the interviewer is away, an AI avatar"],
  ["3", "The AI runs the interview", "asks the questions, runs the code, reads the whiteboard, follows up — in English or Hebrew"],
  ["4", "The interviewer gets a report", "strengths, weaknesses, complexity, tests that really ran"],
];

export const Purpose: React.FC<{ portrait?: boolean }> = ({ portrait = false }) => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Background />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: FONT, padding: portrait ? 70 : 120 }}>
        <div style={{ opacity: rise(t, 0.1), color: C.brandSoft, fontFamily: MONO, fontSize: portrait ? 30 : 26, fontWeight: 700, letterSpacing: 4, marginBottom: 34 }}>
          THE IDEA
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: portrait ? 34 : 26, maxWidth: 1400 }}>
          {STEPS.map(([n, title, sub], i) => {
            const o = rise(t, 0.5 + i * 0.6);
            return (
              <div key={n} style={{ opacity: o, translate: `${(1 - o) * -30}px 0px`, display: "flex", gap: 28, alignItems: "flex-start" }}>
                <div style={{ width: 64, height: 64, flex: "none", borderRadius: 18, background: C.brand, color: "#fff", fontSize: 32, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {n}
                </div>
                <div>
                  <div style={{ color: C.text, fontSize: portrait ? 44 : 42, fontWeight: 700 }}>{title}</div>
                  <div style={{ color: C.muted, fontSize: portrait ? 32 : 28, marginTop: 6, lineHeight: 1.35 }}>{sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Outro: React.FC<{ portrait?: boolean }> = ({ portrait = false }) => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Background />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT, textAlign: "center", padding: 80 }}>
        <div style={{ opacity: rise(t, 0.1) }}>
          <Logo size={portrait ? 100 : 90} />
        </div>
        <div style={{ opacity: rise(t, 0.4), color: C.text, fontSize: portrait ? 84 : 80, fontWeight: 800, marginTop: 28 }}>TalentIQ</div>
        <div style={{ opacity: rise(t, 0.8), color: C.muted, fontSize: portrait ? 36 : 32, marginTop: 14 }}>
          Video call · shared editor · whiteboard · AI interviewer · AI avatar
        </div>
        <div style={{ opacity: rise(t, 1.2), color: C.brandSoft, fontFamily: MONO, fontSize: portrait ? 30 : 28, marginTop: 40 }}>
          github.com/YanivBohbot/video-calling-interview
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
