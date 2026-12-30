/**
 * A strip as the overlay draws it (the same stage, line, backdrop and CSS),
 * for the settings window: the live preview, and the style thumbnails.
 */
import { useMemo, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { tokenize } from "../lib/timeline";
import { Backdrop, Bar } from "../overlay/Backdrop";
import { LineView } from "../overlay/Line";
import { NO_ROWS, type Rows } from "../overlay/rows";
import { stageData, stageVars } from "../overlay/style";
import { defaultSettings, type LyricStyle, type Settings } from "../state/schema";
import "../overlay/lyric.css";

interface StripProps extends Pick<Settings, "lyric" | "translation" | "furigana"> {
  rows: Rows;
  stageRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
  children: ReactNode;
}

export function SampleStrip({ lyric, translation, furigana, rows, stageRef, style, children }: StripProps) {
  const item = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full px-(--strip-x) py-(--pad)" style={{ ...stageVars({ lyric, translation, furigana, rows }), ...style }}>
      <Bar kind={lyric.backdrop.kind} />
      <div ref={stageRef} className="lyric-stage relative grid min-h-(--stage-min) w-full items-end" {...stageData(lyric, furigana)}>
        <div ref={item} className="lyric-item w-full" data-fit="">
          <div className="lyric-block">{children}</div>
        </div>
        <Backdrop kind={lyric.backdrop.kind} stage={item} watch={lyric.align} />
      </div>
    </div>
  );
}

/** One word sung, one half lit, one to come. */
const THUMB_WORDS = [
  { time: 0, duration: 1, text: "Sing" },
  { time: 2, duration: 1, text: "with" },
  { time: 4, duration: 1, text: "me" },
];
/** The clock stands still there (the stage's own --t: 0 would hide it if set further out). */
const stopped = (el: HTMLDivElement | null) => el?.style.setProperty("--t", "2.6");

/** A style at a glance: the real rendering, at half size over a mid-grey desktop. */
export function StyleThumb({ lyric }: { lyric: LyricStyle }) {
  const tokens = useMemo(() => tokenize("Sing with me", 0, 6, THUMB_WORDS), []);
  const { translation, furigana } = defaultSettings;
  return (
    <span aria-hidden className="relative flex h-16 items-center overflow-hidden rounded-sm bg-[linear-gradient(135deg,#66758c,#a3adbb)]">
      <span className="block w-[200%] shrink-0 origin-left scale-50">
        <SampleStrip lyric={{ ...lyric, fontSize: 2.2, align: "center" }} translation={translation} furigana={furigana} rows={NO_ROWS} stageRef={stopped}>
          <LineView tokens={tokens} sub={null} plain={false} kana={false} display="bilingual" />
        </SampleStrip>
      </span>
    </span>
  );
}
