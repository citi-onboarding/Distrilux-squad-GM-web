import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { uploadDocument } from "./document-triage-api";

describe("document triage calls", () => {
  it("waits up to 120 s for the upload, while the AI reads the PDF", async () => {
    const request = vi.fn().mockResolvedValue({});
    const client = { request, requestBlob: vi.fn() } as unknown as ApiClient;

    await uploadDocument(
      client,
      new File(["%PDF-1.7"], "pedido.pdf", { type: "application/pdf" }),
    );

    expect(request).toHaveBeenCalledWith(
      "/api/v1/documents",
      expect.objectContaining({ method: "POST", timeoutMs: 120_000 }),
    );
  });
});
