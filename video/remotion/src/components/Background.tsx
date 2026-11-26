import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../theme";

// Dark canvas with a faint grid and two slow-drifting violet/sky glows.
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 60;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 80%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1400,
          height: 1400,
          left: -300 + drift,
          top: -700,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(124,58,237,0.28), transparent 60%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 1200,
          right: -400 - drift,
          bottom: -700,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(56,189,248,0.14), transparent 60%)",
        }}
      />
    </AbsoluteFill>
  );
};
