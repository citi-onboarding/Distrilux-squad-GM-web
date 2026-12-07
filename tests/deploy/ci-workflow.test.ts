import { describe, expect, it } from "vitest";

import { readRepositoryFile } from "./read-repository-file";

const workflow = readRepositoryFile(".github/workflows/ci-web.yml");

describe("CI workflow", () => {
  it("only checks the code: Vercel deploys main through its Git integration", () => {
    expect(workflow).not.toMatch(/vercel/i);
  });
});
