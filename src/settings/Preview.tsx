/**
 * Live overlay preview: the real LineView and stage variables, driven by a
 * small looping clock instead of the playhead.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { UNKNOWN } from "../lib/language";
import { tokenize } from "../lib/timeline";
import type { LyricLine, Span } from "../lib/types";
import { LineView } from "../overlay/Line";
import { useSettings } from "../state/settings";
import { SampleStrip } from "./StyleSample";

/** `lang` / `trLang`: the line's and its translation's language families (fonts by language). */
const samples: Record<"en" | "ja", { line: LyricLine; spans?: Span[]; translation: string; lang: string; trLang: string }> = {
  en: {
    lang: UNKNOWN,
    trLang: "es",
    line: {
      time: 0,
      duration: 4,
      text: "Hold the light a little longer",
      words: ["Hold", "the", "light", "a", "little", "longer"].map((text, i) => ({ time: 0.3 + i * 0.55, duration: 0.5, text })),
    },
    translation: "Sostén la luz un poco más",
  },
  ja: {
    lang: "ja",
    trLang: UNKNOWN,
    line: {
      time: 0,
      duration: 4,
      text: "夜明けの駅で君を待つ",
      words: ["夜明けの", "駅で", "君を", "待つ"].map((text, i) => ({ time: 0.3 + i * 0.8, duration: 0.75, text })),
    },
    spans: [
      { text: "夜明", reading: "よあ" },
      { text: "けの" },
      { text: "駅", reading: "えき" },
      { text: "で" },
      { text: "君", reading: "きみ" },
      { text: "を" },
      { text: "待", reading: "ま" },
      { text: "つ" },
    ],
    translation: "Waiting for you at the station at dawn",
  },
};

/** What the strip may sit on: a style that reads on one can vanish on another. */
const DESKTOPS = {
  dark: { css: "radial-gradient(circle at 20% 20%, #3a3f4a, transparent 55%), radial-gradient(circle at 85% 80%, #2c3340, transparent 50%), #1f2228" },
  light: { css: "linear-gradient(120deg, #eef1f5, #cfd8e3)" },
  colourful: { css: "radial-gradient(circle at 15% 30%, #ffd166, transparent 45%), radial-gradient(circle at 60% 90%, #ef476f, transparent 50%), radial-gradient(circle at 90% 20%, #06d6a0, transparent 45%), #118ab2" },
};
type Desktop = keyof typeof DESKTOPS;

const LOOP_SECONDS = 4.6;

/** Loop --t over the sample line while mounted. */
function useLoop(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      ref.current?.style.setProperty("--t", (((now - start) / 1000) % LOOP_SECONDS).toFixed(3));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [ref]);
}

export function Preview({ sample = "en", forceTranslation = false }: { sample?: "en" | "ja"; forceTranslation?: boolean }) {
  const { lyric, translation, furigana, wordHighlight } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState<Desktop>("dark");
  useLoop(ref);

  const s = samples[sample];
  const showTranslation = translation.enabled || forceTranslation;
  const ruby = sample === "ja" && furigana.enabled;
  const translatedOnly = showTranslation && translation.display === "translated";
  const tokens = useMemo(
    () =>
      translatedOnly
        ? tokenize(s.translation, 0, 4)
        : tokenize(s.line.text, 0, 4, wordHighlight ? s.line.words : undefined, ruby ? s.spans : undefined),
    [s, translatedOnly, wordHighlight, ruby],
  );
  const rows = { furigana: ruby && furigana.mode !== "replace", translation: showTranslation && translation.display === "bilingual", next: false };

  // Docked to the top of the page while the settings below it scroll, so each
  // change shows next to the control that made it. The page colour behind it
  // hides the rows scrolling underneath.
  return (
    <div className="sticky top-0 z-10 -mx-2 -mt-2 bg-bg px-2 pt-2 pb-3">
      <div aria-label="Overlay preview" className="relative flex min-h-40 items-center overflow-hidden rounded-lg py-8 shadow-1 transition-colors" style={{ background: DESKTOPS[desktop].css }}>
        <SampleStrip lyric={{ ...lyric, fontSize: Math.min(lyric.fontSize, 2.25) }} translation={translation} furigana={furigana} rows={rows} stageRef={ref}>
          <LineView
            tokens={tokens}
            sub={showTranslation && !translatedOnly ? s.translation : null}
            plain={!wordHighlight}
            kana={furigana.mode === "replace"}
            display={translation.display}
            lang={translatedOnly ? s.trLang : s.lang}
            subLang={s.trLang}
          />
        </SampleStrip>
        <div role="group" aria-label="Preview over" className="absolute right-2 bottom-2 flex gap-1.5">
          {(Object.keys(DESKTOPS) as Desktop[]).map((d) => (
            <button
              key={d}
              type="button"
              aria-label={`Preview over a ${d} desktop`}
              aria-pressed={d === desktop}
              onClick={() => setDesktop(d)}
              style={{ background: DESKTOPS[d].css }}
              className="size-5 rounded-full shadow-1 ring-1 ring-white/50 outline-none focus-visible:ring-2 focus-visible:ring-focus aria-pressed:ring-2 aria-pressed:ring-accent"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
