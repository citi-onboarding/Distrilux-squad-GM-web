import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const globalsCss = readFileSync(
  path.resolve(process.cwd(), "src/shared/styles/globals.css"),
  "utf8",
);

function parseColorTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>();
  const pattern = /--color-([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;

  for (const match of css.matchAll(pattern)) {
    const [, name, hex] = match;
    if (name && hex) {
      tokens.set(name, hex.toUpperCase());
    }
  }

  return tokens;
}

function linearizeChannel(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const normalized = hex.replace("#", "");
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);

  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

const textPairs: ReadonlyArray<readonly [string, string]> = [
  ["ink", "background"],
  ["ink", "surface"],
  ["ink", "surface-muted"],
  ["ink", "brand-subtle"],
  ["ink-muted", "background"],
  ["ink-muted", "surface"],
  ["ink-muted", "surface-muted"],
  ["brand-dark", "background"],
  ["brand-dark", "surface"],
  ["brand-dark", "brand-subtle"],
  ["ink-inverse", "brand-dark"],
  ["success", "surface"],
  ["success", "success-subtle"],
  ["warning", "surface"],
  ["warning", "warning-subtle"],
  ["danger", "surface"],
  ["danger", "danger-subtle"],
];

const nonTextPairs: ReadonlyArray<readonly [string, string]> = [
  ["border-strong", "background"],
  ["border-strong", "surface"],
  ["brand-dark", "background"],
  ["brand-dark", "surface"],
];

describe("design system tokens", () => {
  const colorTokens = parseColorTokens(globalsCss);

  it.each(textPairs)(
    "meets WCAG 2.1 AA text contrast (>= 4.5:1) for %s on %s",
    (foreground, background) => {
      const fgHex = colorTokens.get(foreground);
      const bgHex = colorTokens.get(background);

      expect(fgHex, `Missing --color-${foreground} token`).toBeDefined();
      expect(bgHex, `Missing --color-${background} token`).toBeDefined();

      expect(contrastRatio(fgHex!, bgHex!)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(nonTextPairs)(
    "meets WCAG 2.1 AA non-text contrast (>= 3:1) for %s on %s",
    (foreground, background) => {
      const fgHex = colorTokens.get(foreground);
      const bgHex = colorTokens.get(background);

      expect(fgHex, `Missing --color-${foreground} token`).toBeDefined();
      expect(bgHex, `Missing --color-${background} token`).toBeDefined();

      expect(contrastRatio(fgHex!, bgHex!)).toBeGreaterThanOrEqual(3);
    },
  );

  it("declares the Barlow typeface and radius scale tokens", () => {
    expect(globalsCss).toMatch(/--font-sans\s*:[^;]*Barlow/);
    expect(globalsCss).toMatch(/--radius-sm\s*:\s*4px\s*;/);
    expect(globalsCss).toMatch(/--radius-md\s*:\s*8px\s*;/);
    expect(globalsCss).toMatch(/--radius-lg\s*:\s*16px\s*;/);
    expect(globalsCss).toMatch(/--radius-full\s*:\s*9999px\s*;/);
  });
});
