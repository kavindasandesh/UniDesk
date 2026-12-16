export function isEmailVerificationDisabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.DISABLE_EMAIL_VERIFICATION === "true"
  );
}

export function isDevAuthBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.DEV_BYPASS_AUTH === "true"
  );
}
