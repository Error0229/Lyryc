import { useEffect, useState } from "react";
import { Popover } from "radix-ui";
import { splitAlpha, toHex, withAlpha } from "../lib/color";
import { Slider } from "./Slider";

const SWATCHES = [
  "#ffffff", "#cbd5e1", "#64748b", "#17191e", "#000000", "#ffd166", "#ff9f43", "#ff5d5d",
  "#ff2bc2", "#b388ff", "#5b8cff", "#38d9f5", "#2ee6a6", "#a3e635", "#0f172a", "#3b1d6e",
];

/** Colour on a chequerboard, so a see-through one looks it. */
function Chip({ color }: { color: string }) {
  return (
    <span className="absolute inset-0 bg-[repeating-conic-gradient(#b9bec7_0_25%,#fff_0_50%)] bg-size-[8px_8px]">
      <span className="absolute inset-0" style={{ background: color }} />
    </span>
  );
}

/**
 * A swatch that opens the picker (swatches, any colour, opacity), plus hex
 * text. `alpha`: the colour carries its own opacity (#rrggbbaa); without it
 * the setting has a slider of its own.
 */
export function ColorField({ value, onChange, label, alpha: hasAlpha = false }: { value: string; onChange: (v: string) => void; label: string; alpha?: boolean }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const { rgb, alpha } = splitAlpha(value);
  const pick = (color: string) => onChange(hasAlpha ? withAlpha(color, alpha) : color);

  const commit = () => {
    const hex = toHex(draft);
    if (hex) onChange(hasAlpha ? hex : hex.slice(0, 7));
    else setDraft(value);
  };

  return (
    <div className="flex h-8 w-36 items-center gap-2 rounded-md bg-surface pr-2 pl-1 shadow-1">
      <Popover.Root>
        <Popover.Trigger
          aria-label={`${label} colour`}
          className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-sm shadow-[inset_0_0_0_1px_var(--c-line-strong)] outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <Chip color={value} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="end" sideOffset={6} className="z-(--z-popover) grid w-60 animate-pop gap-3 rounded-md bg-surface p-3 shadow-3">
            <div className="grid grid-cols-8 gap-1.5">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={c === rgb}
                  onClick={() => pick(c)}
                  style={{ background: c }}
                  className="size-5.5 rounded-sm shadow-[inset_0_0_0_1px_var(--c-line-strong)] outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-focus aria-pressed:ring-2 aria-pressed:ring-accent"
                />
              ))}
            </div>
            <label className="relative flex h-8 cursor-pointer items-center justify-center overflow-hidden rounded-md bg-surface-muted text-xs font-medium text-fg hover:bg-surface-sunken">
              Any colour…
              <input type="color" aria-label={`${label}: any colour`} value={rgb} onChange={(e) => pick(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
            {hasAlpha && (
              <div className="grid gap-1">
                <span className="text-xs text-fg-muted">Opacity</span>
                <Slider label={`${label} opacity`} value={alpha} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(a) => onChange(withAlpha(rgb, a))} className="w-full" />
              </div>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <input
        aria-label={`${label} hex`}
        value={draft}
        spellCheck={false}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="w-full bg-transparent font-mono text-xs text-fg uppercase focus:outline-none"
      />
    </div>
  );
}
