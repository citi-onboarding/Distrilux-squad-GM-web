import type { HTMLAttributes, ReactNode } from "react";

import { FormField } from "./form-field";

export type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  type?: "text" | "search" | "email" | "password" | "number" | "date";
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  showRequiredText?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  /** Which on-screen keyboard to show, such as `numeric` for codes. */
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  /** Ids of more text that describes the field, read after the helper. */
  describedBy?: string;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
};

export function TextField({
  label,
  value,
  onChange,
  id,
  name,
  type = "text",
  placeholder,
  helperText,
  error,
  required = false,
  showRequiredText = true,
  disabled = false,
  autoComplete,
  inputMode,
  maxLength,
  describedBy: extraDescribedBy,
  leadingIcon,
  trailingAction,
}: TextFieldProps) {
  return (
    <FormField
      label={label}
      id={id}
      helperText={helperText}
      error={error}
      required={required}
      showRequiredText={showRequiredText}
    >
      {({ id: inputId, describedBy, invalid }) => (
        <div className="relative mt-1.5">
          {leadingIcon ? (
            <span
              aria-hidden="true"
              className="text-ink-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            >
              {leadingIcon}
            </span>
          ) : null}
          <input
            id={inputId}
            name={name}
            type={type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            autoComplete={autoComplete}
            inputMode={inputMode}
            maxLength={maxLength}
            aria-invalid={invalid}
            aria-describedby={
              [describedBy, extraDescribedBy].filter(Boolean).join(" ") ||
              undefined
            }
            className={`ds-input text-ink placeholder:text-ink-subtle min-h-[46px] w-full rounded-md border py-2 text-[15px] transition-[border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-45 ${
              leadingIcon ? "pl-10" : "pl-3"
            } ${trailingAction ? "pr-12" : "pr-3"} ${
              error
                ? "border-danger-dot bg-danger-input"
                : "border-border-strong"
            }`}
          />
          {trailingAction ? (
            <div className="absolute top-1/2 right-1.5 -translate-y-1/2">
              {trailingAction}
            </div>
          ) : null}
        </div>
      )}
    </FormField>
  );
}
