# Blog composer and team access

Live design, 30 Dec 2026.

## Doors

- Owner admin stays on `ad.mewmax.xyz/kv2`, then `/admin`.
- Mods sign in on the main domain at an owner-chosen path, for
  example `mewmax.xyz/admin-v1`.
- The mod enters the exact invited email, receives a six-digit
  Supabase Auth email code, and lands in the same `/admin`
  dashboard filtered by permissions.
- The chosen path is hiding only. Security is invited email plus
  one-time code plus server-side permission checks on every API.
- Sidebar has one **Team access** item. It opens the full control
  page: invite, permissions, sessions, audit, revoke.
- Revoke marks the mod revoked and deletes every server session
  immediately. Permission changes apply on the next request.

## Storage

The Supabase project has no `blog_posts` or team tables and this
environment has no DDL path, so state is stored as private JSON
objects in the existing private R2 bucket:

- `admin-state/members/<id>.json`
- `admin-state/invites/<id>.json`
- `admin-state/sessions/<sha256-token>.json`
- `admin-state/audit/<timestamp>-<id>.json`
- `blog-posts/<slug>.json`

Hero images upload to the public `mewmax-media` R2 bucket and are
served from `media.mewmax.xyz`. Existing bundled posts seed into
R2 on first admin blog open with identical slugs and content;
data-URI heroes upload to media R2 when possible. Public blog,
post pages, sitemap and RSS merge stored live or scheduled-due
posts over bundled posts, so a storage failure falls back to the
bundled blog instead of blanking it.

`supabase/migrations/2026-12-30-blog-team-access.sql` contains the
equivalent table schema for a future move to Postgres. It is not
required for the R2-backed implementation.

## Permissions

Stored truth is an action list, for example `blogs.edit`,
`blogs.publish`, `approvals.decide`, `posts.delete`,
`users.manage`, `themes.publish`, `settings.edit`, `team.manage`.
Hiding a sidebar item is presentation only; each admin API asks
for its exact permission. Owner bearer tokens are accepted only
on the admin host. Mod session cookies are accepted only on the
main host.

## Blog composer

Desktop admin composer at `/admin/blog`: list, filters, markdown
toolbar, autosave, hero upload, SEO checks, schedule in IST,
publish, trash and restore. Draft, publish and delete are
separate permissions. Publishing updates the stored post and
revalidates `/blog`, the post page, sitemap and RSS. No code push
and no deployment per post.

## Loading

Admin and blog loading states show the real MewMax split logo
(`/logo.svg`) and the MewMax name with skeletons. Never a blank
screen.

## Supabase email sender and template

Verified 30 Dec 2026:

- Supabase Auth email is enabled.
- `mewmax.xyz` cannot yet send branded mail itself: null MX
  (`0 .`), SPF `v=spf1 -all`, DMARC `p=reject`, and no DKIM record
  found. Do not claim a `mewmax.xyz` sender until custom SMTP and
  its DKIM/SPF records are configured and a real code email passes.
- Until then Supabase sends the code from its own configured sender.
  The login code is still Supabase Auth `signInWithOtp` plus
  `verifyOtp`; no fake sender is used in code.
- Code, never a link (fixed 30 Dec 2026 after a real invite sent a
  Confirm sign up LINK): the team-login route pre-creates and
  email-confirms the invited auth user server-side, then calls
  `signInWithOtp` with `shouldCreateUser: false` and no redirect.
  That stops Supabase choosing the Confirm sign up template for a
  new email. Defence in depth: paste
  `docs/supabase-team-login-email.html` into BOTH Supabase Dashboard
  → Authentication → Email Templates → "Magic link or OTP" AND
  "Confirm sign up", subject `Your MewMax admin code` for both.
  The template contains `{{ .Token }}` only: no
  `{{ .ConfirmationURL }}`, no link anywhere. Until both templates
  are pasted, Supabase's default Magic link template can still send
  a link instead of the code.
- One chosen path works for everyone: `/admin-v1` (or any owner
  path) can be given to every invite; login matches path + invited
  email, and inviting a second mod on the same path is allowed.
- For a real MewMax sender, configure custom SMTP in Supabase
  Authentication settings with a verified sending domain, publish
  the provider DKIM and SPF records in Cloudflare, keep DMARC, then
  send a test code to an invited mod and confirm sender, code and
  login before calling it branded.

## Invite confirmation email

Inviting a mod now emails them directly from
`MewMax <noreply@mewmax.xyz>` via Resend (`src/lib/team-invite-email.ts`):
the exact owner-chosen door (for example `https://mewmax.xyz/admin-v1`),
their permissions in plain words, the sign-in steps (open door, enter
the exact invited email, enter the emailed code), and the 24-hour
expiry. It carries no code or secret; the code still comes from
Supabase Auth at sign-in. Pending invites have a **Resend email**
button. If sending fails the invite still saves, the owner sees the
real reason, and the audit log records `team.invite_email_failed`.

Requirement: `RESEND_API_KEY` in Vercel Production env for the
`looksmax-app` project (Resend domain `mewmax.xyz` verified
30 Dec 2026). The NativeMode project's key is a sensitive Vercel
variable and cannot be read back; create a sending-access key in
Resend for `mewmax.xyz` and set it on this project. Never paste the
key in chat or commit it.
