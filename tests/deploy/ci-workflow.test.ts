import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

const workflow = readRepositoryFile(".github/workflows/ci-web.yml");

const branchesOf = (event: "push" | "pull_request") =>
  new RegExp(`^  ${event}:\\n    branches: \\[([^\\]]*)\\]`, "m")
    .exec(workflow)?.[1]
    ?.split(",")
    .map((branch) => branch.trim());

const steps = workflow
  .split("\n")
  .filter((line) => /^\s*(?:-\s*)?(?:run|uses):/.test(line));

describe("CI workflow", () => {
  it("only checks the code: no step deploys to Vercel", () => {
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.filter((step) => /vercel/i.test(step))).toEqual([]);
  });

  it("checks pushes to develop and to main, the branch Vercel publishes", () => {
    expect(branchesOf("push")).toEqual(["develop", "main"]);
  });

  it("checks pull requests into develop and the release pull request into main", () => {
    expect(branchesOf("pull_request")).toEqual(["develop", "main"]);
  });
});
