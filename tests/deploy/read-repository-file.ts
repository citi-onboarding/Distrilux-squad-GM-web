import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Reads a file by its path from the repository root. It resolves a path, not
 * a URL, because the jsdom test environment replaces the global `URL`, which
 * Node's file functions do not accept.
 */
export function readRepositoryFile(path: string): string {
  return readFileSync(
    fileURLToPath(import.meta.resolve(`../../${path}`)),
    "utf8",
  );
}
