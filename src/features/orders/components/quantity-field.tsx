import { useId, type KeyboardEvent } from "react";

export const INVALID_QUANTITY_MESSAGE = "Use número inteiro maior que zero.";

export type QuantityFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  /** Written inside the box, so rolls and meters are never confused. */
  unit: string;
  /** Meters: highlighted in the warning tone. */
  highlighted?: boolean;
  /** Extra description read with the field, such as the conversion preview. */
  hint?: string | null;
  /** While saving: keeps the keyboard focus, unlike a disabled field. */
  readOnly?: boolean;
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
  unit,
  highlighted = false,
  hint = null,
  readOnly = false,
  compact = false,
  onBlur,
  onKeyDown,
}: QuantityFieldProps) {
  const fieldId = useId();
  const hintId = useId();
  const errorId = useId();
  const describedBy =
    [hint ? hintId : null, invalid ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const tone = highlighted
    ? "border-warning-border bg-warning-surface ring-1 ring-inset ring-brand/35"
    : "border-border-strong bg-surface-input";

  return (
    <>
      <label htmlFor={fieldId} className="sr-only">
        {label}
      </label>
      <span className="relative inline-flex">
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          value={value}
          readOnly={readOnly}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={`ds-input text-ink rounded-md border text-sm tabular-nums read-only:opacity-60 ${tone} ${
            compact
              ? "min-h-9 w-28 pr-12 pl-2 text-right"
              : "min-h-10 w-32 pr-14 pl-3"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs font-semibold ${
            highlighted ? "text-warning" : "text-ink-muted"
          }`}
        >
          {unit}
        </span>
      </span>
      {hint ? (
        <p
          id={hintId}
          className="text-warning w-full text-[13px] font-semibold"
        >
          {hint}
        </p>
      ) : null}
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
