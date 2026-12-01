import { FormField } from "./form-field";

export type SelectOption = {
  value: string;
  label: string;
};

export type SelectFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  id?: string;
  name?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

export function SelectField({
  label,
  value,
  onChange,
  options,
  id,
  name,
  helperText,
  error,
  required = false,
  disabled = false,
}: SelectFieldProps) {
  return (
    <FormField
      label={label}
      id={id}
      helperText={helperText}
      error={error}
      required={required}
    >
      {({ id: selectId, describedBy, invalid }) => (
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`ds-input text-ink mt-1.5 min-h-10 w-full rounded-md border px-3 py-2 text-sm transition-[border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-45 ${
            error
              ? "border-danger-dot bg-danger-input"
              : "border-border-strong bg-surface-input"
          }`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
