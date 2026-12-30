import { describe, expect, it } from "vitest";
import { lineKeys } from "../lib/lyrics";
import { matchPreset, overlayPresets } from "../design/overlayPresets";
import { defaultSettings, type Backdrop } from "../state/schema";
import { lineModel, type ModelInput } from "./model";
import { NO_ROWS, ROOM_PX } from "./rows";
import { stageVars, textShadow } from "./style";

const lines = [
  { time: 1, text: "Hello world", words: [{ time: 1, text: "Hello", duration: 0.5 }, { time: 2, text: "world", duration: 0.5 }] },
  { time: 4, text: "" },
  { time: 6, text: "駅で待つ" },
];

const input = (over: Partial<ModelInput> = {}): ModelInput => ({
  lines,
  keys: lineKeys(lines),
  index: 0,
  wordHighlight: true,
  translations: null,
  display: "bilingual",
  furigana: null,
  language: "en",
  target: "es",
  ...over,
});

describe("lineModel", () => {
  it("is null before the first line", () => {
    expect(lineModel(input({ index: -1 }))).toBeNull();
  });

  it("uses word timing only when highlighting is on", () => {
    expect(lineModel(input())!.tokens).toHaveLength(3);
    expect(lineModel(input({ wordHighlight: false }))!.tokens).toHaveLength(1);
  });

  it("names each row's language: the line's script, the translation's target", () => {
    expect(lineModel(input({ index: 0 }))).toMatchObject({ lang: "und", subLang: "es" });
    expect(lineModel(input({ index: 2, language: "ja" }))!.lang).toBe("ja");
    expect(lineModel(input({ index: 2, language: "zh-tw" }))!.lang).toBe("ja"); // kana says so, whatever the song
    expect(lineModel(input({ index: 1, language: "ja" }))!.nextLang).toBe("ja");
    const translations = { "hello world": "Hola mundo" };
    expect(lineModel(input({ translations, display: "translated" }))).toMatchObject({ lang: "es", sub: null });
  });

  it("shows ♪ for instrumental lines", () => {
    expect(lineModel(input({ index: 1 }))!.tokens[0].text).toBe("♪");
  });

  it("attaches the translation by text, or swaps it in for translation-only", () => {
    const translations = { "hello world": "Hola mundo" };
    expect(lineModel(input({ translations }))!.sub).toBe("Hola mundo");
    const only = lineModel(input({ translations, display: "translated" }))!;
    expect(only.sub).toBeNull();
    expect(only.tokens.map((t) => t.text).join("")).toBe("Hola mundo");
  });

  it("applies furigana spans for the line text", () => {
    const furigana = { 駅で待つ: [{ text: "駅", reading: "えき" }, { text: "で" }, { text: "待", reading: "ま" }, { text: "つ" }] };
    const m = lineModel(input({ index: 2, furigana }))!;
    expect(m.tokens.map((t) => t.reading ?? null)).toEqual(["えき", null, "ま", null]);
  });
});

describe("stageVars", () => {
  const base = { lyric: defaultSettings.lyric, translation: defaultSettings.translation, furigana: defaultSettings.furigana, rows: NO_ROWS };

  it("makes the stage as tall as the song's rows, whatever is showing", () => {
    const min = (rows: typeof NO_ROWS) => parseFloat(String(stageVars({ ...base, rows })["--stage-min" as never]));
    const plain = min(NO_ROWS);
    expect(plain).toBeCloseTo(defaultSettings.lyric.lineHeight);
    expect(min({ ...NO_ROWS, furigana: true })).toBeGreaterThan(plain);
    expect(min({ ...NO_ROWS, translation: true })).toBeGreaterThan(plain);
    expect(min({ ...NO_ROWS, next: true })).toBeGreaterThan(plain);
  });

  it("gives the backdrop its opacity, and its second colour the same", () => {
    const fill = (b: Partial<Backdrop>) => stageVars({ ...base, lyric: { ...base.lyric, backdrop: { ...base.lyric.backdrop, color: "#000000", opacity: 0.5, ...b } } })["--bd-fill" as never];
    expect(fill({})).toBe("#00000080");
    expect(fill({ gradient: true, color2: "#ff0000" })).toBe("linear-gradient(135deg, #00000080, #ff000080)");
  });

  it("keeps the softest halo inside the window's room, on every side", () => {
    const lyric = { ...base.lyric, padding: 0, backdrop: { ...base.lyric.backdrop, kind: "halo" as const, softness: 24 } };
    const vars = stageVars({ ...base, lyric }) as Record<string, string>;
    const reach = 2.5 * 24;
    expect(reach).toBeLessThanOrEqual(ROOM_PX);
    // At the sides the words stop short of the edge by the halo's own padding and reach.
    expect(parseFloat(vars["--strip-x"])).toBeGreaterThanOrEqual(parseFloat(vars["--pad-x"]) + reach);
  });

  it("casts the outline and the shadow together, or nothing", () => {
    const l = { ...base.lyric, outline: false, shadow: false };
    expect(textShadow(l)).toBe("none");
    expect(textShadow({ ...l, shadow: true, shadowBlur: 16, shadowOffset: 3 })).toContain("0 3px 16px");
    const both = textShadow({ ...l, outline: true, outlineColor: "#112233", outlineWidth: 0.1, shadow: true });
    expect(both.startsWith("0.1000em 0.0000em 0 #112233")).toBe(true);
  });
});

describe("presets", () => {
  it("are recognised once applied, and keep the user's type and motion", () => {
    const mine = { ...defaultSettings.lyric, fontSize: 3, wordMotion: "pop" as const };
    for (const p of overlayPresets) {
      const style = { ...mine, ...p.style };
      expect(matchPreset(style)).toBe(p.id);
      expect(style).toMatchObject({ fontSize: 3, wordMotion: "pop" });
    }
  });

  it("include the default look", () => {
    expect(matchPreset(defaultSettings.lyric)).toBe("halo");
  });
});
