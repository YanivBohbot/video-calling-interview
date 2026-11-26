import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "../components/Background";
import { C, FONT, LAYER, MONO } from "../theme";
import { rise } from "./TitleCards";

type Node = { label: string; sub?: string };
type Layer = { title: string; color: string; nodes: Node[] };

// The spec's scene 3, layer by layer.
const LAYERS: Layer[] = [
  {
    title: "Interface",
    color: LAYER.interface,
    nodes: [
      { label: "React 19 + Vite", sub: "TypeScript" },
      { label: "Monaco editor", sub: "live, shared" },
      { label: "tldraw", sub: "whiteboard" },
      { label: "Stream", sub: "video call" },
      { label: "LiveAvatar SDK", sub: "the avatar" },
    ],
  },
  {
    title: "Realtime & API",
    color: LAYER.api,
    nodes: [
      { label: "Express 5", sub: "layered, zod" },
      { label: "Socket.io", sub: "rooms, live code" },
      { label: "Clerk auth", sub: "interviewer · demo · invite" },
    ],
  },
  {
    title: "AI",
    color: LAYER.ai,
    nodes: [
      { label: "Interviewer agent", sub: "LangChain createAgent" },
      { label: "Coach agent", sub: "structured report" },
      { label: "Question generator", sub: "LangGraph workflow" },
      { label: "Middleware", sub: "limits · fallback · forceToolFirst" },
      { label: "OpenAI models", sub: "incl. vision" },
    ],
  },
  {
    title: "Data",
    color: LAYER.data,
    nodes: [
      { label: "PostgreSQL", sub: "Prisma" },
      { label: "PostgresSaver", sub: "LangGraph checkpointer" },
    ],
  },
  {
    title: "Integrations",
    color: LAYER.integrations,
    nodes: [
      { label: "LiveAvatar", sub: "voice + face" },
      { label: "Piston", sub: "code runner, Docker" },
      { label: "LeetCode GraphQL", sub: "question sources" },
    ],
  },
];

export const Architecture: React.FC<{ portrait?: boolean }> = ({ portrait = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = portrait ? 0.82 : 1;
  return (
    <AbsoluteFill>
      <Background />
      <AbsoluteFill style={{ fontFamily: FONT, padding: portrait ? "90px 50px" : "70px 110px", justifyContent: "center" }}>
        <div style={{ opacity: rise(t, 0.1), color: C.brandSoft, fontFamily: MONO, fontSize: 26 * s, fontWeight: 700, letterSpacing: 4, marginBottom: 30 * s }}>
          ARCHITECTURE
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 * s }}>
          {LAYERS.map((layer, li) => {
            const o = rise(t, 0.4 + li * 0.45);
            return (
              <div key={layer.title} style={{ opacity: o, translate: `0px ${(1 - o) * 18}px`, display: "flex", flexDirection: portrait ? "column" : "row", gap: 16 * s, alignItems: portrait ? "flex-start" : "center" }}>
                <div style={{ width: portrait ? "auto" : 230, color: layer.color, fontFamily: MONO, fontSize: 24 * s, fontWeight: 700 }}>{layer.title}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12 * s, flex: 1 }}>
                  {layer.nodes.map((node) => (
                    <div
                      key={node.label}
                      style={{ border: `1.5px solid ${layer.color}55`, background: C.panel, borderRadius: 14, padding: `${12 * s}px ${18 * s}px`, minWidth: 170 * s }}
                    >
                      <div style={{ color: C.text, fontSize: 24 * s, fontWeight: 700 }}>{node.label}</div>
                      {node.sub && <div style={{ color: C.muted, fontSize: 18 * s, marginTop: 4 }}>{node.sub}</div>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
