"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { CopyCode } from "@/components/ui/copy-code";
import { StableLabel } from "@/components/ui/stable-label";
import { customSvg, customJsx, defaultInk, initialSettings, MIN_SIZE, MAX_SIZE, PNG_SCALE, validColor, weakInkContrast, type CustomizerSettings, type StickerTemplate } from "@/lib/customizer";
import { downloadBlob, rasterizeSvg } from "@/lib/download";
import type { CatalogSticker, ResolvedTheme } from "@/lib/sticker-catalog";
import { getResolvedTheme, getServerResolvedTheme, subscribeResolvedTheme } from "@/lib/theme";

const swatches = ["#FFD65A", "#346BFF", "#FF8652", "#8AD6AE", "#B8A1FF"];

function ColorField({ name, value, onChange, onReset, swatchOptions }: {
  name: string; value: string; onChange: (value: string) => void; onReset: () => void; swatchOptions?: string[];
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const invalid = !validColor(shown);
  return <div className="customizer-field">
    <label htmlFor={`custom-${name}`}>{name}</label>
    <div className="color-input-row">
      <input id={`custom-${name}`} type="text" autoComplete="off" spellCheck={false} maxLength={7}
        value={shown} aria-invalid={invalid} aria-describedby={invalid ? `custom-${name}-error` : undefined}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(validColor(next) ? null : next);
          if (validColor(next)) onChange(next);
        }} />
      <input type="color" aria-label={`Choose ${name.toLowerCase()} color`} value={value}
        onChange={(event) => { setDraft(null); onChange(event.target.value); }} />
    </div>
    {invalid && <>
      <p className="color-error" id={`custom-${name}-error`}>Enter a six-digit hex color. The last valid color is used.</p>
      <Button variant="secondary" onClick={() => { setDraft(null); onReset(); }}>Reset {name.toLowerCase()}</Button>
    </>}
    {swatchOptions && <div className="customizer-swatches" role="group" aria-label="Accent colors">
      {swatchOptions.map((color) => <button key={color} type="button" aria-label={`Accent ${color}`}
        aria-pressed={value.toUpperCase() === color} style={{ backgroundColor: color }}
        onClick={() => { setDraft(null); onChange(color); }} />)}
    </div>}
  </div>;
}

