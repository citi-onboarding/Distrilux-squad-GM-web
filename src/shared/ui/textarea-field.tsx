import { FormField } from "./form-field";

export type TextareaFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  rows?: number;
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

export function TextareaField({
  label,
  value,
  onChange,
  id,
  name,
  rows = 3,
  placeholder,
  helperText,
  error,
  required = false,
  disabled = false,
}: TextareaFieldProps) {
  return (
    <FormField
      label={label}
      id={id}
      helperText={helperText}
      error={error}
      required={required}
    >
      {({ id: textareaId, describedBy, invalid }) => (
        <textarea
          id={textareaId}
          name={name}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`ds-input text-ink placeholder:text-ink-subtle mt-1.5 w-full resize-y rounded-md border px-3 py-2.5 text-sm transition-[border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-45 ${
            error
              ? "border-danger-dot bg-danger-input"
              : "border-border-strong bg-surface-input"
          }`}
        />
      )}
    </FormField>
  );
}
