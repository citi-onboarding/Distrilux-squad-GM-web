import { CustomerProfile } from "@/features/customers/components/customer-profile";
import { sampleCustomer } from "@/features/customers/fixtures/sample-customer";

export function CustomerProfilePrototypePage() {
  return <CustomerProfile customer={sampleCustomer} />;
}
