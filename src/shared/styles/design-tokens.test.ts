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

/** Every `@keyframes` block of the stylesheet with the properties it changes. */
function keyframeProperties(css: string): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  const blocks = /@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;

  for (const [, name, body] of css.matchAll(blocks)) {
    if (!name || body === undefined) continue;
    const properties = new Set(
      [...body.matchAll(/([a-z-]+)\s*:/g)].map(
        ([, property]) => property ?? "",
      ),
    );
    found.set(name, properties);
  }

  return found;
}

/** Selectors of the rules that declare a `backdrop-filter`. */
function blurredSelectors(css: string): string[] {
  return [...css.matchAll(/([^{};/]+)\{[^{}]*backdrop-filter\s*:/g)].map(
    ([, selector]) => (selector ?? "").trim(),
  );
}

/** Body of the `@supports not (backdrop-filter: …)` fallback block. */
function blurFallbackBlock(css: string): string {
  const start = css.search(/@supports\s+not\s*\(\s*backdrop-filter\s*:/);
  if (start < 0) return "";
  let depth = 0;
  for (let index = css.indexOf("{", start); index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(start, index + 1);
  }
  return "";
}

// Visual v2 animation performance: only compositor-friendly properties, plus
// the dash offset of SVG strokes.
const ANIMATABLE = new Set(["transform", "opacity", "stroke-dashoffset"]);

describe("design system tokens", () => {
  const colorTokens = parseColorTokens(globalsCss);

  it.each([
    ["background", "#060D1B"],
    ["background-deep", "#040913"],
    ["surface", "#0D1D36"],
    ["brand", "#F6C21A"],
    ["brand-light", "#FFD84D"],
    ["ink", "#EEF3FB"],
    ["ink-secondary", "#C3CFE1"],
    ["ink-muted", "#97A8C2"],
    ["ink-inverse", "#1A1300"],
    ["accent", "#3D8BFF"],
    ["info", "#7FB2FF"],
    ["success", "#5EE6A8"],
    ["warning", "#FFC65C"],
    ["danger", "#FF8A80"],
    ["danger-dot", "#FF5A4F"],
  ])("uses the prototype palette: %s is %s", (token, hex) => {
    expect(colorTokens.get(token)).toBe(hex);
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

  it("declares Saira and Manrope fonts, dark color-scheme, radii, and reduced-motion rules", () => {
    expect(globalsCss).toMatch(/--font-sans\s*:\s*"Manrope Variable"/);
    expect(globalsCss).toMatch(/--font-display\s*:\s*"Saira Variable"/);
    expect(globalsCss).not.toMatch(/Barlow/);
    expect(globalsCss).toMatch(/color-scheme\s*:\s*dark\s*;/);
    expect(globalsCss).toMatch(/--radius-xs\s*:\s*4px\s*;/);
    expect(globalsCss).toMatch(/--radius-sm\s*:\s*6px\s*;/);
    expect(globalsCss).toMatch(/--radius-md\s*:\s*12px\s*;/);
    expect(globalsCss).toMatch(/--radius-lg\s*:\s*16px\s*;/);
    expect(globalsCss).toMatch(/--radius-xl\s*:\s*22px\s*;/);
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

  it("sets the display face at the prototype's 92% width", () => {
    expect(globalsCss).toMatch(
      /--font-display--font-variation-settings\s*:\s*"wdth"\s+92\s*;/,
    );
  });

  it("gives every blurred surface an opaque fallback when blur is unsupported", () => {
    const selectors = blurredSelectors(globalsCss);
    const fallback = blurFallbackBlock(globalsCss);

    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(fallback, `No fallback for ${selector}`).toContain(selector);
    }
  });

  it("finds the keyframes of the stylesheet", () => {
    expect(keyframeProperties(globalsCss).size).toBeGreaterThan(0);
  });

  it.each([...keyframeProperties(globalsCss)])(
    "animates only transform, opacity, or stroke-dashoffset in @keyframes %s",
    (_name, properties) => {
      expect([...properties].filter((p) => !ANIMATABLE.has(p))).toEqual([]);
    },
  );
});

describe("visual v2 polish runs once", () => {
  it.each([".ds-bar-grow", ".ds-trail-in", ".ds-toast-in"])(
    "%s has no infinite animation",
    (selector) => {
      // The last rule for the selector is the effect itself; the earlier one
      // is the reduced-motion override.
      const rules = [
        ...globalsCss.matchAll(
          new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`, "g"),
        ),
      ];
      const rule = rules.at(-1);

      expect(rule?.[1]).toContain("animation:");
      expect(rule?.[1]).not.toContain("infinite");
    },
  );
});

/** Body of the last rule written exactly for `selector`. */
function lastRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rules = [
    ...globalsCss.matchAll(
      new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "g"),
    ),
  ];
  return rules.at(-1)?.[1] ?? "";
}

describe("prototype cards (match-prototype-palette-and-sign-in)", () => {
  const colorTokens = parseColorTokens(globalsCss);

  it("fills cards with the prototype's translucent surface and inner highlight", () => {
    const card = lastRule(".ds-card");
    expect(card).toContain("rgba(13, 29, 54, 0.62)");
    expect(card).toContain("inset 0 1px 0 rgba(255, 255, 255, 0.05)");
    expect(card).toContain("0 18px 50px rgba(0, 0, 0, 0.35)");
  });

  it("draws card borders in the prototype's line colors", () => {
    expect(colorTokens.get("border")).toBe("#182439");
    expect(colorTokens.get("border-elevated")).toBe("#2C3C57");
  });

  it("lights the featured KPI with the prototype's gold corner", () => {
    const featured = lastRule(".ds-kpi-featured");
    expect(featured).toContain("rgba(246, 194, 26, 0.2)");
    expect(featured).toContain("rgba(246, 194, 26, 0.45)");
  });
});

describe("ERP line flow as in the prototype", () => {
  it("runs one short glowing pulse along the line every 3.2 s", () => {
    const pulse = lastRule(".ds-cable-pulse");
    expect(pulse).toContain("stroke-dasharray: 6 94");
    expect(pulse).toContain("3.2s linear infinite");
    expect(pulse).toContain("drop-shadow");
    expect(pulse).not.toContain("non-scaling-stroke");
  });

  it("speeds the pulses up to 0.8 s while a line is charging", () => {
    expect(lastRule('[data-cable="work"] .ds-cable-pulse')).toContain(
      "animation-duration: 0.8s",
    );
  });

  it("moves the pulse along the whole line (pathLength 100)", () => {
    const frames = /@keyframes ds-cable-pulse\s*\{([^]*?)\n\}/.exec(globalsCss);
    expect(frames?.[1]).toContain("stroke-dashoffset: 0");
  });
});
