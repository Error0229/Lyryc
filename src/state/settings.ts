/**
 * Persisted user settings, shared by both windows through localStorage.
 * State is plain data; mutations are the small functions below.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { normalizeOffset, withTrackOffset } from "../lib/offset";
import { SETTINGS_KEY, SETTINGS_VERSION, seedFromLegacy } from "./migrate";
import { defaultLyric, defaultSettings, type FuriganaPrefs, type SavedStyle, type Backdrop, type LyricStyle, type Settings, type TranslationPrefs, type UiTheme } from "./schema";

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

const kv = storage();
if (kv) seedFromLegacy(kv);

const withLyricDefaults = (l: Partial<LyricStyle> | undefined, base: LyricStyle): LyricStyle => ({ ...base, ...l, backdrop: { ...base.backdrop, ...l?.backdrop } });

/** Section-wise merge so fields added later get their defaults. */
export function mergeSettings(saved: unknown, base: Settings = defaultSettings): Settings {
  const s = (saved ?? {}) as Partial<Settings>;
  return {
    ...base,
    ...s,
    lyric: withLyricDefaults(s.lyric, base.lyric),
    myStyles: (s.myStyles ?? base.myStyles).map((m) => ({ ...m, lyric: withLyricDefaults(m.lyric, defaultLyric) })),
    translation: { ...base.translation, ...s.translation },
    furigana: { ...base.furigana, ...s.furigana },
    sync: { ...base.sync, ...s.sync, trackOffsets: { ...s.sync?.trackOffsets } },
  };
}

/** "My style 1", or the first number not taken. */
export function newStyleName(taken: readonly SavedStyle[]): string {
  let n = 1;
  while (taken.some((s) => s.name === `My style ${n}`)) n++;
  return `My style ${n}`;
}

export const useSettings = create<Settings>()(
  persist(() => defaultSettings, {
    name: SETTINGS_KEY,
    version: SETTINGS_VERSION,
    merge: (saved, current) => mergeSettings(saved, current),
  }),
);

const set = useSettings.setState;

export const settings = {
  setTheme: (theme: UiTheme) => set({ theme }),
  setWordHighlight: (wordHighlight: boolean) => set({ wordHighlight }),
  setExtraSources: (extraSources: boolean) => set({ extraSources }),
  setIdentifyWithSearch: (identifyWithSearch: boolean) => set({ identifyWithSearch }),
  setPrealign: (prealign: boolean) => set({ prealign }),
  setLookahead: (lookahead: boolean) => set({ lookahead }),
  setLineLead: (lineLead: number) => set({ lineLead }),
  setNextLine: (nextLine: boolean) => set({ nextLine }),
  lyric: (p: Partial<LyricStyle>) => set((s) => ({ lyric: { ...s.lyric, ...p } })),
  backdrop: (p: Partial<Backdrop>) => set((s) => ({ lyric: { ...s.lyric, backdrop: { ...s.lyric.backdrop, ...p } } })),
  saveStyle: () => set((s) => ({ myStyles: [...s.myStyles, { id: crypto.randomUUID(), name: newStyleName(s.myStyles), lyric: s.lyric }] })),
  renameStyle: (id: string, name: string) => set((s) => ({ myStyles: s.myStyles.map((m) => (m.id === id ? { ...m, name } : m)) })),
  deleteStyle: (id: string) => set((s) => ({ myStyles: s.myStyles.filter((m) => m.id !== id) })),
  resetLyric: () => set({ lyric: defaultLyric }),
  translation: (p: Partial<TranslationPrefs>) => set((s) => ({ translation: { ...s.translation, ...p } })),
  furigana: (p: Partial<FuriganaPrefs>) => set((s) => ({ furigana: { ...s.furigana, ...p } })),
  setGlobalOffset: (v: number) => set((s) => ({ sync: { ...s.sync, globalOffset: normalizeOffset(v) } })),
  setTrackOffset: (key: string, v: number) =>
    set((s) => ({ sync: { ...s.sync, trackOffsets: withTrackOffset(s.sync.trackOffsets, key, v) } })),
  clearOffsets: () => set({ sync: { globalOffset: 0, trackOffsets: {} } }),
  /** Everything but the styles the user made. */
  resetAll: () => set((s) => ({ ...defaultSettings, myStyles: s.myStyles })),
};

// The other window wrote; pull its state in.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === SETTINGS_KEY) void useSettings.persist.rehydrate();
  });
}
