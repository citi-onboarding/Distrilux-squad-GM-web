import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

interface Rewrite {
  source: string;
  destination: string;
}

interface VercelConfig {
  rewrites?: Rewrite[];
  git?: { deploymentEnabled?: boolean };
}

// A path, not a URL: the jsdom test environment replaces the global `URL`,
// which Node's file functions do not accept.
const configPath = fileURLToPath(import.meta.resolve("../../vercel.json"));

const config = JSON.parse(readFileSync(configPath, "utf8")) as VercelConfig;

describe("Vercel routing", () => {
  it("forwards every /api request to the pta-api test environment, keeping the path", () => {
    expect(config.rewrites?.[0]).toEqual({
      source: "/api/:path*",
      destination: "https://distrilux-api.up.railway.app/api/:path*",
    });
  });

  it("serves the portal for every other path, after the API rewrite", () => {
    expect(config.rewrites?.slice(1)).toEqual([
      { source: "/(.*)", destination: "/index.html" },
    ]);
  });

  it("does not let Vercel deploy commits by itself", () => {
    expect(config.git?.deploymentEnabled).toBe(false);
  });
});
