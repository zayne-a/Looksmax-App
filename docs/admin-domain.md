# Admin subdomain: ad.<domain>/kv2

Rule (Zayne, 2026-12-25): direct `/kv2` on the main public host must
not work. Admin login lives only at `ad.<domain>/kv2`.

## Current state: transition, not enforced yet

Live host is `looksmax-app-ten.vercel.app`. An `ad.` subdomain cannot
exist under `vercel.app`, so enforcing today would lock the owner out
completely. Code is ready and tested (`src/proxy.ts`,
`src/lib/admin-host.ts`); enforcement switches on automatically the
moment `ADMIN_HOSTS` is configured. Until then `/kv2` answers with
header `x-admin-host-mode: transition`.

## Exact steps to enforce

1. Buy/connect the domain (planned `mewmax.ai`) and put DNS in
   Cloudflare.
2. In the MewMax Vercel project, add domains `mewmax.ai`,
   `www.mewmax.ai` and `ad.mewmax.ai`.
3. Create the DNS records Vercel shows for each domain in Cloudflare
   (apex A record, `www` and `ad` CNAMEs to the Vercel target).
   Keep `ad` DNS-only (grey cloud) until Vercel SSL is issued, then
   proxy it if Cloudflare Access will front it.
4. Wait for Vercel to show all three domains valid with SSL.
5. Set Vercel env vars on the MewMax project:
   - `ADMIN_HOSTS=ad.mewmax.ai`
   - `ADMIN_HOST_ENFORCEMENT=on`
6. Redeploy. Verify:
   - `https://mewmax.ai/kv2` returns 404.
   - `https://ad.mewmax.ai/kv2` loads admin login.
   - `https://ad.mewmax.ai/admin` still blocks non-admins.
7. Then put Cloudflare Access in front of `ad.mewmax.ai` for the
   second lock (email/MFA at the edge).

`/admin` and every admin API keep the existing `is_admin` check
regardless of host. Host gating is the door location, never the
security itself.
