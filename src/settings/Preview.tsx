/**
 * Live overlay preview: the real LineView and stage variables, driven by a
 * small looping clock instead of the playhead.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { UNKNOWN } from "../lib/language";
import { activeLineIndex, showTimes, tokenize } from "../lib/timeline";
import type { LyricLine, Span } from "../lib/types";
import { LineView } from "../overlay/Line";
import { useSettings } from "../state/settings";
import { SampleStrip } from "./StyleSample";

interface SampleLine {
  line: LyricLine;
  spans?: Span[];
  translation: string;
}

/** A line sung word by word from `time`, each word `pace` seconds. */
const sung = (time: number, pace: number, words: string[], sep = " "): LyricLine => ({
  time,
  text: words.join(sep),
  words: words.map((text, i) => ({ time: time + i * pace, duration: pace * 0.9, text })),
});

/** Two lines, so the change between them shows. `lang` / `trLang`: their and their translations' language families (fonts by language). */
const samples: Record<"en" | "ja", { lines: SampleLine[]; lang: string; trLang: string }> = {
  en: {
    lang: UNKNOWN,
    trLang: "es",
    lines: [
      { line: sung(0.4, 0.5, ["Hold", "the", "light", "a", "little", "longer"]), translation: "Sostén la luz un poco más" },
      { line: sung(4.4, 0.6, ["until", "the", "morning", "comes"]), translation: "hasta que llegue la mañana" },
    ],
  },
  ja: {
    lang: "ja",
    trLang: UNKNOWN,
    lines: [
      {
        line: sung(0.4, 0.75, ["夜明けの", "駅で", "君を", "待つ"], ""),
        spans: [{ text: "夜明", reading: "よあ" }, { text: "けの" }, { text: "駅", reading: "えき" }, { text: "で" }, { text: "君", reading: "きみ" }, { text: "を" }, { text: "待", reading: "ま" }, { text: "つ" }],
        translation: "Waiting for you at the station at dawn",
      },
      {
        line: sung(4.4, 0.8, ["白い", "息が", "溶ける"], ""),
        spans: [{ text: "白", reading: "しろ" }, { text: "い" }, { text: "息", reading: "いき" }, { text: "が" }, { text: "溶", reading: "と" }, { text: "ける" }],
        translation: "My white breath melts away",
      },
    ],
  },
};
const LOOP_SECONDS = 7.6;

/** What the strip may sit on: a style that reads on one can vanish on another. */
const DESKTOPS = {
  dark: { css: "radial-gradient(circle at 20% 20%, #3a3f4a, transparent 55%), radial-gradient(circle at 85% 80%, #2c3340, transparent 50%), #1f2228" },
  light: { css: "linear-gradient(120deg, #eef1f5, #cfd8e3)" },
  colourful: { css: "radial-gradient(circle at 15% 30%, #ffd166, transparent 45%), radial-gradient(circle at 60% 90%, #ef476f, transparent 50%), radial-gradient(circle at 90% 20%, #06d6a0, transparent 45%), #118ab2" },
};
type Desktop = keyof typeof DESKTOPS;

/** Loop --t over the sample lines while mounted; the line showing, changed when the overlay would. */
function useLoop(ref: RefObject<HTMLElement | null>, lines: readonly SampleLine[], lead: number): number {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const times = showTimes(lines.map((l) => l.line), lead);
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = ((now - start) / 1000) % LOOP_SECONDS;
      ref.current?.style.setProperty("--t", t.toFixed(3));
      setIndex(Math.max(0, activeLineIndex(times, t)));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [ref, lines, lead]);
  return index;
}

export function Preview({ sample = "en", forceTranslation = false }: { sample?: "en" | "ja"; forceTranslation?: boolean }) {
  const { lyric, translation, furigana, wordHighlight, nextLine, lineLead } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState<Desktop>("dark");
  const { lines, lang, trLang } = samples[sample];
  const index = useLoop(ref, lines, lineLead);

  const s = lines[index];
  const showTranslation = translation.enabled || forceTranslation;
  const ruby = sample === "ja" && furigana.enabled;
  const translatedOnly = showTranslation && translation.display === "translated";
  const tokens = useMemo(() => {
    const { time, text, words = [] } = s.line;
    const end = time + words.length * (words[1].time - words[0].time);
    return translatedOnly ? tokenize(s.translation, time, end) : tokenize(text, time, end, wordHighlight ? words : undefined, ruby ? s.spans : undefined);
  }, [s, translatedOnly, wordHighlight, ruby]);
  const rows = { furigana: ruby && furigana.mode !== "replace", translation: showTranslation && translation.display === "bilingual", next: nextLine };

  // Docked to the top of the page while the settings below it scroll, so each
  // change shows next to the control that made it. The page colour behind it
  // hides the rows scrolling underneath.
  return (
    <div className="sticky top-0 z-10 -mx-2 -mt-2 bg-bg px-2 pt-2 pb-3">
      <div aria-label="Overlay preview" className="relative flex min-h-40 items-center overflow-hidden rounded-lg py-8 shadow-1 transition-colors" style={{ background: DESKTOPS[desktop].css }}>
        <SampleStrip lyric={{ ...lyric, fontSize: Math.min(lyric.fontSize, 2.25) }} translation={translation} furigana={furigana} rows={rows} stageRef={ref} itemKey={`${index}`}>
          <LineView
            tokens={tokens}
            sub={showTranslation && !translatedOnly ? s.translation : null}
            plain={!wordHighlight}
            kana={furigana.mode === "replace"}
            display={translation.display}
            lang={translatedOnly ? trLang : lang}
            subLang={trLang}
            next={lines[(index + 1) % lines.length].line.text}
            nextRow={nextLine}
            nextLang={lang}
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
