import { useState } from "react";

const SIX_DIGITS = /^\d{6}$/;

export const SIX_DIGITS_MESSAGE = "Digite os 6 números que aparecem no app.";

/** Whether the typed text is the 6 digits of the authenticator app. */
export function isSixDigitCode(typed: string): boolean {
  return SIX_DIGITS.test(typed);
}

/**
 * The value and the inline error of a second-factor code field. A refused
 * code (`failureCount` grows) clears the field for another try, adjusting
 * state while rendering, as React recommends, instead of an effect.
 */
export function useCodeField(failureCount: number) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [seenFailures, setSeenFailures] = useState(failureCount);

  if (failureCount !== seenFailures) {
    setSeenFailures(failureCount);
    setValue("");
  }

  return {
    value,
    error,
    change(next: string) {
      setValue(next);
      setError(undefined);
    },
    refuse(message: string) {
      setError(message);
    },
    clear() {
      setValue("");
      setError(undefined);
    },
  };
}
