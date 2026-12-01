import { PortalShell } from "@/app/portal-shell";
import { CustomerProfile } from "@/features/customers/components/customer-profile";
import { sampleCustomer } from "@/features/customers/fixtures/sample-customer";

export function CustomerProfilePrototypePage() {
  return (
    <PortalShell>
      <CustomerProfile customer={sampleCustomer} />
    </PortalShell>
  );
}
