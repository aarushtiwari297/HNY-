/**
 * Shared dark botanical themes, flower geometry, and easing curves
 * used by both the interactive SVG/GSAP website and the Canvas/MediaRecorder video exporter.
 */
import type { BotanicalThemeId } from "@/types/greeting";

export const DEFAULT_GREETING_MESSAGE =
  "May this year bring you happiness, beautiful surprises and countless reasons to smile.";

export const CREATOR_WELCOME = {
  title: "Happy New Year 2027!",
  message:
    "Wishing you a year filled with happiness, laughter, beautiful surprises and countless reasons to smile.",
  inviteHeading: "Now, create a little surprise of your own!",
  inviteCta: "Create Your Personalised Greeting",
} as const;

export interface ThemePalette {
  id: BotanicalThemeId;
  name: string;
  tagline: string;
  bgDeep: string;
  bgMid: string;
  bgGlow: string;
  ivory: string;
  muted: string;
  accent: string;
  accentLight: string;
  accentDeep: string;
  roseMuted: string;
  particleRgb: string;
  petalOuter: readonly [string, string, string, string];
  petalMid: readonly [string, string, string, string];
  petalInner: readonly [string, string, string, string];
}

export const THEME_PALETTES: Record<BotanicalThemeId, ThemePalette> = {
  "midnight-bloom": {
    id: "midnight-bloom",
    name: "Midnight Bloom",
    tagline: "Midnight navy & rose-gold",
    bgDeep: "#07080f",
    bgMid: "#0d0e1b",
    bgGlow: "#1a162d",
    ivory: "#f6efe8",
    muted: "#b8adc2",
    accent: "#dfb97a",
    accentLight: "#fff3df",
    accentDeep: "#b98947",
    roseMuted: "#dba3b4",
    particleRgb: "235, 200, 140",
    petalOuter: ["#6b4769", "#b97d9b", "#eac0ce", "#fbe8ee"],
    petalMid: ["#8a4e69", "#d78fa3", "#f6cabd", "#fff2ec"],
    petalInner: ["#b36e7a", "#eba8a5", "#fce0cc", "#fffbf5"],
  },
  "lavender-dreams": {
    id: "lavender-dreams",
    name: "Lavender Dreams",
    tagline: "Twilight violet & pearl lilac",
    bgDeep: "#090713",
    bgMid: "#130f26",
    bgGlow: "#251c42",
    ivory: "#f4effa",
    muted: "#c3b6d9",
    accent: "#cbb3ea",
    accentLight: "#f6eeff",
    accentDeep: "#8d71b8",
    roseMuted: "#dcb8e8",
    particleRgb: "212, 188, 244",
    petalOuter: ["#4a3b73", "#8369b5", "#bfa8e4", "#efe6fc"],
    petalMid: ["#654a91", "#a284cf", "#d7c3f2", "#f8f2ff"],
    petalInner: ["#8563ad", "#be9fe3", "#e8d7fa", "#fcfaff"],
  },
  "enchanted-garden": {
    id: "enchanted-garden",
    name: "Enchanted Garden",
    tagline: "Deep forest & soft coral",
    bgDeep: "#060d0b",
    bgMid: "#0c1915",
    bgGlow: "#162b24",
    ivory: "#f2f6f2",
    muted: "#adc4b8",
    accent: "#9ec8a7",
    accentLight: "#eef9f0",
    accentDeep: "#638f6d",
    roseMuted: "#eab5a8",
    particleRgb: "184, 224, 192",
    petalOuter: ["#5f4352", "#b37988", "#e8b4bc", "#fce7ea"],
    petalMid: ["#7d4c56", "#d48d94", "#f5c4bc", "#fff0ed"],
    petalInner: ["#a6686b", "#e8a89f", "#fbdad0", "#fff9f7"],
  },
  "golden-wishes": {
    id: "golden-wishes",
    name: "Golden Wishes",
    tagline: "Obsidian & warm champagne",
    bgDeep: "#0c0906",
    bgMid: "#17120c",
    bgGlow: "#2b2014",
    ivory: "#fbf4ea",
    muted: "#cbbba6",
    accent: "#f0c775",
    accentLight: "#fff7e2",
    accentDeep: "#b88232",
    roseMuted: "#f2c19b",
    particleRgb: "245, 206, 130",
    petalOuter: ["#784f32", "#c48a57", "#ecc491", "#fcf0db"],
    petalMid: ["#966138", "#de9f68", "#f7d4a8", "#fff6e8"],
    petalInner: ["#b87a46", "#edb882", "#fce3bf", "#fffaf0"],
  },
};

export const BOTANICAL_COLORS = {
  stemBase: "#354c3d",
  stemMid: "#587a61",
  stemTip: "#7ca383",
};

export const OUTER_PETAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;
export const MID_PETAL_ANGLES = [30, 90, 150, 210, 270, 330] as const;
export const INNER_PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

export function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return 0;
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const p = 1 - clamp(t);
  return 1 - p * p * p;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
