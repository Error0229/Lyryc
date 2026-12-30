import { describe, expect, it } from "vitest";
import { defaultSettings } from "./schema";
import { mergeSettings, newStyleName } from "./settings";

describe("mergeSettings (loading lyryc-settings)", () => {
  it("gives settings saved before extraSources existed the default: off", () => {
    const { extraSources: _, ...saved } = { ...defaultSettings, theme: "dark" as const, wordHighlight: false };
    const s = mergeSettings(saved);
    expect(s.extraSources).toBe(false);
    expect(s.theme).toBe("dark");
    expect(s.wordHighlight).toBe(false);
  });

  it("keeps the user's choice once saved", () => {
    expect(mergeSettings({ ...defaultSettings, extraSources: true }).extraSources).toBe(true);
  });

  it("is off for a fresh install", () => {
    expect(mergeSettings(undefined).extraSources).toBe(false);
  });

  it("gives settings saved before word-level timing existed the default: off", () => {
    const { prealign: _, ...saved } = { ...defaultSettings, extraSources: true };
    const s = mergeSettings(saved);
    expect(s.prealign).toBe(false);
    expect(s.extraSources).toBe(true);
    expect(mergeSettings(undefined).prealign).toBe(false);
    expect(mergeSettings({ ...defaultSettings, prealign: true }).prealign).toBe(true);
  });

  it("gives settings saved before the lookahead existed the default: on", () => {
    const { lookahead: _, ...saved } = { ...defaultSettings, prealign: true };
    expect(mergeSettings(saved).lookahead).toBe(true);
    expect(mergeSettings({ ...defaultSettings, lookahead: false }).lookahead).toBe(false);
  });

  it("gives translation prefs saved before the language filter existed: translate all", () => {
    const { filter: _, ...translation } = { ...defaultSettings.translation, targetLanguage: "zh-tw" };
    const s = mergeSettings({ ...defaultSettings, translation });
    expect(s.translation.filter).toEqual({ mode: "all", languages: [] });
    expect(s.translation.targetLanguage).toBe("zh-tw");
  });
});

describe("styles saved before an option existed", () => {
  it("get its default, in the current style and in My styles", () => {
    const { outline: _, backdrop, ...lyric } = defaultSettings.lyric;
    const { fade: __, ...older } = { ...backdrop, kind: "bar" as const };
    const old = { ...lyric, fontSize: 3, backdrop: older };
    const s = mergeSettings({ lyric: old, myStyles: [{ id: "a", name: "A", lyric: old }] });
    for (const l of [s.lyric, s.myStyles[0].lyric]) {
      expect(l).toEqual({ ...defaultSettings.lyric, fontSize: 3, backdrop: { ...defaultSettings.lyric.backdrop, kind: "bar" } });
    }
  });
});

describe("newStyleName", () => {
  it("takes the first number that is free", () => {
    const named = (name: string) => ({ id: name, name, lyric: defaultSettings.lyric });
    expect(newStyleName([])).toBe("My style 1");
    expect(newStyleName([named("My style 1"), named("Neon night"), named("My style 3")])).toBe("My style 2");
  });
});
