import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

interface Rewrite {
  source: string;
  destination: string;
}

interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

interface VercelConfig {
  rewrites?: Rewrite[];
  headers?: HeaderRule[];
  git?: { deploymentEnabled?: boolean };
}

const config = JSON.parse(readRepositoryFile("vercel.json")) as VercelConfig;

const fallback = config.rewrites?.slice(1) ?? [];

// The fallback source is a single regular expression group, as Vercel reads it.
const servesPortal = (path: string) =>
  fallback.some(({ source }) => new RegExp(`^${source}$`).test(path));

const headersFor = (source: string) =>
  config.headers?.find((rule) => rule.source === source)?.headers;

describe("Vercel routing", () => {
  it("forwards every /api request to the pta-api test environment, keeping the path", () => {
    expect(config.rewrites?.[0]).toEqual({
      source: "/api/:path*",
      destination: "https://distrilux-api.up.railway.app/api/:path*",
    });
  });

  it("serves the portal for every other path, after the API rewrite", () => {
    expect(fallback).toEqual([
      { source: "/((?!assets/).*)", destination: "/index.html" },
    ]);
    expect(servesPortal("/")).toBe(true);
    expect(servesPortal("/clientes")).toBe(true);
    expect(servesPortal("/clientes/42")).toBe(true);
  });

  it("does not serve the portal for a missing asset, so it answers 404", () => {
    expect(servesPortal("/assets/index-missing.js")).toBe(false);
  });

  it("caches built assets for a year", () => {
    expect(headersFor("/assets/(.*)")).toEqual([
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ]);
  });

  it("never caches the health file", () => {
    expect(headersFor("/health.json")).toEqual([
      { key: "Cache-Control", value: "no-store" },
    ]);
  });

  it("leaves Vercel's Git deployments on, so each push to main is published", () => {
    expect(config.git).toBeUndefined();
  });

  it("keeps the local Vercel folder out of Git, where vercel link writes project IDs", () => {
    const ignored = readRepositoryFile(".gitignore")
      .split("\n")
      .map((line) => line.trim());
    expect(ignored).toContain(".vercel");
  });
});
