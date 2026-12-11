import { useId, useState, type ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { TextField } from "@/shared/ui/text-field";

import { useRegisterContractMutation } from "../api/supply-contracts-queries";
import type {
  ContractCustomer,
  ContractProposal,
} from "../api/supply-contracts-schemas";
import {
  formProblems,
  noticeDeadline,
  originalText,
  saveFailure,
  startForm,
  toRegistration,
  type ContractForm,
} from "../lib/contract-form";

/** The portal's customer search, filled by the page (features stay apart). */
export type RenderContractCustomerSearch = (
  onChoose: (customer: ContractCustomer) => void,
) => ReactNode;

type ProposalKey = keyof Omit<
  ContractProposal,
  "noticeDeadline" | "customerCode"
>;

const FIELD_OF: Record<
  Exclude<keyof ContractForm, "autoRenewal">,
  ProposalKey
> = {
  number: "number",
  startDate: "startDate",
  endDate: "endDate",
  noticeDays: "noticeDays",
  paymentTerms: "paymentTerms",
  volume: "minimumMonthlyVolumeCents",
};

function Notes({
  id,
  proposal,
  field,
  formField,
}: {
  id: string;
  proposal: ContractProposal;
  field: ProposalKey;
  formField: keyof ContractForm;
}) {
  const proposed = proposal[field];
  return (
    <div id={id} className="text-ink-muted mt-1 flex flex-col gap-0.5 text-xs">
      {proposed.excerpt ? (
        <p className="m-0">Do contrato: “{proposed.excerpt}”</p>
      ) : null}
      {proposed.original !== null ? (
        <p className="m-0">
          Antes do aditivo: {originalText(formField, proposed.original)}
        </p>
      ) : null}
      {proposed.value === null && proposed.reason ? (
        <p className="m-0">{proposed.reason}</p>
      ) : null}
    </div>
  );
}

export type ContractCheckFormProps = {
  client: ApiClient;
  documentId: string;
  proposal: ContractProposal;
  hasAmendments: boolean;
  /** The customer the triage matched by CNPJ, if any. */
  matchedCustomer: ContractCustomer | null;
  renderCustomerSearch: RenderContractCustomerSearch;
  onSaved: (number: string) => void;
  onDiscard: () => void;
};

/** The proposed registration, checked field by field (US-020, RN-10). */
export function ContractCheckForm({
  client,
  documentId,
  proposal,
  hasAmendments,
  matchedCustomer,
  renderCustomerSearch,
  onSaved,
  onDiscard,
}: ContractCheckFormProps) {
  const customerTitleId = useId();
  const renewalName = useId();
  const notesId = useId();
  const problemsId = useId();
  const [form, setForm] = useState<ContractForm>(() => startForm(proposal));
  const [chosen, setChosen] = useState<ContractCustomer | null>(null);
  const [searching, setSearching] = useState(matchedCustomer === null);
  const register = useRegisterContractMutation(client);
  const customer = chosen ?? matchedCustomer;
  const problems = formProblems(form, customer);

  function change(field: keyof ContractForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function textField(
    field: Exclude<keyof ContractForm, "autoRenewal">,
    label: string,
    type: "text" | "date" = "text",
  ) {
    return (
      <div>
        <TextField
          label={label}
          type={type}
          value={form[field]}
          onChange={(value) => change(field, value)}
          inputMode={
            field === "noticeDays"
              ? "numeric"
              : field === "volume"
                ? "decimal"
                : undefined
          }
          describedBy={`${notesId}-${field}`}
        />
        <Notes
          id={`${notesId}-${field}`}
          proposal={proposal}
          field={FIELD_OF[field]}
          formField={field}
        />
      </div>
    );
  }

  function save() {
    if (!customer || problems.length > 0) return;
    register.mutate(toRegistration(documentId, form, customer), {
      onSuccess: (contract) => onSaved(contract.number),
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {hasAmendments ? (
        <Banner tone="info">
          Este contrato tem termo aditivo. Valem a vigência e as condições do
          aditivo mais recente.
        </Banner>
      ) : null}
      <Card padding="md">
        <section
          aria-labelledby={customerTitleId}
          className="flex flex-col gap-2 text-sm"
        >
          <h2
            id={customerTitleId}
            className="text-ink m-0 text-base font-semibold"
          >
            Cliente
          </h2>
          {chosen ? (
            <p className="text-ink m-0">
              Cliente escolhido: {chosen.legalName} ({chosen.code})
            </p>
          ) : matchedCustomer ? (
            <div className="flex flex-col">
              <span className="text-ink font-medium">
                {matchedCustomer.legalName}
              </span>
              <span className="text-ink-muted">{matchedCustomer.code}</span>
              <span className="text-ink-subtle text-xs">
                Identificado pelo CNPJ do documento
              </span>
            </div>
          ) : (
            <p className="text-ink-muted m-0">
              Nenhum cliente encontrado. Busque o cliente:
            </p>
          )}
          {searching ? (
            renderCustomerSearch((next) => {
              setChosen(next);
              setSearching(false);
            })
          ) : (
            <div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSearching(true)}
              >
                Buscar outro cliente…
              </Button>
            </div>
          )}
        </section>
      </Card>
      <Card padding="md">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            {textField("number", "Número do contrato")}
          </div>
          {textField("startDate", "Início da vigência", "date")}
          {textField("endDate", "Fim da vigência", "date")}
          {textField("noticeDays", "Aviso prévio (dias)")}
          <fieldset
            className="m-0 border-0 p-0"
            aria-describedby={`${notesId}-autoRenewal`}
          >
            <legend className="text-ink text-sm font-medium">
              Renovação automática
            </legend>
            <div className="mt-2 flex gap-4 text-sm">
              {[
                { value: false, label: "Não" },
                { value: true, label: "Sim" },
              ].map((option) => (
                <label
                  key={option.label}
                  className="text-ink flex items-center gap-2"
                >
                  <input
                    type="radio"
                    name={renewalName}
                    checked={form.autoRenewal === option.value}
                    onChange={() =>
                      setForm((current) => ({
                        ...current,
                        autoRenewal: option.value,
                      }))
                    }
                  />
                  {option.label}
                </label>
              ))}
            </div>
            <Notes
              id={`${notesId}-autoRenewal`}
              proposal={proposal}
              field="autoRenewal"
              formField="autoRenewal"
            />
          </fieldset>
          {textField("paymentTerms", "Prazo de pagamento")}
          {textField("volume", "Volume mínimo mensal (R$)")}
        </div>
        <p className="text-ink mt-4 mb-0 text-sm font-semibold">
          Data limite de aviso: {noticeDeadline(form)}
        </p>
        <p className="text-ink-subtle m-0 text-xs">
          Fim da vigência − aviso prévio.
        </p>
      </Card>
      {register.isError ? (
        <Banner tone="danger" role="alert">
          {saveFailure(register.error)}
        </Banner>
      ) : null}
      {problems.length > 0 ? (
        <ul id={problemsId} className="text-ink-muted m-0 pl-5 text-sm">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={problems.length > 0 || register.isPending}
          aria-describedby={problems.length > 0 ? problemsId : undefined}
          onClick={save}
        >
          Confirmar e salvar contrato
        </Button>
        <Button variant="ghost" onClick={onDiscard}>
          Descartar
        </Button>
      </div>
    </div>
  );
}
