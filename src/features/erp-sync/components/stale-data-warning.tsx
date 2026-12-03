import { Banner } from "@/shared/ui/banner";

import { getStaleWarning } from "../lib/format-erp-sync";
import type { ErpSyncResource, ErpSyncStatus } from "../types/erp-sync";

export type StaleDataWarningProps = {
  status: ErpSyncStatus | undefined;
  resources: readonly ErpSyncResource[];
};

export function StaleDataWarning({ status, resources }: StaleDataWarningProps) {
  const message = getStaleWarning(status, resources);
  if (!message) return null;

  return (
    <Banner tone="warning" role="status">
      {message}
    </Banner>
  );
}
