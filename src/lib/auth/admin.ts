import "server-only";

export function isRootAdminUserId(userId: string): boolean {
  const rootAdminUserId = process.env.ADMIN_USER_ID?.trim();
  return Boolean(rootAdminUserId) && rootAdminUserId === userId;
}
