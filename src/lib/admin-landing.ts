/**
 * Where a mod lands after sign-in: their first allowed section,
 * never blindly /admin. The Growth command page loads
 * /api/admin/control, which only allows overview/themes/settings/
 * content/users permissions, so a blogs/posts/approvals-only mod
 * sent to /admin sees "Control API 404" despite a valid login.
 */
const CONTROL_PREFIXES = ["overview.", "themes.", "settings.", "content.", "users."];

export function canOpenControl(permissions: readonly string[]): boolean {
  return (
    permissions.includes("*") ||
    permissions.some((p) => CONTROL_PREFIXES.some((prefix) => p.startsWith(prefix)))
  );
}

export function landingPathForPermissions(
  permissions: readonly string[]
): string {
  if (canOpenControl(permissions)) return "/admin";
  const has = (prefix: string) =>
    permissions.some((p) => p.startsWith(prefix));
  if (has("blogs.")) return "/admin/blog";
  if (has("approvals.")) return "/admin/portal";
  if (has("posts.")) return "/admin/forum";
  if (has("content.")) return "/admin/content";
  if (has("users.")) return "/admin/users";
  if (has("settings.")) return "/admin/settings";
  if (has("android.")) return "/admin/android";
  if (has("team.")) return "/admin/team";
  return "/admin";
}
