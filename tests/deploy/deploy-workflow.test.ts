import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { readRepositoryFile } from "./read-repository-file";

interface Step {
  uses?: string;
  run?: string;
  env?: Record<string, string>;
}

interface Job {
  needs?: string | string[];
  if?: string;
  concurrency?: { group?: string; "cancel-in-progress"?: boolean };
  env?: Record<string, string>;
  steps?: Step[];
}

interface Workflow {
  concurrency?: { group?: string; "cancel-in-progress"?: boolean | string };
  jobs: Record<string, Job | undefined>;
}

const workflow = parse(
  readRepositoryFile(".github/workflows/ci-web.yml"),
) as Workflow;
const deploy = workflow.jobs.deploy;
const vercelCommands = (deploy?.steps ?? [])
  .map((step) => step.run ?? "")
  .filter((run) => run.includes("vercel"));

describe("deploy after CI", () => {
  it("deploys only after the CI checks pass", () => {
    expect(deploy?.needs).toEqual(["quality"]);
  });

  it("deploys only for a push or a manual start on develop", () => {
    expect(deploy?.if).toBe(
      "github.ref == 'refs/heads/develop' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')",
    );
  });

  it("never runs two deploys at the same time", () => {
    expect(deploy?.concurrency).toEqual({
      group: "deploy-web-test",
      "cancel-in-progress": false,
    });
  });

  it("cancels older CI runs only for pull requests", () => {
    expect(workflow.concurrency?.["cancel-in-progress"]).toBe(
      "${{ github.event_name == 'pull_request' }}",
    );
  });

  it("checks out the same commit as the CI job", () => {
    const checkout = (job: Job | undefined) =>
      job?.steps?.find((step) => step.uses?.startsWith("actions/checkout@"));

    expect(checkout(deploy)).toBeDefined();
    expect(checkout(deploy)).toEqual(checkout(workflow.jobs.quality));
  });

  it("pulls the production settings, builds, and deploys the prebuilt output with the pinned CLI", () => {
    expect(vercelCommands).toEqual([
      'pnpm dlx vercel@66.6.0 pull --yes --environment=production --token="$VERCEL_TOKEN"',
      'pnpm dlx vercel@66.6.0 build --prod --token="$VERCEL_TOKEN"',
      'pnpm dlx vercel@66.6.0 deploy --prebuilt --prod --token="$VERCEL_TOKEN"',
    ]);
  });

  it("reads the Vercel token, organization, and project from GitHub secrets", () => {
    expect(deploy?.env).toEqual({
      VERCEL_TOKEN: "${{ secrets.VERCEL_TOKEN }}",
      VERCEL_ORG_ID: "${{ secrets.VERCEL_ORG_ID }}",
      VERCEL_PROJECT_ID: "${{ secrets.VERCEL_PROJECT_ID }}",
    });
  });
});
