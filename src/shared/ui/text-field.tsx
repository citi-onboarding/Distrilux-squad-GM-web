import { FormField } from "./form-field";

export type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  type?: "text" | "search" | "email";
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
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
}: TextFieldProps) {
  return (
    <FormField
      label={label}
      id={id}
      helperText={helperText}
      error={error}
      required={required}
    >
      {({ id: inputId, describedBy, invalid }) => (
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="border-border-strong bg-surface text-ink placeholder:text-ink-muted mt-2 min-h-10 w-full rounded-md border px-3 py-2 text-base"
        />
      )}
    </FormField>
  );
}
