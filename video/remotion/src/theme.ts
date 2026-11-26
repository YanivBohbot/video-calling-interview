import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const inter = loadInter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "500", "700"], subsets: ["latin"] });

export const FONT = inter.fontFamily;
export const MONO = mono.fontFamily;

export const FPS = 30;

// Matches the product: near-black navy canvas and TalentIQ's violet brand.
export const C = {
  bg: "#070814",
  bg2: "#0E1024",
  panel: "rgba(255,255,255,0.04)",
  border: "rgba(148,163,184,0.18)",
  text: "#F1F5F9",
  muted: "#A1A1B5",
  dim: "#6B6B80",
  brand: "#7C3AED",
  brandSoft: "#C4B5FD",
  sky: "#38BDF8",
  green: "#10B981",
  amber: "#F59E0B",
  pink: "#F472B6",
  red: "#F43F5E",
};

// One color per architecture layer, reused by the subtitles' chapter tags.
export const LAYER = {
  interface: C.sky,
  api: C.green,
  ai: C.brandSoft,
  data: C.amber,
  integrations: C.pink,
};
