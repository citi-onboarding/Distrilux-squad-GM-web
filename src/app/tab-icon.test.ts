import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function projectFile(relative: string): string {
  return readFileSync(path.resolve(process.cwd(), relative), "utf8");
}

describe("browser tab icon (visual v2)", () => {
  it("declares the seal as the browser tab icon", () => {
    expect(projectFile("index.html")).toMatch(
      /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="\/favicon\.svg"\s*\/>/,
    );
    const seal = projectFile("public/favicon.svg");
    expect(seal).toMatch(/^<svg[^>]*viewBox="0 0 64 64"/);
    // Only the official navy and gold: never the prototype's #f6c21a.
    const colors = [
      ...seal.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{6})"/g),
    ].map(([, color]) => color);
    expect(colors.length).toBeGreaterThan(0);
    expect(new Set(colors)).toEqual(new Set(["#0B1A33", "#F6C21A", "#060D1B"]));
  });
});
