import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";

/**
 * A customer screen that could not load: with `retry` for a failure that may
 * pass, or a link back to Clientes for a refusal (another portfolio, unknown code).
 */
export function CustomerLoadProblem({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <EmptyState
      description={message}
      action={
        retry ? (
          <Button variant="primary" onClick={retry}>
            Tentar novamente
          </Button>
        ) : (
          <Link
            to="/clientes"
            className="text-brand hover:text-brand-light font-semibold"
          >
            Voltar para Clientes
          </Link>
        )
      }
    />
  );
}
