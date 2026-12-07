import "server-only";

export function isAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean,
): boolean {
  if (!email || !emailVerified) return false;

  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLocaleLowerCase("en-US"))
    .filter(Boolean);

  return allowedEmails.includes(email.trim().toLocaleLowerCase("en-US"));
}
