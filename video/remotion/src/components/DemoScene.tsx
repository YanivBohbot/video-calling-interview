import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, MONO } from "../theme";
import { Background } from "./Background";
import { BrowserWindow, Cam, Footage } from "./Footage";
import { audioPieces, Cue, Segment } from "../lib/timing";

export type Shot = {
  name: string;
  src: string;
  url: string;
  chapter: string;
  title: string;
  segments: Segment[];
  cams: Cam[];
  cues: Cue[];
  // The avatar's voice: the take's audio file and the source second it starts at.
  audio?: { src: string; start: number };
};

const enter = (t: number) => interpolate(t, [0, 0.6], [0, 1], { extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });

const Voice: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { fps } = useVideoConfig();
  if (!shot.audio) return null;
  return (
    <>
      {audioPieces(shot.audio.start, shot.segments, fps).map((p, i) => (
        <Sequence key={i} from={p.fromFrame} durationInFrames={p.durationInFrames} layout="none">
          <Audio src={staticFile(shot.audio!.src)} trimBefore={p.startFrom} />
        </Sequence>
      ))}
    </>
  );
};

// The subtitle bar: what is happening (product line) or who is speaking (avatar / candidate).
const Subtitle: React.FC<{ cues: Cue[]; t: number; size: number; width: number }> = ({ cues, t, size, width }) => {
  const cue = cues.find((c) => t >= c.from && t < c.to);
  if (!cue) return null;
  const o = interpolate(t, [cue.from, cue.from + 0.2, cue.to - 0.2, cue.to], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const who = cue.speaker === "avatar" ? "AI AVATAR" : cue.speaker === "candidate" ? "CANDIDATE" : null;
  const color = cue.speaker === "avatar" ? C.brandSoft : cue.speaker === "candidate" ? C.sky : C.text;
  return (
    <div style={{ opacity: o, width, textAlign: "center", fontFamily: FONT }}>
      {who && <div style={{ color, fontFamily: MONO, fontSize: size * 0.55, fontWeight: 700, letterSpacing: 3, marginBottom: 6 }}>{who}</div>}
      <div
        style={{
          display: "inline-block",
          color,
          fontSize: size,
          fontWeight: 600,
          lineHeight: 1.3,
          background: "rgba(7,8,20,0.78)",
          border: `1px solid ${C.border}`,
          borderRadius: 14,
          padding: `${size * 0.35}px ${size * 0.8}px`,
          fontStyle: cue.speaker === "avatar" ? "italic" : "normal",
        }}
      >
        {cue.speaker ? `“${cue.text}”` : cue.text}
      </div>
    </div>
  );
};

const Heading: React.FC<{ shot: Shot; size: number }> = ({ shot, size }) => (
  <div style={{ fontFamily: FONT, display: "flex", alignItems: "baseline", gap: 18 }}>
    <span style={{ color: C.brandSoft, fontFamily: MONO, fontSize: size * 0.6, fontWeight: 700, letterSpacing: 3 }}>{shot.chapter}</span>
    <span style={{ color: C.text, fontSize: size, fontWeight: 800 }}>{shot.title}</span>
  </div>
);

/** 16:9: heading, framed footage, subtitle bar. */
export const DemoSceneLandscape: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const o = enter(t);
  const W = 1440;
  const H = Math.round((W * 9) / 16);
  return (
    <AbsoluteFill>
      <Background />
      <div style={{ position: "absolute", left: 240, top: 26, opacity: o }}>
        <Heading shot={shot} size={34} />
      </div>
      <div style={{ position: "absolute", left: 240, top: 84, opacity: o, scale: String(0.97 + 0.03 * o) }}>
        <BrowserWindow url={shot.url} width={W}>
          <Footage src={shot.src} segments={shot.segments} width={W} height={H} cams={shot.cams} />
        </BrowserWindow>
      </div>
      <div style={{ position: "absolute", left: 0, top: 950 }}>
        <Subtitle cues={shot.cues} t={t} size={30} width={1920} />
      </div>
      <Voice shot={shot} />
    </AbsoluteFill>
  );
};

/** 4:5 (LinkedIn): heading, footage across the width, larger subtitles. */
export const DemoScenePortrait: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const o = enter(t);
  const W = 1020;
  const H = Math.round((W * 9) / 16);
  return (
    <AbsoluteFill>
      <Background />
      <div style={{ position: "absolute", left: 30, top: 60, width: 1020, opacity: o }}>
        <Heading shot={shot} size={44} />
      </div>
      <div style={{ position: "absolute", left: 30, top: 160, opacity: o }}>
        <BrowserWindow url={shot.url} width={W}>
          <Footage src={shot.src} segments={shot.segments} width={W} height={H} cams={shot.cams} />
        </BrowserWindow>
      </div>
      <div style={{ position: "absolute", left: 40, top: 800 }}>
        <Subtitle cues={shot.cues} t={t} size={40} width={1000} />
      </div>
      <Voice shot={shot} />
    </AbsoluteFill>
  );
};
