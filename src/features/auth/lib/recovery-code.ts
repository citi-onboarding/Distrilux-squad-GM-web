const NORMALIZED = /^[A-Z2-7]{10}$/;

export const RECOVERY_CODE_FORMAT_MESSAGE =
  "Digite o código como aparece na lista, por exemplo ABCDE-FGH23.";

/**
 * A recovery code as the list shows it (`XXXXX-XXXXX`), ignoring case, spaces,
 * and hyphens; null when the text cannot be one. `pta-api` answers `400`, not
 * "Código inválido.", to any other format.
 */
export function normalizeRecoveryCode(typed: string): string | null {
  const compact = typed.replace(/[\s-]/g, "").toUpperCase();
  if (!NORMALIZED.test(compact)) return null;
  return `${compact.slice(0, 5)}-${compact.slice(5)}`;
}
