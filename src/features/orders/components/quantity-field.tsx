import { useId, type KeyboardEvent } from "react";

export const INVALID_QUANTITY_MESSAGE = "Use número inteiro maior que zero.";

export type QuantityFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  disabled?: boolean;
  compact?: boolean;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
};

/**
 * A text field with the numeric keyboard: the typed text is checked as it is
 * ("2,5" stays invalid), instead of a number field that may drop the comma.
 */
export function QuantityField({
  label,
  value,
  onChange,
  invalid,
  disabled = false,
  compact = false,
  onBlur,
  onKeyDown,
}: QuantityFieldProps) {
  const fieldId = useId();
  const errorId = useId();
  return (
    <>
      <label htmlFor={fieldId} className="sr-only">
        {label}
      </label>
      <input
        id={fieldId}
        type="text"
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className={`ds-input text-ink border-border-strong bg-surface-input rounded-md border text-sm tabular-nums ${
          compact ? "min-h-9 w-20 px-2 text-right" : "min-h-10 w-24 px-3"
        }`}
      />
      {invalid ? (
        <p
          id={errorId}
          className={`text-danger font-medium ${compact ? "text-xs" : "w-full text-[13px]"}`}
        >
          {INVALID_QUANTITY_MESSAGE}
        </p>
      ) : null}
    </>
  );
}
