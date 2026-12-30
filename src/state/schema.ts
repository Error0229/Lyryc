/** Persisted settings shape (localStorage `lyryc-settings`, version 1). */

export type UiTheme = "system" | "light" | "dark";
export type FontWeight = 300 | 400 | 500 | 600 | 700 | 800 | 900;
export type TextAlign = "left" | "center" | "right";
export type Casing = "none" | "uppercase" | "lowercase";
/** What is behind the words: a soft shade along the strip, a box as wide as the line, or a bar across the strip. */
export type BackdropKind = "none" | "halo" | "box" | "bar";
/** How the highlight crosses a word: left to right, or the whole word at once. */
export type Sweep = "smooth" | "word";
export type WordMotion = "none" | "lift" | "pop";
/** How a new line comes in ("Show the next line" scrolls instead). */
export type LineMotion = "rise" | "fade" | "slide" | "zoom" | "focus" | "cut";
export type TranslationDisplay = "bilingual" | "translated" | "side-by-side";
export type TranslationStyle = "natural" | "literal" | "poetic" | "rhyming" | "custom";
export type FuriganaMode = "over" | "under" | "replace";

export interface Backdrop {
  kind: BackdropKind;
  color: string;
  opacity: number; // 0..1
  /** Runs into `color2` towards the bottom right. */
  gradient: boolean;
  color2: string;
  /** Halo: how softly it fades above and below, px. Up to 24: its reach (2.5 x) must fit the window's room (rows.ts ROOM_PX). */
  softness: number;
  radius: number; // px (box, bar)
  /** Bar: the share of its width that fades out at each end, 0..0.5. */
  fade: number;
  borderWidth: number; // px (box, bar)
  borderColor: string;
}

export interface LyricStyle {
  /** A CSS font-family list; the picker writes one installed family, quoted (`"Yu Gothic UI"`). */
  fontFamily: string;
  /**
   * Fonts of their own for some languages (lib/fonts.ts FONT_LANGUAGES, by
   * language family: "ja", "zh-tw", ...): for lines in that language and
   * translations into it, ahead of `fontFamily`. Absent: `fontFamily`.
   */
  fonts: Record<string, string>;
  fontSize: number; // rem
  fontWeight: FontWeight;
  lineHeight: number;
  letterSpacing: number; // em
  align: TextAlign;
  italic: boolean;
  casing: Casing;
  /** Room between the words and the strip's top and bottom (twice that at the sides), px. */
  padding: number;
  textColor: string; // plain mode / untimed lines
  activeColor: string; // the sweep
  sungColor: string; // words already sung
  upcomingColor: string; // words not yet sung
  /** Lit words run into `gradientColor` towards the bottom. */
  gradient: boolean;
  gradientColor: string;
  outline: boolean;
  outlineColor: string;
  outlineWidth: number; // em
  shadow: boolean;
  shadowColor: string;
  shadowBlur: number; // px
  shadowStrength: number; // 0..1
  /** How far below the words it falls, px. */
  shadowOffset: number;
  glow: boolean;
  glowColor: string;
  glowSize: number; // px
  glowStrength: number; // 0..1
  backdrop: Backdrop;
  sweep: Sweep;
  wordMotion: WordMotion;
  lineMotion: LineMotion;
}

/** A whole style the user saved under a name. */
export interface SavedStyle {
  id: string;
  name: string;
  lyric: LyricStyle;
}

/** Which songs get translated, by lyric language. "all" ignores `languages`. */
export type LanguageFilterMode = "all" | "only" | "except";
export interface LanguageFilter {
  mode: LanguageFilterMode;
  languages: string[]; // language codes, e.g. "ja", "zh-tw"
}

export interface TranslationPrefs {
  enabled: boolean;
  sourceLanguage: string;
  targetLanguage: string;
  style: TranslationStyle;
  customPrompt: string;
  preserveRhyme: boolean;
  preserveMeaning: boolean;
  maintainStructure: boolean;
  display: TranslationDisplay;
  scale: number; // relative to lyric size
  color: string;
  opacity: number; // 0..1
  filter: LanguageFilter;
}

export interface FuriganaPrefs {
  enabled: boolean;
  mode: FuriganaMode;
  scale: number; // relative to lyric size
  opacity: number; // 0..1
  color: string;
}

export interface SyncPrefs {
  globalOffset: number;
  trackOffsets: Record<string, number>;
}

export interface Settings {
  theme: UiTheme;
  wordHighlight: boolean;
  /** Ask QQ Music / NetEase / Kugou for timing LRCLIB lacks. Opt-in: unofficial endpoints. */
  extraSources: boolean;
  /** When no source finds a song, let the AI provider search the web to identify it. Opt-in: paid. */
  identifyWithSearch: boolean;
  /**
   * Word-level timing for YouTube Music: downloads each queued song's audio
   * with yt-dlp and aligns the lyrics locally. Opt-in, experimental.
   */
  prealign: boolean;
  /**
   * Look up the YouTube Music queue's next songs while this one plays, so
   * their lyrics are ready when they start. Never uses paid web search.
   */
  lookahead: boolean;
  /** A dim, smaller row with the next line under the current one. */
  nextLine: boolean;
  /** Once a line has been sung, the next one shows up to this many seconds before it starts. 0: when it starts. */
  lineLead: number;
  lyric: LyricStyle;
  myStyles: SavedStyle[];
  translation: TranslationPrefs;
  furigana: FuriganaPrefs;
  sync: SyncPrefs;
}

export const defaultLyric: LyricStyle = {
  fontFamily: "Inter, system-ui, sans-serif",
  fonts: {},
  fontSize: 1.5,
  fontWeight: 500,
  lineHeight: 1.4,
  letterSpacing: 0,
  align: "center",
  italic: false,
  casing: "none",
  padding: 8,
  textColor: "#ffffff",
  activeColor: "#ffffff",
  sungColor: "#ffffff",
  upcomingColor: "#ffffff73",
  gradient: false,
  gradientColor: "#8fb0ff",
  outline: false,
  outlineColor: "#000000",
  outlineWidth: 0.05,
  shadow: true,
  shadowColor: "#000000",
  shadowBlur: 12,
  shadowStrength: 0.5,
  shadowOffset: 0,
  glow: false,
  glowColor: "#ffffff",
  glowSize: 18,
  glowStrength: 0.7,
  backdrop: {
    kind: "halo",
    color: "#000000",
    opacity: 0.55,
    gradient: false,
    color2: "#1e3a8a",
    softness: 16,
    radius: 14,
    fade: 0,
    borderWidth: 0,
    borderColor: "#ffffff33",
  },
  sweep: "smooth",
  wordMotion: "none",
  lineMotion: "rise",
};

export const defaultSettings: Settings = {
  theme: "system",
  wordHighlight: true,
  extraSources: false,
  identifyWithSearch: false,
  prealign: false,
  lookahead: true,
  nextLine: false,
  lineLead: 2,
  lyric: defaultLyric,
  myStyles: [],
  translation: {
    enabled: false,
    sourceLanguage: "auto",
    targetLanguage: "en",
    style: "natural",
    customPrompt: "",
    preserveRhyme: true,
    preserveMeaning: true,
    maintainStructure: true,
    display: "bilingual",
    scale: 0.6,
    color: "#dbe4ff",
    opacity: 0.9,
    filter: { mode: "all", languages: [] },
  },
  furigana: {
    enabled: false,
    mode: "over",
    scale: 0.5,
    opacity: 0.85,
    color: "#ffffff",
  },
  sync: { globalOffset: 0, trackOffsets: {} },
};
