/**
 * The lyric stage: owns the --t variable and the line enter/exit transition.
 * React re-renders here only when the active line (or its content) changes.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { AnimatePresence, motion, type TargetAndTransition, type Variants } from "motion/react";
import { duration, ease, spring, fade } from "../design/motion";
import { activeLineIndex, showTimes } from "../lib/timeline";
import type { LyricLine } from "../lib/types";
import type { FuriganaPrefs, LineMotion, LyricStyle } from "../state/schema";
import { Backdrop } from "./Backdrop";
import { playhead } from "./playhead";
import { stageData } from "./style";
import "./lyric.css";

/** Write --t every frame; report the line to show only when it changes. It may come up to `lead` seconds before it is sung. */
export function useActiveLine(stage: RefObject<HTMLElement | null>, lines: readonly LyricLine[], offset: number, lead: number): number {
  const times = useMemo(() => showTimes(lines, lead), [lines, lead]);
  const [index, setIndex] = useState(-1);
  const live = useRef({ times, offset, index: -1, framed: times });

  useLayoutEffect(() => {
    live.current.times = times;
    live.current.offset = offset;
    playhead.kick();
  }, [times, offset]);

  useEffect(
    () =>
      playhead.onFrame((t) => {
        const s = live.current;
        const time = t + s.offset;
        stage.current?.style.setProperty("--t", time.toFixed(3));
        const i = activeLineIndex(s.times, time);
        // Diagnostic (user report: lyrics jumping back and forth): the line
        // going backwards while the same lyrics play is never intended.
        if (i >= 0 && i < s.index && s.times === s.framed) {
          console.warn(`[overlay] line went back ${s.index}→${i} at t=${time.toFixed(2)}s (line ${i} shows at ${s.times[i]?.toFixed(2)}s, offset ${s.offset}) | ${playhead.trail()}`);
        }
        s.framed = s.times; // new lyrics may legitimately start lower
        if (i !== s.index) {
          s.index = i;
          setIndex(i);
        }
      }),
    [stage],
  );

  return index;
}

/** True for a moment after `stamp` changes, so the fill eases into new timing. */
export function useRetiming(stamp: number): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!stamp) return;
    setOn(true);
    const id = setTimeout(() => setOn(false), 400);
    return () => clearTimeout(id);
  }, [stamp]);
  return on;
}

/** How far apart the lyric row and the next-line row are, px; the scroll moves by this. */
function useRowStep(item: RefObject<HTMLDivElement | null>, itemKey: string) {
  const step = useRef(0);
  useLayoutEffect(() => {
    const main = item.current?.querySelector(".lyric-main");
    const next = item.current?.querySelector(".lyric-next");
    if (main && next) step.current = next.getBoundingClientRect().top - main.getBoundingClientRect().top;
  }, [item, itemKey]);
  return step;
}

/** Even pace, not a snap: the scroll should read as the rows moving. */
const SCROLL = { duration: duration.slow, ease: ease.standard };

/** Where a new line comes from and an old one goes, per `lineMotion`. */
const LINE_MOTION: Record<LineMotion, { from: TargetAndTransition; to: TargetAndTransition }> = {
  rise: { from: { y: "0.4em", scale: 0.985 }, to: { y: "-0.35em", scale: 0.985 } },
  fade: { from: {}, to: {} },
  slide: { from: { x: "1.6em" }, to: { x: "-1.6em" } },
  zoom: { from: { scale: 0.8 }, to: { scale: 1.12 } },
  focus: { from: { filter: "blur(10px)" }, to: { filter: "blur(10px)" } },
  cut: { from: {}, to: {} },
};

/**
 * A new line: either it comes in the way the style says (`lineMotion`), or
 * (`scroll`, "Show the next line") the stage scrolls by one row: everything
 * moves up by the row step, the old line and its translation leave at the top,
 * and the line that was the preview arrives in the lyric row (it grows from the
 * preview's size there: `.lyric-main` in lyric.css), its own translation and
 * preview coming in from below.
 */
const lineMotion: Variants = {
  enter: ({ scroll, step, kind }: Advance) => (scroll ? { opacity: 0, y: step } : { opacity: 0, ...LINE_MOTION[kind].from }),
  show: ({ scroll, kind }: Advance) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    ...(kind === "focus" && { filter: "blur(0px)", transitionEnd: { filter: "none" } }),
    transition: scroll ? SCROLL : kind === "cut" ? { duration: 0 } : { ...spring.lyric, opacity: fade("slow"), filter: fade("slow") },
  }),
  leave: ({ scroll, step, kind }: Advance) =>
    scroll
      ? { opacity: 0, y: -step, transition: { ...SCROLL, opacity: fade("base") } }
      : { opacity: 0, ...LINE_MOTION[kind].to, transition: kind === "cut" ? { duration: 0 } : fade("base") },
};

interface Advance {
  scroll: boolean;
  step: number;
  kind: LineMotion;
}

export interface StageProps {
  stageRef: Ref<HTMLDivElement>;
  /** Identity of what is shown; a new key animates the old line out. */
  itemKey: string;
  /** Lines advance by scrolling one row (the next-line row is showing). */
  scroll?: boolean;
  retiming?: boolean;
  lyric: LyricStyle;
  furigana: FuriganaPrefs;
  children: ReactNode;
}

export function Stage({ stageRef, itemKey, scroll = false, retiming = false, lyric, furigana, children }: StageProps) {
  const item = useRef<HTMLDivElement>(null);
  const step = useRowStep(item, itemKey);
  const advance: Advance = { scroll: scroll && step.current > 0, step: step.current, kind: lyric.lineMotion };
  return (
    <div
      ref={stageRef}
      className="lyric-stage grid min-h-(--stage-min) w-full items-end"
      data-retiming={retiming || undefined}
      {...stageData(lyric, furigana)}
    >
      <AnimatePresence initial={false} custom={advance}>
        <motion.div
          key={itemKey}
          ref={item}
          className="lyric-item col-start-1 row-start-1 w-full"
          data-fit=""
          data-advance={advance.scroll ? "scroll" : undefined}
          custom={advance}
          variants={lineMotion}
          initial="enter"
          animate="show"
          exit="leave"
        >
          <div className="lyric-block">{children}</div>
        </motion.div>
      </AnimatePresence>
      <Backdrop kind={lyric.backdrop.kind} stage={item} watch={`${itemKey} ${lyric.align}`} />
    </div>
  );
}
