import { useEffect, useMemo, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { fontsFor } from "../../lib/fonts";
import { backend, type SystemFont } from "../../services/ipc/backend";
import {
  defaultLyric,
  type Backdrop,
  type BackdropKind,
  type Casing,
  type FontWeight,
  type LineMotion,
  type LyricStyle,
  type Sweep,
  type TextAlign,
  type UiTheme,
  type WordMotion,
} from "../../state/schema";
import { settings, useSettings } from "../../state/settings";
import { Button } from "../../ui/Button";
import { ColorField } from "../../ui/ColorField";
import { Row } from "../../ui/Field";
import { Section } from "../../ui/Section";
import { Select } from "../../ui/Select";
import { Segmented } from "../../ui/Segmented";
import { FontPicker } from "../../ui/FontPicker";
import { Slider } from "../../ui/Slider";
import { Switch } from "../../ui/Switch";
import { LanguageFonts } from "../LanguageFonts";
import { PageHeader } from "../Page";
import { Preview } from "../Preview";
import { StylePicker } from "../StylePicker";

/** The installed fonts, with what each writes; empty until the backend answers. */
function useSystemFonts(): SystemFont[] {
  const [fonts, setFonts] = useState<SystemFont[]>([]);
  useEffect(() => {
    backend.systemFonts().then(setFonts, () => {});
  }, []);
  return fonts;
}

const px = (v: number) => `${Math.round(v)} px`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const set = settings.lyric;
const setBackdrop = settings.backdrop;

type Numeric<T> = { [K in keyof T]: T[K] extends number ? K : never }[keyof T];

/** A slider on one number of the style (or, with `backdrop`, of its backdrop). */
interface NumberRowProps {
  label: string;
  hint?: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}
function StyleNumber({ field, label, hint, ...range }: NumberRowProps & { field: Numeric<LyricStyle> }) {
  const value = useSettings((s) => s.lyric[field]);
  return (
    <Row label={label} hint={hint}>
      <Slider label={label} value={value} onChange={(v) => set({ [field]: v })} {...range} />
    </Row>
  );
}
function BackdropNumber({ field, label, hint, ...range }: NumberRowProps & { field: Numeric<Backdrop> }) {
  const value = useSettings((s) => s.lyric.backdrop[field]);
  return (
    <Row label={label} hint={hint}>
      <Slider label={label} value={value} onChange={(v) => setBackdrop({ [field]: v })} {...range} />
    </Row>
  );
}

function TextTab({ style }: { style: LyricStyle }) {
  const installed = useSystemFonts();
  // The main font writes Latin; a language with its own script gets its own below.
  const fonts = useMemo(() => [{ value: defaultLyric.fontFamily, label: "System default" }, ...fontsFor(installed, "latin")], [installed]);
  return (
    <>
      <Section title="Typography">
        <Row label="Font" hint="For Latin script, and every language without a font of its own.">
          {/* A font set some other way (or uninstalled since) shows as "Custom", and keeps working. */}
          <FontPicker label="Font" value={style.fontFamily} placeholder="Custom" options={fonts} onChange={(fontFamily) => set({ fontFamily })} onPreview={(fontFamily) => fontFamily && set({ fontFamily })} />
        </Row>
        <StyleNumber field="fontSize" label="Size" min={1} max={6} step={0.05} format={(v) => px(v * 16)} />
        <Row label="Weight" hint="Fonts without a weight use their nearest.">
          <Select<`${FontWeight}`>
            label="Weight"
            value={`${style.fontWeight}`}
            onChange={(v) => set({ fontWeight: Number(v) as FontWeight })}
            options={[
              { value: "300", label: "Light" },
              { value: "400", label: "Regular" },
              { value: "500", label: "Medium" },
              { value: "600", label: "Semibold" },
              { value: "700", label: "Bold" },
              { value: "800", label: "Extra bold" },
              { value: "900", label: "Black" },
            ]}
          />
        </Row>
        <Row label="Italic">
          <Switch label="Italic" checked={style.italic} onChange={(italic) => set({ italic })} />
        </Row>
        <Row label="Letter case">
          <Segmented<Casing>
            label="Letter case"
            value={style.casing}
            onChange={(casing) => set({ casing })}
            options={[
              { value: "none", label: "As written" },
              { value: "uppercase", label: "ABC", title: "Upper case" },
              { value: "lowercase", label: "abc", title: "Lower case" },
            ]}
          />
        </Row>
      </Section>
      <Section title="Layout">
        <Row label="Alignment">
          <Segmented<TextAlign>
            label="Alignment"
            value={style.align}
            onChange={(align) => set({ align })}
            options={[
              { value: "left", label: <AlignLeft />, title: "Left" },
              { value: "center", label: <AlignCenter />, title: "Center" },
              { value: "right", label: <AlignRight />, title: "Right" },
            ]}
          />
        </Row>
        <StyleNumber field="letterSpacing" label="Letter spacing" min={-0.05} max={0.3} step={0.005} format={(v) => `${(v * 100).toFixed(1)}%`} />
        <StyleNumber field="lineHeight" label="Line height" min={1} max={2} step={0.05} format={(v) => v.toFixed(2)} />
        <StyleNumber field="padding" label="Padding" hint="Room between the words and the edge of the backdrop." min={0} max={32} step={1} format={px} />
      </Section>
      <LanguageFonts style={style} installed={installed} />
    </>
  );
}

function ColourTab({ style }: { style: LyricStyle }) {
  return (
    <Section title="Colours" description="Words sweep from upcoming to active, then settle as sung.">
      <Row label="Upcoming words">
        <ColorField alpha label="Upcoming words" value={style.upcomingColor} onChange={(upcomingColor) => set({ upcomingColor })} />
      </Row>
      <Row label="Active word">
        <ColorField alpha label="Active word" value={style.activeColor} onChange={(activeColor) => set({ activeColor })} />
      </Row>
      <Row label="Sung words">
        <ColorField alpha label="Sung words" value={style.sungColor} onChange={(sungColor) => set({ sungColor })} />
      </Row>
      <Row label="Plain text" hint="Used when word highlighting is off, and for the next line.">
        <ColorField alpha label="Plain text" value={style.textColor} onChange={(textColor) => set({ textColor })} />
      </Row>
      <Row label="Gradient" hint="Lit words run into this colour towards the bottom.">
        {style.gradient && <ColorField alpha label="Gradient" value={style.gradientColor} onChange={(gradientColor) => set({ gradientColor })} />}
        <Switch label="Gradient" checked={style.gradient} onChange={(gradient) => set({ gradient })} />
      </Row>
    </Section>
  );
}

function EffectsTab({ style }: { style: LyricStyle }) {
  return (
    <>
      <Section title="Outline">
        <Row label="Outline" hint="A line around each letter: readable over anything, with no backdrop.">
          {style.outline && <ColorField alpha label="Outline" value={style.outlineColor} onChange={(outlineColor) => set({ outlineColor })} />}
          <Switch label="Outline" checked={style.outline} onChange={(outline) => set({ outline })} />
        </Row>
        {style.outline && <StyleNumber field="outlineWidth" label="Thickness" min={0.01} max={0.15} step={0.005} format={(v) => `${(v * 100).toFixed(1)}%`} />}
      </Section>
      <Section title="Shadow">
        <Row label="Shadow">
          {style.shadow && <ColorField label="Shadow" value={style.shadowColor} onChange={(shadowColor) => set({ shadowColor })} />}
          <Switch label="Shadow" checked={style.shadow} onChange={(shadow) => set({ shadow })} />
        </Row>
        {style.shadow && (
          <>
            <StyleNumber field="shadowStrength" label="Strength" min={0.05} max={1} step={0.05} format={pct} />
            <StyleNumber field="shadowBlur" label="Softness" min={0} max={24} step={1} format={px} />
            <StyleNumber field="shadowOffset" label="Drop" hint="How far below the words it falls." min={0} max={10} step={1} format={px} />
          </>
        )}
      </Section>
      <Section title="Glow">
        <Row label="Glow" hint="Light around the word being sung; it fades to a trace once sung.">
          {style.glow && <ColorField label="Glow" value={style.glowColor} onChange={(glowColor) => set({ glowColor })} />}
          <Switch label="Glow" checked={style.glow} onChange={(glow) => set({ glow })} />
        </Row>
        {style.glow && (
          <>
            <StyleNumber field="glowStrength" label="Strength" min={0.1} max={1} step={0.05} format={pct} />
            <StyleNumber field="glowSize" label="Size" min={4} max={40} step={1} format={px} />
          </>
        )}
      </Section>
    </>
  );
}

function BackdropTab({ style }: { style: LyricStyle }) {
  const b = style.backdrop;
  const edged = b.kind === "box" || b.kind === "bar";
  return (
    <Section title="Backdrop" description="What is behind the words.">
      <Row label="Shape" hint={BACKDROP_HINT[b.kind]}>
        <Segmented<BackdropKind>
          label="Backdrop shape"
          value={b.kind}
          onChange={(kind) => setBackdrop({ kind })}
          options={[
            { value: "none", label: "None" },
            { value: "halo", label: "Halo" },
            { value: "box", label: "Box" },
            { value: "bar", label: "Bar" },
          ]}
        />
      </Row>
      {b.kind !== "none" && (
        <>
          <Row label="Colour">
            <ColorField label="Backdrop" value={b.color} onChange={(color) => setBackdrop({ color })} />
          </Row>
          <Row label="Second colour" hint="The backdrop runs from the first to this one.">
            {b.gradient && <ColorField label="Second backdrop" value={b.color2} onChange={(color2) => setBackdrop({ color2 })} />}
            <Switch label="Second colour" checked={b.gradient} onChange={(gradient) => setBackdrop({ gradient })} />
          </Row>
          <BackdropNumber field="opacity" label="Opacity" min={0.05} max={1} step={0.01} format={pct} />
        </>
      )}
      {b.kind === "halo" && <BackdropNumber field="softness" label="Softness" min={4} max={24} step={1} format={px} />}
      {b.kind === "bar" && <BackdropNumber field="fade" label="Fading ends" min={0} max={0.5} step={0.01} format={pct} />}
      {edged && (
        <>
          <BackdropNumber field="radius" label="Corners" min={0} max={48} step={1} format={px} />
          <BackdropNumber field="borderWidth" label="Border" min={0} max={4} step={1} format={px} />
          {b.borderWidth > 0 && (
            <Row label="Border colour">
              <ColorField alpha label="Border" value={b.borderColor} onChange={(borderColor) => setBackdrop({ borderColor })} />
            </Row>
          )}
        </>
      )}
    </Section>
  );
}
const BACKDROP_HINT: Record<BackdropKind, string> = {
  none: "Only the words. Give them an outline or a shadow.",
  halo: "A soft patch that follows the words and fades out around them.",
  box: "A box as wide as the line.",
  bar: "The whole strip.",
};

function MotionTab({ style }: { style: LyricStyle }) {
  const nextLine = useSettings((s) => s.nextLine);
  return (
    <Section title="Motion">
      <Row label="Highlight">
        <Segmented<Sweep>
          label="Highlight"
          value={style.sweep}
          onChange={(sweep) => set({ sweep })}
          options={[
            { value: "smooth", label: "Left to right" },
            { value: "word", label: "Whole word" },
          ]}
        />
      </Row>
      <Row label="Word being sung">
        <Segmented<WordMotion>
          label="Word being sung"
          value={style.wordMotion}
          onChange={(wordMotion) => set({ wordMotion })}
          options={[
            { value: "none", label: "Still" },
            { value: "lift", label: "Lifts" },
            { value: "pop", label: "Swells" },
          ]}
        />
      </Row>
      <Row label="New line" hint={nextLine ? "Not used while \u201cShow the next line\u201d is on: lines scroll up instead." : "How each line comes in. The preview above repeats one line, so watch the overlay."}>
        <Select<LineMotion>
          label="New line"
          value={style.lineMotion}
          onChange={(lineMotion) => set({ lineMotion })}
          disabled={nextLine}
          options={[
            { value: "rise", label: "Rises" },
            { value: "fade", label: "Fades" },
            { value: "slide", label: "Slides across" },
            { value: "zoom", label: "Zooms" },
            { value: "focus", label: "Comes into focus" },
            { value: "cut", label: "Cuts" },
          ]}
        />
      </Row>
    </Section>
  );
}

type Tab = "styles" | "text" | "colour" | "effects" | "backdrop" | "motion";
const TABS: { value: Tab; label: string }[] = [
  { value: "styles", label: "Styles" },
  { value: "text", label: "Text" },
  { value: "colour", label: "Colour" },
  { value: "effects", label: "Effects" },
  { value: "backdrop", label: "Backdrop" },
  { value: "motion", label: "Motion" },
];

export function AppearancePage() {
  const theme = useSettings((s) => s.theme);
  const style = useSettings((s) => s.lyric);
  const [tab, setTab] = useState<Tab>("styles");

  return (
    <div className="grid gap-8">
      <PageHeader title="Appearance" description="How the lyric strip looks. Changes apply to the overlay immediately." />
      <Preview />

      <div className="-mt-4 flex items-center justify-between gap-4">
        <Segmented<Tab> label="Style settings" value={tab} onChange={setTab} options={TABS} />
        <Button size="sm" variant="ghost" onClick={settings.resetLyric}>
          <RotateCcw /> Reset style
        </Button>
      </div>
      {tab === "styles" && <StylePicker style={style} />}
      {tab === "text" && <TextTab style={style} />}
      {tab === "colour" && <ColourTab style={style} />}
      {tab === "effects" && <EffectsTab style={style} />}
      {tab === "backdrop" && <BackdropTab style={style} />}
      {tab === "motion" && <MotionTab style={style} />}

      <Section title="Window">
        <Row label="Settings theme" hint="The overlay keeps its own colours above.">
          <Segmented<UiTheme>
            label="Settings theme"
            value={theme}
            onChange={settings.setTheme}
            options={[
              { value: "system", label: <Monitor />, title: "System" },
              { value: "light", label: <Sun />, title: "Light" },
              { value: "dark", label: <Moon />, title: "Dark" },
            ]}
          />
        </Row>
      </Section>
    </div>
  );
}
