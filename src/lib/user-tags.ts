export type UserCategory = "app" | "discord" | "team" | "admins" | "all";
export type UserTag = "App user" | "Discord" | "Team" | "Team invite" | "Team revoked" | "Admin" | "Owner" | "Unclassified";

export interface UserTagSignals {
  email: string | null;
  isAdmin: boolean;
  isOwner: boolean;
  appOpens: number;
  scanCount: number;
  hasDiscord: boolean;
  teamStatus: "active" | "pending" | "revoked" | null;
}

export function classifyUser(s: UserTagSignals): UserTag[] {
  const tags: UserTag[] = [];
  // App evidence only: recorded app opens, a face scan, or an anonymous
  // guest account (only the app creates those). A bare email profile is
  // not assumed to be an app user: team invites and Discord portal
  // sign-ins create those too.
  if (s.appOpens > 0 || s.scanCount > 0 || !s.email) tags.push("App user");
  if (s.hasDiscord) tags.push("Discord");
  if (s.teamStatus === "active") tags.push("Team");
  if (s.teamStatus === "pending") tags.push("Team invite");
  if (s.teamStatus === "revoked") tags.push("Team revoked");
  if (s.isAdmin || s.isOwner) tags.push("Admin");
  if (s.isOwner) tags.push("Owner");
  if (tags.length === 0) tags.push("Unclassified");
  return tags;
}

export function matchesCategory(tags: UserTag[], category: UserCategory): boolean {
  if (category === "all") return true;
  if (category === "app") return tags.includes("App user");
  if (category === "discord") return tags.includes("Discord");
  if (category === "team") return tags.some((t) => t.startsWith("Team"));
  return tags.includes("Admin") || tags.includes("Owner");
}

export function cleanCategory(input: string | null): UserCategory {
  return input === "discord" || input === "team" || input === "admins" || input === "all"
    ? input
    : "app";
}
