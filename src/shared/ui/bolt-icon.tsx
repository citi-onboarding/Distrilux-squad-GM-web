/** The brand bolt, decorative. */
export function BoltIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      data-bolt
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="flex-none"
    >
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor" />
    </svg>
  );
}
