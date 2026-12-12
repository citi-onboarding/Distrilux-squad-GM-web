import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

import { Spinner } from "./spinner";

export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "dark" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "ds-btn-primary border-brand bg-brand text-ink-inverse font-bold hover:border-brand-hover hover:bg-brand-hover",
  secondary:
    "border-border-strong bg-surface-muted text-ink font-semibold hover:border-border-hover hover:bg-surface-hover",
  ghost:
    "border-transparent bg-transparent text-brand font-semibold hover:text-brand-light",
  dark: "border-border-strong bg-background-deep text-ink-strong font-semibold hover:border-border-hover hover:bg-surface-muted",
  danger:
    "border-danger-dot bg-danger-dot text-ink-inverse font-bold hover:opacity-90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 text-[13px]",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-[46px] px-5 text-[15px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border whitespace-nowrap no-underline transition-[background-color,border-color,box-shadow,transform] duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? "w-full" : ""} ${className}`.trim()}
      {...rest}
    >
      {loading ? <Spinner size="sm" /> : null}
      {children}
    </button>
  );
}
