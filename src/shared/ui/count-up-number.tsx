import { useCountUp } from "@/shared/lib/motion/use-count-up";

export type CountUpNumberProps = {
  value: number;
  format: (value: number) => string;
};

/** A figure that counts up; assistive technologies read only the final value. */
export function CountUpNumber({ value, format }: CountUpNumberProps) {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