export function StickerCustomizer({ item, template }: { item: CatalogSticker; template: StickerTemplate }) {
  const siteTheme = useSyncExternalStore(subscribeResolvedTheme, getResolvedTheme, getServerResolvedTheme);
  const [surface, setSurface] = useState<ResolvedTheme | null>(null);
  const [values, setValues] = useState(() => initialSettings(item, "light"));
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const settings = { ...values, theme: surface ?? siteTheme };
  const output = customSvg(item, template, settings);
  const jsx = customJsx(item, template, settings);
  const imageUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(output.svg)}`;
  const update = (patch: Partial<CustomizerSettings>) => {
    setValues((previous) => ({ ...previous, ...patch }));
    setStatus("");
  };
  function reset() {
    setValues(initialSettings(item, siteTheme));
    setSurface(null);
    setRevision((previous) => previous + 1);
    setStatus("");
  }
  async function download(format: "svg" | "png") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      const blob = format === "svg" ? new Blob([output.svg], { type: "image/svg+xml;charset=utf-8" }) :
        await rasterizeSvg(output.svg, output.pngWidth, output.pngHeight, output.width * PNG_SCALE, output.height * PNG_SCALE);
      downloadBlob(blob, `doodlez-bits-${item.slug}${format === "png" ? "-2x" : ""}.${format}`);
      setStatus(`${format.toUpperCase()} download started.`);
    } catch {
      setStatus(`Could not download ${format.toUpperCase()}. Try again or copy the SVG instead.`);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return <>
    <div className="customizer-grid">
      <section className="customizer-panel customizer-preview" aria-label="Sticker preview">
        <div className="customizer-stage" data-surface={settings.theme}>
          <Image unoptimized src={imageUrl} alt={`${item.name} preview`}
            width={Math.max(1, Math.round(output.width))} height={Math.max(1, Math.round(output.height))}
            style={{ width: Math.min(output.width * 1.8, 512), height: "auto" }} />
        </div>
        <div className="customizer-preview-footer">
          <div className="customizer-options" role="group" aria-label="Preview background">
            {(["light", "dark"] as const).map((theme) => <Button key={theme}
              variant={settings.theme === theme ? "primary" : "secondary"} aria-pressed={settings.theme === theme}
              onClick={() => { setSurface(theme); setStatus(""); }}>{theme === "light" ? "Light" : "Dark"}</Button>)}
          </div>
          <p className="caption">{Math.round(output.width)} × {Math.round(output.height)} px · {settings.rotation}°</p>
        </div>
      </section>
      <section className="customizer-panel customizer-controls" aria-labelledby="customize-heading">
        <div className="customizer-title"><h2 id="customize-heading" className="section-heading">Customize</h2><Button variant="secondary" onClick={reset}>Reset</Button></div>
        <fieldset className="customizer-field">
          <legend>Variant</legend>
          <div className="customizer-options">
            {(["plain", "sticker"] as const).filter((variant) => item.modes.includes(variant)).map((variant) =>
              <Button key={variant} variant={settings.variant === variant ? "primary" : "secondary"}
                aria-pressed={settings.variant === variant} onClick={() => update({ variant })}>{variant === "plain" ? "Plain" : "Sticker"}</Button>)}
          </div>
          {item.modes.length === 1 && <p className="caption">Only the authored variant is available.</p>}
        </fieldset>
        <div className="customizer-field">
          <label htmlFor="custom-size">Size <output htmlFor="custom-size">{settings.size} px</output></label>
          <input type="range" id="custom-size" min={MIN_SIZE} max={MAX_SIZE} step={1} value={settings.size}
            onChange={(event) => update({ size: event.target.valueAsNumber })} />
        </div>
        <div className="customizer-field">
          <label htmlFor="custom-rotation">Rotation <output htmlFor="custom-rotation">{settings.rotation}°</output></label>
          <input type="range" id="custom-rotation" min={-180} max={180} step={1} value={settings.rotation}
            onChange={(event) => update({ rotation: event.target.valueAsNumber })} />
        </div>
        {template.accentDefault && <ColorField key={`accent-${revision}`} name="Accent" value={settings.accent ?? template.accentDefault}
          onChange={(accent) => update({ accent })} onReset={() => update({ accent: undefined })} swatchOptions={[...new Set([template.accentDefault, ...swatches])]} />}
        {template.hasInk && <ColorField key={`ink-${revision}`} name="Ink" value={settings.ink ?? defaultInk(settings)}
          onChange={(ink) => update({ ink })} onReset={() => update({ ink: undefined })} />}
        {settings.variant === "plain" && settings.ink && weakInkContrast(settings.ink, settings.theme) &&
          <p role="status" className="color-error">Ink may be hard to see on this background.</p>}
        <p className="caption">{template.hasInk || template.accentDefault ? "Only this sticker’s supported colors change." : "This sticker uses fixed artwork colors."}</p>
      </section>
    </div>
    <section className="customizer-panel customizer-export" aria-labelledby="export-heading">
      <div>
        <h2 className="section-heading" id="export-heading">Export</h2>
        <div className="customizer-actions">
          <CopyCode key={jsx} name="React" label="Copy React" variant="primary" code={jsx} showCode={false} />
          <CopyCode key={output.svg} name="SVG" label="Copy SVG" code={output.svg} showCode={false} />
          <Button variant="secondary" disabled={busy} onClick={() => download("svg")}>Download SVG</Button>
          <Button variant="secondary" disabled={busy} onClick={() => download("png")}><StableLabel idle="PNG · 2×" active="Preparing…" showActive={busy} /></Button>
        </div>
        <p className="caption">Transparent exports · PNG {output.pngWidth} × {output.pngHeight} px. Rotation expands the canvas.</p>
        <p role="status" className="customizer-status">{status}</p>
        <p className="caption">Customization and export run in your browser.</p>
      </div>
      <pre className="customizer-code"><code>{jsx}</code></pre>
    </section>
  </>;
}
