import { useId } from "react";
import type { ReactNode } from "react";

export type FormFieldRenderProps = {
  id: string;
  describedBy: string | undefined;
  invalid: true | undefined;
};

export type FormFieldProps = {
  label: string;
  id?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  /** Shows " (obrigatório)" after the label of a required field. */
  showRequiredText?: boolean;
  children: (props: FormFieldRenderProps) => ReactNode;
};

export function FormField({
  label,
  id,
  helperText,
  error,
  required = false,
  showRequiredText = true,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helperId = `${fieldId}-helper`;
  const errorId = `${fieldId}-error`;

  const describedByIds = [
    error ? errorId : null,
    helperText ? helperId : null,
  ].filter((item): item is string => item !== null);

  return (
    <div className="flex flex-col">
      <label
        htmlFor={fieldId}
        className="text-ink-muted text-[13px] font-semibold"
      >
        {label}
        {required && showRequiredText ? " (obrigatório)" : ""}
      </label>
      {children({
        id: fieldId,
        describedBy:
          describedByIds.length > 0 ? describedByIds.join(" ") : undefined,
        invalid: error ? true : undefined,
      })}
      {helperText ? (
        <p id={helperId} className="text-ink-muted mt-1.5 text-[13px]">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-danger mt-1.5 text-[13px] font-semibold"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
