/** The styles to start from: ours, and the ones the user saved. */
import { Plus, Trash2 } from "lucide-react";
import { matchPreset, overlayPresets, sameStyle } from "../design/overlayPresets";
import { cx } from "../lib/cx";
import type { LyricStyle } from "../state/schema";
import { settings, useSettings } from "../state/settings";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Section } from "../ui/Section";
import { StyleThumb } from "./StyleSample";

const tile = (on: boolean) => cx("group relative grid min-w-0 gap-1.5 rounded-md p-1.5 text-left", on ? "bg-accent-soft ring-1 ring-accent" : "hover:bg-surface-muted");

export function StylePicker({ style }: { style: LyricStyle }) {
  const mine = useSettings((s) => s.myStyles);
  const active = matchPreset(style);
  return (
    <>
      <Section title="Presets" description="Colours, effects and backdrop. Your font, size and motion stay.">
        <div className="grid grid-cols-3 gap-2 p-3">
          {overlayPresets.map((p) => (
            <button key={p.id} type="button" onClick={() => settings.lyric(p.style)} aria-pressed={active === p.id} className={tile(active === p.id)}>
              <StyleThumb lyric={{ ...style, ...p.style }} />
              <span className={cx("px-0.5 text-xs", active === p.id ? "font-medium text-fg" : "text-fg-muted")}>{p.name}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section
        title="My styles"
        description="Everything on this page, font and motion too, kept under a name."
        action={
          <Button size="sm" variant="secondary" onClick={settings.saveStyle}>
            <Plus /> Save current style
          </Button>
        }
      >
        {mine.length === 0 ? (
          <p className="p-4 text-xs text-fg-muted">Nothing saved yet. Set up a look you like, then save it here to switch back to it.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 p-3">
            {mine.map((m) => (
              <div key={m.id} className={tile(sameStyle(m.lyric, style))}>
                <button type="button" aria-label={`Use ${m.name}`} onClick={() => settings.lyric(m.lyric)} className="rounded-sm">
                  <StyleThumb lyric={m.lyric} />
                </button>
                <div className="flex items-center gap-1">
                  <input
                    aria-label="Style name"
                    defaultValue={m.name}
                    onBlur={(e) => (e.target.value.trim() ? settings.renameStyle(m.id, e.target.value.trim()) : (e.target.value = m.name))}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    className="w-full min-w-0 rounded-sm bg-transparent px-0.5 text-xs text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  />
                  <IconButton label={`Delete ${m.name}`} icon={<Trash2 />} onClick={() => settings.deleteStyle(m.id)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
