# Admin subdomain: ad.mewmax.xyz/kv2

Rule (Zayne, 2026-12-25): direct `/kv2` on the main public host must
not work. Admin login lives only at `ad.mewmax.xyz/kv2`.

## Current state: live and enforced

- `mewmax.xyz` bought at Hostinger 2026-12-25, DNS in Cloudflare
  (nameservers emma/terry.ns.cloudflare.com), Vercel origin.
- `www.mewmax.xyz` redirects to apex. `ad.mewmax.xyz` serves the
  same Vercel project for the admin door.
- Code defaults enforce the host gate with no env dependency:
  `src/lib/admin-host.ts` defaults `ADMIN_HOSTS=ad.mewmax.xyz`,
  enforcement on. `ADMIN_HOST_ENFORCEMENT=off` is emergency escape
  only. Setting the env vars explicitly in Vercel is still good
  hygiene when team access allows.
- Canonical origin defaults to `https://mewmax.xyz` in
  `src/lib/site-url.ts`; `NEXT_PUBLIC_SITE_URL` overrides for a
  future domain switch.
- Legacy `looksmax-app-ten.vercel.app` page GET/HEAD requests 308
  to mewmax.xyz via `src/proxy.ts`. `/api/*` is excluded so the
  phone app scan API base keeps working until moved by config.

## Verify after deploy

- `https://mewmax.xyz/` 200, canonical mewmax.xyz.
- `https://mewmax.xyz/kv2` 404.
- `https://ad.mewmax.xyz/kv2` 200 admin login.
- `https://looksmax-app-ten.vercel.app/` 308 to mewmax.xyz.
- Sitemap and robots list mewmax.xyz URLs only.

## Still later

- Cloudflare Access in front of `ad.mewmax.xyz` (email/MFA edge lock).
- Registrar transfer Hostinger to Cloudflare after lock, around
  2027-02-22. Auto-renew was off at purchase check; turn it on.
- R2 buckets, Turnstile, Web Analytics activation per
  docs/cloudflare-r2.md.

`/admin` and every admin API keep the existing `is_admin` check
regardless of host. Host gating is the door location, never the
security itself.
