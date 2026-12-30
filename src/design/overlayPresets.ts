/**
 * Overlay style presets. They set colours, effects and the backdrop, never
 * typography or motion, so applying one keeps the user's font, size and feel.
 */
import { defaultLyric, type Backdrop, type LyricStyle } from "../state/schema";

type Kept = "fontFamily" | "fonts" | "fontSize" | "fontWeight" | "lineHeight" | "letterSpacing" | "align" | "italic" | "casing" | "padding" | "sweep" | "wordMotion" | "lineMotion";
export type PresetStyle = Omit<LyricStyle, Kept>;

export interface OverlayPreset {
  id: string;
  name: string;
  style: PresetStyle;
}

const { fontFamily: _f, fonts: _fs, fontSize: _s, fontWeight: _w, lineHeight: _lh, letterSpacing: _ls, align: _a, italic: _i, casing: _c, padding: _p, sweep: _sw, wordMotion: _wm, lineMotion: _lm, ...base } = defaultLyric;

const preset = (id: string, name: string, style: Partial<Omit<PresetStyle, "backdrop">>, backdrop: Partial<Backdrop>): OverlayPreset => ({
  id,
  name,
  style: { ...base, ...style, backdrop: { ...base.backdrop, ...backdrop } },
});

const ink = (color: string) => ({ textColor: color, activeColor: color, sungColor: color, upcomingColor: `${color}66` });

export const overlayPresets: OverlayPreset[] = [
  // The default: a soft halo keeps white words readable on any desktop.
  preset("halo", "Halo", {}, {}),
  preset("clean", "Clean", { shadowStrength: 0.65 }, { kind: "none" }),
  preset("outline", "Outline", { upcomingColor: "#ffffffa6", outline: true, outlineColor: "#101218", outlineWidth: 0.07, shadowBlur: 6, shadowStrength: 0.4, shadowOffset: 2 }, { kind: "none" }),
  preset("karaoke", "Karaoke", { activeColor: "#ffd166", sungColor: "#ffe7a8", upcomingColor: "#ffffffcc", outline: true, outlineColor: "#1b2a6b", outlineWidth: 0.07, shadow: false }, { kind: "none" }),
  preset("neon", "Neon", { activeColor: "#ffffff", sungColor: "#ffd6f3", upcomingColor: "#ff9be980", glow: true, glowColor: "#ff2bc2", glowSize: 22, glowStrength: 0.9, shadow: false }, { color: "#14051f", opacity: 0.7 }),
  preset("sunset", "Sunset", { gradient: true, gradientColor: "#ff7a59", activeColor: "#fff1c9", sungColor: "#ffe3a3", textColor: "#fff1c9", upcomingColor: "#ffffff8c" }, { color: "#2b0f1f", opacity: 0.6 }),
  preset("caption", "Caption", { shadow: false }, { kind: "box", color: "#0b0d11", opacity: 0.78, radius: 10 }),
  preset("night", "Night", { shadow: false, activeColor: "#ffffff", sungColor: "#cfe0ff", upcomingColor: "#cfe0ff66" }, { kind: "bar", color: "#0f172a", color2: "#3b1d6e", gradient: true, opacity: 0.86, radius: 18, borderWidth: 1, borderColor: "#ffffff24" }),
  preset("ribbon", "Ribbon", { shadowStrength: 0.35 }, { kind: "bar", color: "#0b0d11", opacity: 0.7, radius: 0, fade: 0.3 }),
  preset("paper", "Paper", { ...ink("#17191e"), shadow: false }, { kind: "box", color: "#f6f5f1", opacity: 0.94, radius: 12, borderWidth: 1, borderColor: "#17191e1f" }),
];

/** The same values, whatever order they were saved in. */
const same = (a: unknown, b: unknown): boolean =>
  a && b && typeof a === "object" && typeof b === "object"
    ? Object.keys({ ...a, ...b }).every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
    : a === b;

export function matchPreset(style: LyricStyle): string | null {
  const keys = Object.keys(base) as Array<keyof PresetStyle>;
  return overlayPresets.find((p) => keys.every((k) => same(p.style[k], style[k])))?.id ?? null;
}

export const sameStyle = (a: LyricStyle, b: LyricStyle): boolean => same(a, b);
