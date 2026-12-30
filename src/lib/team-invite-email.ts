import { PERMISSION_CATALOG, type Permission, type TeamInvite } from "./team-access.ts";

/**
 * Team invite email (30 Dec 2026): when the owner invites a mod, the
 * confirmation goes straight to them from noreply@mewmax.xyz via
 * Resend, with the exact owner-chosen login path, their permissions
 * in plain words, and the steps to sign in. The login code itself
 * still comes from Supabase Auth at sign-in time; this email carries
 * no code and no secret, only the door and the instructions.
 *
 * Needs RESEND_API_KEY in the server environment (Vercel Production).
 * Without it the invite is still saved and the owner is told plainly
 * that the email did not send, so they can share the link manually.
 */

export const INVITE_FROM = "MewMax <noreply@mewmax.xyz>";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function permissionLabels(permissions: Permission[]): string[] {
  return permissions.map(
    (id) => PERMISSION_CATALOG.find((p) => p.id === id)?.label ?? id
  );
}

export function buildInviteEmail(invite: TeamInvite): {
  subject: string;
  html: string;
  text: string;
} {
  const loginUrl = `https://mewmax.xyz/${invite.path}`;
  const labels = permissionLabels(invite.permissions);
  const expiry = new Date(invite.expiresAt).toUTCString();
  const subject = "You have MewMax team access";
  const steps = [
    `Open your team door: ${loginUrl}`,
    `Enter this exact email: ${invite.email}`,
    "A sign-in code arrives by email. Enter the code on that page.",
    "You land in the MewMax admin dashboard with only your sections visible.",
  ];
  const text = [
    `Hi ${invite.name},`,
    "",
    "You have been invited to the MewMax team.",
    "",
    "What to do:",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    "Your access:",
    ...(labels.length ? labels.map((l) => `- ${l}`) : ["- No sections yet. Ask the owner."]),
    "",
    `This invite expires ${expiry}. Sign in before then; after that, ask the owner for a fresh invite.`,
    "Keep your login path private. The owner can change or revoke access at any time.",
    "",
    "MewMax",
  ].join("\n");
  const html = `<!doctype html>
<html><body style="margin:0;background:#0b0f0d;font-family:Arial,Helvetica,sans-serif;color:#e8ece9">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <div style="display:flex;align-items:center;gap:12px">
    <img src="https://mewmax.xyz/logo.svg" width="44" height="44" alt="MewMax" style="border-radius:10px">
    <div style="font-size:22px;font-weight:800">MewMax</div>
  </div>
  <h1 style="font-size:26px;margin:28px 0 8px">You have team access, ${esc(invite.name)}</h1>
  <p style="color:#a7b3ab;line-height:1.6;margin:0 0 20px">The owner invited <strong style="color:#e8ece9">${esc(invite.email)}</strong> to help run MewMax. Here is exactly what to do.</p>
  <ol style="line-height:1.9;padding-left:20px;margin:0 0 22px">
    <li>Open your team door: <a href="${loginUrl}" style="color:#5eead4">${loginUrl}</a></li>
    <li>Enter this exact email: <strong>${esc(invite.email)}</strong></li>
    <li>A sign-in code arrives by email. Enter the code on that page.</li>
    <li>You land in the MewMax admin dashboard with only your sections visible.</li>
  </ol>
  <a href="${loginUrl}" style="display:inline-block;background:#5eead4;color:#06231d;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:12px">Open your team door</a>
  <h2 style="font-size:16px;margin:28px 0 10px">Your access</h2>
  <ul style="line-height:1.9;padding-left:20px;margin:0;color:#c9d4cc">
    ${labels.length ? labels.map((l) => `<li>${esc(l)}</li>`).join("") : "<li>No sections yet. Ask the owner.</li>"}
  </ul>
  <p style="color:#a7b3ab;line-height:1.6;margin:24px 0 0">This invite expires ${esc(expiry)}. Sign in before then; after that, ask the owner for a fresh invite. Keep your login path private. The owner can change or revoke access at any time.</p>
</div>
</body></html>`;
  return { subject, html, text };
}

export type InviteEmailResult =
  | { sent: true; id: string | null }
  | { sent: false; error: string };

export async function sendTeamInviteEmail(
  invite: TeamInvite,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<InviteEmailResult> {
  const key = env.RESEND_API_KEY?.trim();
  if (!key)
    return { sent: false, error: "RESEND_API_KEY is not set on the server." };
  const { subject, html, text } = buildInviteEmail(invite);
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: INVITE_FROM,
        to: [invite.email],
        reply_to: "mewmaxapp@gmail.com",
        subject,
        html,
        text,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };
    if (!res.ok)
      return {
        sent: false,
        error: `Resend refused the email (${res.status}${json.message ? `: ${json.message}` : ""}).`,
      };
    return { sent: true, id: json.id ?? null };
  } catch {
    return { sent: false, error: "Could not reach Resend to send the email." };
  }
}
