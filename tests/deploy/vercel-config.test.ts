import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

interface Rewrite {
  source: string;
  destination: string;
}

interface VercelConfig {
  rewrites?: Rewrite[];
  git?: { deploymentEnabled?: boolean };
}

const config = JSON.parse(readRepositoryFile("vercel.json")) as VercelConfig;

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
