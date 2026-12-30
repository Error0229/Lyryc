/**
 * A strip as the overlay draws it (the same stage, line, backdrop and CSS),
 * for the settings window: the live preview, and the style thumbnails.
 */
import { useMemo, type ReactNode, type Ref } from "react";
import { tokenize } from "../lib/timeline";
import { Bar } from "../overlay/Backdrop";
import { LineView } from "../overlay/Line";
import { NO_ROWS, type Rows } from "../overlay/rows";
import { Stage } from "../overlay/Stage";
import { stageVars } from "../overlay/style";
import { defaultSettings, type LyricStyle, type Settings } from "../state/schema";
import { DESKTOPS, useDesktop } from "./desktop";

interface StripProps extends Pick<Settings, "lyric" | "translation" | "furigana"> {
  rows: Rows;
  stageRef: Ref<HTMLDivElement>;
  /** Which line shows: a new key brings it in with the style's motion. */
  itemKey?: string;
  children: ReactNode;
}

export function SampleStrip({ lyric, translation, furigana, rows, stageRef, itemKey = "sample", children }: StripProps) {
  return (
    <div className="relative w-full px-(--strip-x) py-(--pad)" style={stageVars({ lyric, translation, furigana, rows })}>
      <Bar kind={lyric.backdrop.kind} />
      <div className="relative">
        <Stage stageRef={stageRef} itemKey={itemKey} scroll={rows.next} lyric={lyric} furigana={furigana}>
          {children}
        </Stage>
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

/** A style at a glance: the real rendering, at half size over the desktop the preview shows. */
export function StyleThumb({ lyric }: { lyric: LyricStyle }) {
  const tokens = useMemo(() => tokenize("Sing with me", 0, 6, THUMB_WORDS), []);
  const { translation, furigana } = defaultSettings;
  const desktop = useDesktop((s) => s.desktop);
  return (
    <span aria-hidden className="relative flex h-16 items-center overflow-hidden rounded-sm transition-colors" style={{ background: DESKTOPS[desktop] }}>
      <span className="block w-[200%] shrink-0 origin-left scale-50">
        <SampleStrip lyric={{ ...lyric, fontSize: 2.2, align: "center" }} translation={translation} furigana={furigana} rows={NO_ROWS} stageRef={stopped}>
          <LineView tokens={tokens} sub={null} plain={false} kana={false} display="bilingual" />
        </SampleStrip>
      </span>
    </span>
  );
}
