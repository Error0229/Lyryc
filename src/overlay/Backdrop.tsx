/**
 * What is behind the words. Halo and box are one element for the whole song (one
 * per line would dip in the middle of every crossfade), gone while there are no
 * words. The box glides to each new line's width; the halo is as wide as the
 * strip and stays put. The bar is the strip itself.
 */
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { BackdropKind } from "../state/schema";

/** Goes inside the stage, after the line (it measures it on mounting; CSS puts it behind). `stage` holds the current `.lyric-block`; `watch` changes when it does, or when it moves without resizing (alignment). */
export function Backdrop({ kind, stage, watch }: { kind: BackdropKind; stage: RefObject<HTMLElement | null>; watch: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const behindWords = kind === "halo" || kind === "box";
  useLayoutEffect(() => {
    const el = ref.current;
    const block = stage.current?.querySelector<HTMLElement>(".lyric-block");
    if (!el || !block) return;
    const measure = () => {
      // No words (nothing, or an icon alone): fade out where it is.
      const empty = block.offsetWidth === 0 || !!block.querySelector(".status-alone");
      el.toggleAttribute("data-empty", empty);
      if (empty) return;
      // Offsets, not client rects: a line sliding in is measured where it lands.
      el.style.setProperty("--bx", `${block.offsetLeft}px`);
      el.style.setProperty("--bw", `${block.offsetWidth}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(block);
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, [behindWords, stage, watch]);
  return behindWords ? <div ref={ref} aria-hidden className="lyric-backdrop" data-kind={kind} data-empty="" /> : null;
}

/** The bar, filling the strip. */
export function Bar({ kind }: { kind: BackdropKind }) {
  return kind === "bar" ? <div aria-hidden className="lyric-bar" /> : null;
}
