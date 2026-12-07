import { useSearchParams } from "react-router-dom";

import {
  RETURN_ROUTE_PARAM,
  resolveSignInDestination,
} from "@/features/auth/lib/return-route";
import type { UserRole } from "@/features/auth/types/auth";

/** Where a user of a role goes after signing in on the current `/entrar`. */
export function useSignInDestination(): (role: UserRole) => string {
  const [searchParams] = useSearchParams();
  const requested = searchParams.get(RETURN_ROUTE_PARAM);
  return (role) => resolveSignInDestination(role, requested);
}
