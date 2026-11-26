import { Video } from "@remotion/media";
import { Easing, interpolate, Series, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT } from "../theme";
import type { Segment } from "../lib/timing";

// A screen recording is 1920x1080. A Footage window shows part of it through a virtual camera
// and plays it in segments at different speeds (waits are fast-forwarded). Ported from the
// market-intelligence video.

export const SRC_W = 1920;
export const SRC_H = 1080;

/** Camera keyframe at output second `at`, framing the source rect starting at x,y with width w. */
export type Cam = { at: number; x: number; y: number; w: number };

const ease = Easing.bezier(0.65, 0, 0.35, 1);

const cameraAt = (cams: Cam[], t: number) => {
  if (cams.length === 1) return cams[0];
  const opts = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease } as const;
  let i = 0;
  while (i < cams.length - 2 && t > cams[i + 1].at) i++;
  const [a, b] = [cams[i], cams[i + 1]];
  const range = [a.at, b.at];
  return {
    at: t,
    x: interpolate(t, range, [a.x, b.x], opts),
    y: interpolate(t, range, [a.y, b.y], opts),
    w: interpolate(t, range, [a.w, b.w], opts),
  };
};

export const Footage: React.FC<{ src: string; segments: Segment[]; width: number; height: number; cams?: Cam[] }> = ({
  src,
  segments,
  width,
  height,
  cams,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = cameraAt(cams ?? [{ at: 0, x: 0, y: 0, w: SRC_W }], frame / fps);
  const scale = width / cam.w;
  const viewH = height / scale;
  const x = Math.max(0, Math.min(cam.x, SRC_W - cam.w));
  const y = Math.max(0, Math.min(cam.y, SRC_H - viewH));
  return (
    <div style={{ width, height, overflow: "hidden", position: "relative", backgroundColor: "#000" }}>
      <div style={{ position: "absolute", width: SRC_W, height: SRC_H, transformOrigin: "0 0", scale: String(scale), translate: `${-x * scale}px ${-y * scale}px` }}>
        <Series>
          {segments.map((s, i) => {
            const speed = s.speed ?? 1;
            return (
              <Series.Sequence key={i} durationInFrames={Math.max(1, Math.round(((s.to - s.from) * fps) / speed))}>
                <Video src={staticFile(src)} trimBefore={Math.round(s.from * fps)} playbackRate={speed} muted style={{ width: SRC_W, height: SRC_H }} />
              </Series.Sequence>
            );
          })}
        </Series>
      </div>
    </div>
  );
};

/** Browser-like window chrome around footage. */
export const BrowserWindow: React.FC<{ url: string; width: number; children: React.ReactNode }> = ({ url, width, children }) => (
  <div
    style={{
      width,
      borderRadius: 18,
      overflow: "hidden",
      border: `1px solid ${C.border}`,
      boxShadow: "0 40px 120px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)",
      backgroundColor: "#0F0F1E",
    }}
  >
    <div style={{ height: 40, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", backgroundColor: "#16162a" }}>
      {["#F43F5E", "#F59E0B", "#10B981"].map((c) => (
        <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: c, opacity: 0.85 }} />
      ))}
      <div style={{ marginLeft: 18, flex: 1, height: 26, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.06)", color: C.muted, fontFamily: FONT, fontSize: 14, display: "flex", alignItems: "center", padding: "0 14px" }}>
        {url}
      </div>
    </div>
    {children}
  </div>
);
