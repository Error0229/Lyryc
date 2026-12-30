/**
 * Settings → CSS custom properties for the lyric stage. Pure, so the overlay
 * and the settings preview render identically and it can be unit tested.
 */
import type { CSSProperties } from "react";
import type { FuriganaPrefs, LyricStyle, TranslationPrefs } from "../state/schema";
import { withAlpha } from "../lib/color";
import { rowsEm, type Rows } from "./rows";

export interface StageOptions {
  lyric: LyricStyle;
  translation: TranslationPrefs;
  furigana: FuriganaPrefs;
  /** The rows the song reserves (see rows.ts): the stage is always this tall. */
  rows: Rows;
}

const ORIGIN = { left: "left", center: "center", right: "right" } as const;

/** A shadow's near and far halves: one alone looks thin at the glyph's edge or stops short. */
function soft(color: string, blur: number, strength: number, y = 0): string[] {
  const near = Math.max(blur > 0 ? 1 : 0, Math.round(blur / 4));
  return [`0 ${y}px ${near}px ${withAlpha(color, strength * 0.875)}`, `0 ${y}px ${blur}px ${withAlpha(color, strength)}`];
}

const RING = 16;
/** An outline as a ring of hard shadows: round corners (a text stroke's are spiky), and it scales with each row's size (em). */
function ring(color: string, width: number): string[] {
  return Array.from({ length: RING }, (_, i) => {
    const a = (i / RING) * 2 * Math.PI;
    return `${(Math.cos(a) * width).toFixed(4)}em ${(Math.sin(a) * width).toFixed(4)}em 0 ${color}`;
  });
}

/** What every row casts under its glyphs: the outline, then the shadow. */
export function textShadow(l: LyricStyle): string {
  const layers = [...(l.outline ? ring(l.outlineColor, l.outlineWidth) : []), ...(l.shadow ? soft(l.shadowColor, l.shadowBlur, l.shadowStrength, l.shadowOffset) : [])];
  return layers.join(", ") || "none";
}

/** How far the halo reaches past the strip's top and bottom, in multiples of its softness. */
const HALO_REACH = 2.5;

/** A mask from clear to opaque over `from`, and back over `to`: eased, since a straight ramp shows where it starts and stops. */
function feather(direction: string, from: string, to: string): string {
  const stops = Array.from({ length: 9 }, (_, i) => i / 8).map((x) => ({ x, alpha: `rgb(0 0 0 / ${(x * x * (3 - 2 * x)).toFixed(3)})` }));
  const rise = stops.map(({ x, alpha }) => `${alpha} calc(${from} * ${x})`);
  const fall = [...stops].reverse().map(({ x, alpha }) => `${alpha} calc(100% - ${to} * ${x})`);
  return `linear-gradient(${direction}, ${[...rise, ...fall].join(", ")})`;
}

/** The halo's fade at the strip's left and right ends: long, but short where aligned words start. */
const NEAR = "var(--strip-x) * 1.5";
const HALO_ENDS: Record<LyricStyle["align"], [string, string]> = { left: [NEAR, "40%"], center: ["28%", "28%"], right: ["40%", NEAR] };

/** The backdrop's variables, and the strip's side padding that leaves it room inside the window. */
function backdropVars({ backdrop: b, padding, align }: LyricStyle): Record<string, string | number> {
  const fill = withAlpha(b.color, b.opacity);
  const padX = padding * 2 + 8;
  const reach = b.softness * HALO_REACH;
  const side = { none: 24, bar: Math.max(24, padX), box: padX, halo: padX + reach }[b.kind];
  return {
    "--pad": `${padding}px`,
    "--pad-x": `${padX}px`,
    "--strip-x": `${side}px`,
    "--bd-fill": b.gradient ? `linear-gradient(135deg, ${fill}, ${withAlpha(b.color2, b.opacity)})` : fill,
    "--halo-reach": `${reach}px`,
    // Half the fade lies inside the strip, but it never passes the middle.
    "--halo-mask": `${feather("to right", ...HALO_ENDS[align])}, ${feather("to bottom", "min(50%, var(--halo-reach) * 2)", "min(50%, var(--halo-reach) * 2)")}`,
    "--bd-radius": `${b.radius}px`,
    "--bd-fade": `${b.fade * 100}%`,
    "--bd-border": `${b.borderWidth}px`,
    "--bd-border-color": b.borderColor,
  };
}

/** The style's switches that lyric.css reads as attributes of the stage. */
export function stageData(lyric: LyricStyle, furigana: FuriganaPrefs) {
  return {
    "data-sweep": lyric.sweep,
    "data-word": lyric.wordMotion,
    "data-gradient": lyric.gradient || undefined,
    "data-ruby": furigana.mode === "under" ? "under" : undefined,
  };
}

/** A language's own font ahead of the main one (`fontVar` reads it), for each language that has one. */
function languageFonts(lyric: LyricStyle): Record<string, string> {
  return Object.fromEntries(Object.entries(lyric.fonts).map(([code, font]) => [`--lyric-font-${code}`, `${font}, ${lyric.fontFamily}`]));
}

export function stageVars({ lyric, translation, furigana, rows }: StageOptions): CSSProperties {
  const lh = lyric.lineHeight;

  return {
    ...languageFonts(lyric),
    "--lyric-font": lyric.fontFamily,
    "--lyric-size": `${lyric.fontSize}rem`,
    "--lyric-weight": lyric.fontWeight,
    "--lyric-style": lyric.italic ? "italic" : "normal",
    "--lyric-case": lyric.casing,
    "--lyric-lh": lh,
    "--lyric-ls": `${lyric.letterSpacing}em`,
    "--lyric-align": lyric.align,
    "--lyric-origin": ORIGIN[lyric.align],
    "--lyric-text": lyric.textColor,
    "--lyric-active": lyric.activeColor,
    "--lyric-sung": lyric.sungColor,
    "--lyric-upcoming": lyric.upcomingColor,
    "--lyric-gradient": lyric.gradient ? lyric.gradientColor : "transparent",
    "--lyric-shadow": textShadow(lyric),
    "--lyric-glow": lyric.glow ? soft(lyric.glowColor, lyric.glowSize, lyric.glowStrength).join(", ") : "none",
    ...backdropVars(lyric),
    "--tr-scale": translation.scale,
    "--tr-color": translation.color,
    "--tr-opacity": translation.opacity,
    "--rt-scale": `${furigana.scale}em`,
    "--rt-color": furigana.color,
    "--rt-opacity": furigana.opacity,
    "--stage-min": `${rowsEm(rows, lh, furigana.scale, translation.scale)}em`,
  } as CSSProperties;
}
