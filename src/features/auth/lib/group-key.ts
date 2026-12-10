/** Groups the authenticator key in blocks of 4 so it is easier to type. */
export function groupKey(secret: string): string {
  return secret.match(/.{1,4}/g)?.join(" ") ?? secret;
}
