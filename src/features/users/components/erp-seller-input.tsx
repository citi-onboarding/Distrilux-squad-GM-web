import { useId } from "react";

import { FormField } from "@/shared/ui/form-field";

export type ErpSellerInputProps = {
  value: string;
  onChange: (value: string) => void;
  suggestions: readonly string[];
  error?: string;
  disabled?: boolean;
};

/**
 * Allows picking a synced ERP seller name via native autocomplete or typing
 * an exact ERP seller name before the first synchronization populates customers.
 */
export function ErpSellerInput({
  value,
  onChange,
  suggestions,
  error,
  disabled = false,
}: ErpSellerInputProps) {
  const datalistId = useId();
  const hasSuggestions = suggestions.length > 0;

  return (
    <FormField
      label="Vendedor do ERP"
      helperText={
        hasSuggestions
          ? "Escolha um vendedor sincronizado ou digite o nome exato como aparece no ERP."
          : "Digite o nome completo exatamente como o vendedor aparece no ERP."
      }
      error={error}
      required
    >
      {({ id, describedBy, invalid }) => (
        <div className="mt-1.5">
          <input
            id={id}
            name="vendedorErp"
            type="text"
            list={hasSuggestions ? datalistId : undefined}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Ex.: Carla Menezes"
            maxLength={160}
            required
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={`ds-input text-ink placeholder:text-ink-subtle min-h-10 w-full rounded-md border px-3 py-2 text-sm transition-[border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-45 ${
              error
                ? "border-danger-dot bg-danger-input"
                : "border-border-strong bg-surface-input"
            }`}
          />
          {hasSuggestions ? (
            <datalist id={datalistId}>
              {suggestions.map((seller) => (
                <option key={seller} value={seller} />
              ))}
            </datalist>
          ) : null}
        </div>
      )}
    </FormField>
  );
}
