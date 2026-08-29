import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("accessible link color", () => {
  it("meets WCAG normal-text contrast in both themes", () => {
    const css = readFileSync("app/styles/app.css", "utf8");
    const light = readTheme(css, ":root");
    const dark = readTheme(css, ".dark");

    expect(contrast(light.link, light.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.link, dark.background)).toBeGreaterThanOrEqual(4.5);
  });

  it("does not use the button-fill color for explicit anchors", () => {
    const violations = collectTsxFiles("app").flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return Array.from(
        source.matchAll(
          /<(?:Link|a)\b[^>]{0,800}className="[^"]*text-primary(?:\b|\/)/g,
        ),
        () => file,
      );
    });

    expect(violations).toEqual([]);
  });
});

type Rgb = [number, number, number];

function readTheme(css: string, selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = css.match(
    new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`),
  )?.[1];
  if (!block) throw new Error(`Missing ${selector} theme block`);
  return {
    link: parseOklch(block, "link"),
    background: parseOklch(block, "background"),
  };
}

function parseOklch(block: string, token: string): Rgb {
  const value = block.match(
    new RegExp(`--${token}:\\s*oklch\\(([^)]+)\\)`),
  )?.[1];
  if (!value) throw new Error(`Missing --${token}`);
  const [lightness, chroma, hue] = value.split(/\s+/).map(Number);
  if (lightness === undefined || chroma === undefined || hue === undefined) {
    throw new Error(`Invalid --${token}`);
  }
  return oklchToSrgb(lightness, chroma, hue);
}

function oklchToSrgb(lightness: number, chroma: number, hue: number): Rgb {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(toSrgb) as Rgb;
}

function toSrgb(value: number) {
  const encoded =
    value <= 0.0031308
      ? 12.92 * value
      : 1.055 * Math.max(value, 0) ** (1 / 2.4) - 0.055;
  return Math.min(1, Math.max(0, encoded));
}

function contrast(foreground: Rgb, background: Rgb) {
  const [low, high] = [luminance(foreground), luminance(background)].sort(
    (a, b) => a - b,
  );
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

function luminance(rgb: Rgb) {
  const linear = rgb.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return (
    0.2126 * (linear[0] ?? 0) +
    0.7152 * (linear[1] ?? 0) +
    0.0722 * (linear[2] ?? 0)
  );
}

function collectTsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectTsxFiles(path);
    return entry.isFile() && entry.name.endsWith(".tsx") ? [path] : [];
  });
}
