import { normaliseSlug, renderPageHtml } from "@/lib/site-content";
import { resolvePublicSlug } from "@/lib/site-content-store";
import { SITE_URL } from "@/lib/site-url";
import { isAdminHost, normaliseHost } from "@/lib/admin-host";
import { actorFromModSession, findByPath, normaliseTeamPath } from "@/lib/team-access";
import { landingPathForPermissions } from "@/lib/admin-landing";

/**
 * mewmax.xyz/<slug> — team login path, admin-created custom page,
 * or short link. Team paths are owner-chosen (for example
 * /admin-v1) on the main domain only; the owner stays on
 * ad.mewmax.xyz. Existing static routes always win.
 */

function teamLoginHtml(path: string): string {
  const safePath = path.replace(/[^a-z0-9-]/g, "");
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>MewMax team access</title>
<link rel="icon" href="/logo.svg">
<style>
  *{box-sizing:border-box} body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07090d;color:#f2f5f9;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;padding:24px}
  main{width:min(430px,100%);background:#0e1219;border:1px solid #1f2735;border-radius:24px;padding:34px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
  .brand{display:flex;align-items:center;gap:14px;margin-bottom:28px}
  .brand img{width:54px;height:54px;border-radius:15px}
  .brand strong{display:block;font-size:25px;letter-spacing:-.03em}
  .brand span{color:#93a1b3;font-size:14px}
  h1{font-size:30px;line-height:1.08;letter-spacing:-.035em;margin:0 0 10px}
  p{color:#93a1b3;line-height:1.6;margin:0 0 24px}
  label{display:block;font-size:13px;font-weight:800;color:#cbd5e1;margin:16px 0 7px}
  input{width:100%;background:#121826;color:#fff;border:1px solid #263244;border-radius:14px;padding:14px 15px;font-size:16px;outline:none}
  input:focus{border-color:#2dd4bf;box-shadow:0 0 0 3px rgba(45,212,191,.16)}
  #code{letter-spacing:.35em;text-align:center;font-size:24px;font-weight:900}
  button{width:100%;border:0;border-radius:999px;padding:15px 18px;margin-top:20px;background:#2dd4bf;color:#04110e;font-size:16px;font-weight:900;cursor:pointer}
  button:disabled{opacity:.55;cursor:wait}
  .ghost{background:transparent;color:#5eead4;border:1px solid #263244}
  .msg{display:none;border-radius:14px;padding:12px 14px;margin-top:16px;line-height:1.45;font-size:14px}
  .msg.ok{display:block;background:rgba(45,212,191,.12);color:#99f6e4}
  .msg.err{display:block;background:rgba(251,113,133,.12);color:#fecdd3}
  .remember{display:flex;gap:10px;align-items:center;color:#cbd5e1;font-size:14px;margin-top:16px}
  .remember input{width:auto}
  .hidden{display:none}
  .path{color:#5eead4;font-weight:800}
</style>
</head>
<body>
<main>
  <div class="brand"><img src="/logo.svg" alt="MewMax split logo"><div><strong>MewMax</strong><span>Team access</span></div></div>
  <h1>Enter with your email code</h1>
  <p>This is the private team door at <span class="path">mewmax.xyz/${safePath}</span>. Use the exact email the owner invited.</p>
  <form id="requestForm">
    <label for="email">Invited email</label>
    <input id="email" type="email" autocomplete="email" required placeholder="you@example.com">
    <button id="requestBtn" type="submit">Email me a code</button>
  </form>
  <form id="verifyForm" class="hidden">
    <label for="code">Six-digit code</label>
    <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required placeholder="000000">
    <label class="remember"><input id="remember" type="checkbox" checked> Keep me signed in on this browser</label>
    <button id="verifyBtn" type="submit">Open MewMax admin</button>
    <button id="againBtn" class="ghost" type="button">Send a new code</button>
  </form>
  <div id="msg" class="msg" role="status"></div>
</main>
<script>
  const path = ${JSON.stringify(safePath)};
  const msg = document.getElementById('msg');
  const emailEl = document.getElementById('email');
  const show = (text, ok) => { msg.textContent = text; msg.className = 'msg ' + (ok ? 'ok' : 'err'); };
  async function post(body) {
    const res = await fetch('/api/team-login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'That did not work.');
    return data;
  }
  async function requestCode() {
    const btn = document.getElementById('requestBtn');
    btn.disabled = true; btn.textContent = 'Sending code…';
    try {
      const data = await post({ action:'request', path, email: emailEl.value });
      document.getElementById('requestForm').classList.add('hidden');
      document.getElementById('verifyForm').classList.remove('hidden');
      document.getElementById('code').focus();
      show(data.message || 'Code sent. Check your inbox.', true);
    } catch (e) { show(e.message, false); }
    btn.disabled = false; btn.textContent = 'Email me a code';
  }
  document.getElementById('requestForm').addEventListener('submit', (e) => { e.preventDefault(); requestCode(); });
  document.getElementById('againBtn').addEventListener('click', requestCode);
  document.getElementById('verifyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('verifyBtn');
    btn.disabled = true; btn.textContent = 'Checking code…';
    try {
      const data = await post({ action:'verify', path, email: emailEl.value, code: document.getElementById('code').value, remember: document.getElementById('remember').checked });
      show('Signed in. Opening MewMax admin…', true);
      window.location.assign(data.redirect || '/admin');
    } catch (err) {
      show(err.message, false);
      btn.disabled = false; btn.textContent = 'Open MewMax admin';
    }
  });
</script>
</body>
</html>`;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: raw } = await params;
  const host = normaliseHost(
    req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  );
  const teamPath = normaliseTeamPath(raw);
  if (teamPath && !isAdminHost(host)) {
    const { member, invite } = await findByPath(teamPath).catch(() => ({
      member: null,
      invite: null,
    }));
    if (member || invite) {
      const actor = await actorFromModSession(req).catch(() => null);
      if (actor && actor.path === teamPath) {
        return new Response(null, {
          status: 302,
          headers: { Location: landingPathForPermissions(actor.permissions), "Cache-Control": "no-store" },
        });
      }
      return new Response(teamLoginHtml(teamPath), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }
  }

  const slug = normaliseSlug(raw);
  if (!slug) return new Response("Not found", { status: 404 });
  const result = await resolvePublicSlug(slug, true);
  if (result.kind === "page") {
    return new Response(renderPageHtml(result.page, SITE_URL), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  }
  if (result.kind === "link") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: result.link.target,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  return new Response("Not found", { status: 404 });
}
