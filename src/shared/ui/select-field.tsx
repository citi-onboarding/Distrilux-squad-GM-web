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
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="border-border-strong bg-surface text-ink mt-2 min-h-10 w-full rounded-md border px-3 py-2 text-base"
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
