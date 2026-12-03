export type SpinnerProps = {
  size?: "sm" | "md";
  label?: string;
  className?: string;
};

const sizeClasses: Record<"sm" | "md", string> = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
};

export function Spinner({ size = "sm", label, className = "" }: SpinnerProps) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`ds-spin inline-block flex-none rounded-full border-2 border-current border-t-transparent ${sizeClasses[size]} ${className}`.trim()}
    />
  );
}
