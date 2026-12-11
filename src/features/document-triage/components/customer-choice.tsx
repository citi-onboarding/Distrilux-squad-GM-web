import { useId, useState, type ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";

import type { Triage, TriageCustomer } from "../api/document-triage-schemas";

/** The portal's customer search, inside the user's portfolio (RN-08). */
export type RenderCustomerSearch = (
  onChoose: (customer: TriageCustomer) => void,
) => ReactNode;

export function CustomerFound({ customer }: { customer: TriageCustomer }) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p className="text-ink-muted m-0">Identificado pelo CNPJ do documento</p>
      <p className="text-ink m-0 font-semibold">{customer.legalName}</p>
      <p className="text-ink-muted m-0">
        {customer.code} · {customer.cnpj} · {customer.city}/{customer.state}
      </p>
      <p className="text-ink-muted m-0">carteira de {customer.sellerName}</p>
    </div>
  );
}

export type CustomerChoiceProps = {
  triage: Triage;
  chosen: TriageCustomer | null;
  onChoose: (customer: TriageCustomer) => void;
  renderCustomerSearch: RenderCustomerSearch;
};

/** Found by CNPJ, one of the candidates, or searched: the draft's customer. */
export function CustomerChoice({
  triage,
  chosen,
  onChoose,
  renderCustomerSearch,
}: CustomerChoiceProps) {
  const legendId = useId();
  const { status, match, candidates } = triage.customer;
  const [searching, setSearching] = useState(status === "not_found");
  const searched =
    chosen !== null &&
    chosen.code !== match?.code &&
    !candidates.some((candidate) => candidate.code === chosen.code);

  return (
    <Card title="Cliente" padding="md">
      <div className="flex flex-col gap-3 text-sm">
        {match ? <CustomerFound customer={match} /> : null}
        {status === "candidates" ? (
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend id={legendId} className="text-ink mb-2">
              O documento não tem CNPJ. Ele cita “
              {triage.printed.customerName ?? ""}”. Escolha o cliente:
            </legend>
            {candidates.map((candidate) => (
              <div key={candidate.code} className="flex flex-col">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={legendId}
                    checked={chosen?.code === candidate.code}
                    onChange={() => onChoose(candidate)}
                    aria-describedby={`${legendId}-${candidate.code}`}
                  />
                  {candidate.legalName} ({candidate.code})
                </label>
                <span
                  id={`${legendId}-${candidate.code}`}
                  className="text-ink-muted pl-6"
                >
                  {candidate.city}/{candidate.state} · carteira de{" "}
                  {candidate.sellerName}
                </span>
              </div>
            ))}
          </fieldset>
        ) : null}
        {status === "not_found" ? (
          <p className="text-ink m-0">
            Nenhum cliente encontrado. Busque o cliente:
          </p>
        ) : null}
        {searched ? (
          <p className="text-ink m-0 font-semibold">
            Cliente escolhido: {chosen.legalName} ({chosen.code})
          </p>
        ) : null}
        {searching ? (
          renderCustomerSearch((customer) => {
            onChoose(customer);
            setSearching(false);
          })
        ) : (
          <div>
            <Button variant="secondary" onClick={() => setSearching(true)}>
              Buscar outro cliente…
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
