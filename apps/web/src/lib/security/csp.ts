export function buildCsp({
  isDev,
  nonce,
}: {
  isDev: boolean;
  nonce?: string;
}): string {
  const scriptParts = ["script-src", "'self'"];
  if (nonce) {
    scriptParts.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  }
  if (isDev) {
    scriptParts.push("'unsafe-eval'");
  }

  return [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    scriptParts.join(" "),
    "font-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
