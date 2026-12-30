/**
 * Renders one lyric line from tokens. Static between line changes: timing
 * lives in per-token CSS variables and progress comes from --t on the stage.
 */
import { memo, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { fontVar, htmlLang } from "../lib/fonts";
import { UNKNOWN } from "../lib/language";
import type { Token } from "../lib/timeline";
import type { TranslationDisplay } from "../state/schema";

function Text({ tok, kana }: { tok: Token; kana: boolean }) {
  if (!tok.reading) return <>{tok.text}</>;
  if (kana) return <>{tok.reading}</>;
  return (
    <ruby>
      {tok.text}
      <rt>{tok.reading}</rt>
    </ruby>
  );
}

function TokenView({ tok, plain, kana }: { tok: Token; plain: boolean; kana: boolean }) {
  const style = {
    "--ws": tok.start,
    "--wl": Math.max(tok.end - tok.start, 0.001),
    "--wd": tok.done,
  } as CSSProperties;
  const text = <Text tok={tok} kana={kana} />;
  return (
    <span className="tok" style={style}>
      <span className="tok-under" aria-hidden>
        {text}
      </span>
      <span className="tok-glow" aria-hidden>
        {text}
      </span>
      <span className="tok-base">{text}</span>
      {/* The lit copy: highlighted, then dimmed to the sung colour, as two fronts on one layer. */}
      {!plain && (
        <span className="tok-fill" aria-hidden>
          <span className="tok-fill-in">{text}</span>
        </span>
      )}
    </span>
  );
}

/** Room kept at each end of a fitted line for the status slot (lyric.css .status-after), in em. */
const STATUS_RESERVE_EM = 1;

/**
 * Scale a nowrap line down to fit its box instead of wrapping (no resize per
 * line). It measures the words alone, against the `data-fit` box around it, and
 * keeps `reserveEm` free at each end: the lyric's for the status slot, so a
 * status icon coming or going never rescales the line.
 */
function useFitWidth(content: unknown, reserveEm = 0) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const words = el?.firstElementChild as HTMLElement | null;
    const box = el?.closest<HTMLElement>("[data-fit]");
    if (!el || !words || !box) return;
    const fit = () => {
      const reserve = 2 * reserveEm * parseFloat(getComputedStyle(el).fontSize);
      el.style.setProperty("--fit", String(Math.min(1, box.clientWidth / Math.max(words.offsetWidth + reserve, 1))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [content, reserveEm]);
  return ref;
}

/** A row of plain words (translation, next line), scaled to fit like the lyric. */
function Words({ text }: { text: string }) {
  const ref = useFitWidth(text);
  return (
    <span ref={ref} className="lyric-line">
      <span className="lyric-words">{text}</span>
    </span>
  );
}

/** Side by side, the two halves meet in the middle whatever the alignment. */
const half = (align: "left" | "right") => ({ "--lyric-align": align, "--lyric-origin": align }) as CSSProperties;

/** A row in a language: its `lang`, and its language's font when it has one (Latin script keeps the stage's). */
function inLanguage(code: string | undefined): { lang?: string; style?: CSSProperties } {
  if (!code || code === UNKNOWN) return {};
  return { lang: htmlLang(code), style: { fontFamily: fontVar(code) } };
}

export interface LineViewProps {
  tokens: Token[];
  sub: string | null;
  plain: boolean;
  kana: boolean;
  display: TranslationDisplay;
  /** The song has a translation row: hold it with a faint ··· until the translation arrives. */
  awaitSub?: boolean;
  /** The next line, for the preview row (null: none, e.g. under the last line). */
  next?: string | null;
  /** The song has a next-line row: hold it even when there is no next line. */
  nextRow?: boolean;
  /** The status icon, just after the line's last word (it scales with the line). */
  status?: ReactNode;
  /** Each row's language family (`LineModel`), for its font. */
  lang?: string;
  subLang?: string;
  nextLang?: string;
}

export const LineView = memo(function LineView({ tokens, sub, plain, kana, display, awaitSub = false, next = null, nextRow = false, status = null, lang, subLang, nextLang }: LineViewProps) {
  const ref = useFitWidth(tokens, STATUS_RESERVE_EM);
  const side = display === "side-by-side" && sub;
  const main = inLanguage(lang);
  const subL = inLanguage(subLang);
  return (
    <div className={side ? "lyric-side flex items-baseline gap-[1em]" : "block"}>
      <div className={side ? "lyric-main min-w-0 flex-1" : "lyric-main"} data-fit={side ? "" : undefined} lang={main.lang} style={{ ...main.style, ...(side && half("right")) }}>
        <span ref={ref} className="lyric-line" data-plain={plain || undefined}>
          <span className="lyric-words">
            {tokens.map((tok, i) => (
              <TokenView key={i} tok={tok} plain={plain} kana={kana} />
            ))}
          </span>
          {status && <span className="status-after">{status}</span>}
        </span>
      </div>
      {sub && (
        <span className={side ? "lyric-translation min-w-0 flex-1" : "lyric-translation"} data-fit={side ? "" : undefined} lang={subL.lang} style={{ ...subL.style, ...(side && half("left")) }}>
          <Words text={sub} />
        </span>
      )}
      {!sub && awaitSub && (
        <span className="lyric-translation" data-await aria-hidden>
          ···
        </span>
      )}
      {nextRow && (
        <span className="lyric-next" aria-hidden={!next} {...inLanguage(nextLang)}>
          <Words text={next || "\u00a0"} />
        </span>
      )}
    </div>
  );
});
