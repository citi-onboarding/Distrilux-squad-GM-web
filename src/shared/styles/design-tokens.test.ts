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
  ["ink", "background-deep"],
  ["ink", "surface"],
  ["ink", "surface-input"],
  ["ink", "surface-elevated"],
  ["ink", "surface-muted"],
  ["ink", "surface-hover"],
  ["ink-strong", "background"],
  ["ink-strong", "background-deep"],
  ["ink-strong", "surface"],
  ["ink-strong", "surface-elevated"],
  ["ink-strong", "surface-muted"],
  ["ink-secondary", "background"],
  ["ink-secondary", "surface"],
  ["ink-secondary", "surface-elevated"],
  ["ink-secondary", "surface-muted"],
  ["ink-muted", "background"],
  ["ink-muted", "surface"],
  ["ink-muted", "surface-elevated"],
  ["ink-muted", "surface-muted"],
  ["ink-subtle", "background"],
  ["ink-subtle", "surface"],
  ["ink-subtle", "surface-header"],
  ["ink-subtle", "surface-input"],
  ["ink-subtle", "surface-muted"],
  ["brand", "background"],
  ["brand", "background-deep"],
  ["brand", "surface"],
  ["brand", "surface-muted"],
  ["brand", "brand-subtle"],
  ["brand-light", "background"],
  ["brand-light", "surface"],
  ["ink-inverse", "brand"],
  ["ink-inverse", "brand-hover"],
  ["ink-inverse", "danger-dot"],
  ["info", "surface"],
  ["info", "info-subtle"],
  ["success", "surface"],
  ["success", "success-subtle"],
  ["warning", "surface"],
  ["warning", "warning-subtle"],
  ["warning", "warning-surface"],
  ["danger", "surface"],
  ["danger", "danger-subtle"],
  ["danger", "danger-input"],
  ["paper-ink", "paper"],
];

const nonTextPairs: ReadonlyArray<readonly [string, string]> = [
  ["border-strong", "background"],
  ["border-strong", "surface"],
  ["border-strong", "surface-input"],
  ["border-strong", "surface-muted"],
  ["brand", "background"],
  ["brand", "surface"],
  ["brand", "surface-input"],
  ["danger-dot", "danger-input"],
  ["danger-dot", "surface"],
];

describe("design system tokens", () => {
  const colorTokens = parseColorTokens(globalsCss);

  it("declares the core dark navy and electric gold identity colors", () => {
    expect(colorTokens.get("background")).toBe("#081428");
    expect(colorTokens.get("background-deep")).toBe("#050C18");
    expect(colorTokens.get("surface")).toBe("#0B1C35");
    expect(colorTokens.get("brand")).toBe("#F2B705");
    expect(colorTokens.get("ink")).toBe("#EAF0F8");
    expect(colorTokens.get("ink-inverse")).toBe("#0D2240");
  });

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

  it("declares Barlow and Barlow Semi Condensed fonts, dark color-scheme, radii, and reduced-motion rules", () => {
    expect(globalsCss).toMatch(/--font-sans\s*:[^;]*Barlow/);
    expect(globalsCss).toMatch(/--font-display\s*:[^;]*Barlow Semi Condensed/);
    expect(globalsCss).toMatch(/color-scheme\s*:\s*dark\s*;/);
    expect(globalsCss).toMatch(/--radius-xs\s*:\s*4px\s*;/);
    expect(globalsCss).toMatch(/--radius-sm\s*:\s*6px\s*;/);
    expect(globalsCss).toMatch(/--radius-md\s*:\s*10px\s*;/);
    expect(globalsCss).toMatch(/--radius-lg\s*:\s*12px\s*;/);
    expect(globalsCss).toMatch(/--radius-xl\s*:\s*14px\s*;/);
    expect(globalsCss).toMatch(/--radius-full\s*:\s*9999px\s*;/);
    expect(globalsCss).toMatch(/--spacing-page-x-sm\s*:\s*16px\s*;/);
    expect(globalsCss).toMatch(/--spacing-page-x\s*:\s*32px\s*;/);
    expect(globalsCss).toMatch(/--spacing-page-y\s*:\s*28px\s*;/);
    expect(globalsCss).toMatch(/--spacing-page-bottom\s*:\s*64px\s*;/);
    expect(globalsCss).toMatch(/--spacing-section\s*:\s*24px\s*;/);
    expect(globalsCss).toMatch(/--spacing-card\s*:\s*20px\s*;/);
    expect(globalsCss).toMatch(/--spacing-card-lg\s*:\s*24px\s*;/);
    expect(globalsCss).toMatch(/--spacing-field\s*:\s*16px\s*;/);
    expect(globalsCss).toMatch(/--spacing-sidebar\s*:\s*248px\s*;/);
    expect(globalsCss).toMatch(/--spacing-topbar\s*:\s*64px\s*;/);
    expect(globalsCss).toMatch(/--spacing-content-max\s*:\s*1360px\s*;/);
    expect(globalsCss).toMatch(/--spacing-control\s*:\s*40px\s*;/);
    expect(globalsCss).toMatch(/\.ds-skeleton/);
    expect(globalsCss).toMatch(
      /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/,
    );
  });
});
