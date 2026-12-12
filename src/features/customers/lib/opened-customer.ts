// The card that opened the sheet, so focus can go back to it on close.
let openedCode: string | null = null;

export function rememberOpenedCustomer(code: string) {
  openedCode = code;
}

/** Returns the remembered code once, then forgets it. */
export function takeOpenedCustomer(): string | null {
  const code = openedCode;
  openedCode = null;
  return code;
}
