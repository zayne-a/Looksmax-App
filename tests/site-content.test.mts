import assert from "node:assert";
import {
  cfCreateDnsRecord, cfListDnsRecords, normaliseSlug,
  normaliseSubdomainLabel, parseLinks, parsePages, renderPageHtml,
  validDnsTarget, validTargetUrl,
} from "../src/lib/site-content.ts";

// Slugs: clean ones pass, reserved/invalid never shadow real routes.
assert.equal(normaliseSlug("Launch"), "launch");
assert.equal(normaliseSlug("/get-app/"), "get-app");
assert.equal(normaliseSlug("admin"), null);
assert.equal(normaliseSlug("kv2"), null);
assert.equal(normaliseSlug("learn"), null);
assert.equal(normaliseSlug("go"), null);
assert.equal(normaliseSlug("bad slug!"), null);
assert.equal(normaliseSlug("-lead"), null);
assert.equal(normaliseSlug(""), null);

// Targets: https and same-site paths only.
assert.equal(validTargetUrl("https://example.com/x"), "https://example.com/x");
assert.equal(validTargetUrl("/learn"), "/learn");
assert.equal(validTargetUrl("//evil.example"), null);
assert.equal(validTargetUrl("javascript:alert(1)"), null);
assert.equal(validTargetUrl("not a url"), null);

// Subdomain labels: www/ad protected.
assert.equal(normaliseSubdomainLabel("api"), "api");
assert.equal(normaliseSubdomainLabel("media.mewmax.xyz"), "media");
assert.equal(normaliseSubdomainLabel("www"), null);
assert.equal(normaliseSubdomainLabel("ad"), null);
assert.equal(validDnsTarget("CNAME", "ea8dce79193a4d84.vercel-dns-017.com"),
  "ea8dce79193a4d84.vercel-dns-017.com");
assert.equal(validDnsTarget("A", "216.198.79.1"), "216.198.79.1");
assert.equal(validDnsTarget("A", "999.1.1.1"), null);
assert.equal(validDnsTarget("CNAME", "not a host"), null);

// Parsing tolerates junk rows.
assert.equal(parsePages([{ slug: "a", title: "A" }, { nope: 1 }, null]).length, 1);
assert.equal(parseLinks([{ slug: "x", target: "https://e.com", clicks: 3 }])[0].clicks, 3);
assert.deepEqual(parsePages("junk"), []);

// Page HTML escapes admin input.
const html = renderPageHtml(
  { slug: "launch", title: "<b>Hi</b>", body: "One\n\n<script>x</script>",
    published: true, updatedAt: "" },
  "https://mewmax.xyz"
);
assert.ok(html.includes("&lt;b&gt;Hi&lt;/b&gt;"));
assert.ok(!html.includes("<script>x</script>"));
assert.ok(html.includes("https://mewmax.xyz/launch"));

// Cloudflare: no token is an honest state, never fake success.
const noToken = await cfListDnsRecords("mewmax.xyz", {} as unknown as NodeJS.ProcessEnv);
assert.equal(noToken.ok, false);
if (!noToken.ok) assert.equal(noToken.state, "no-token");

// Cloudflare: permission failure surfaces as no-permission.
const denied = await cfCreateDnsRecord(
  "mewmax.xyz",
  { type: "CNAME", name: "api.mewmax.xyz", content: "x.vercel-dns-017.com", proxied: false },
  { CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ZONE_ID: "z" } as unknown as NodeJS.ProcessEnv,
  async () => new Response(
    JSON.stringify({ success: false, errors: [{ message: "Authentication error" }] }),
    { status: 403 }
  )
);
assert.equal(denied.ok, false);
if (!denied.ok) assert.equal(denied.state, "no-permission");

// Cloudflare: success returns the created record.
const created = await cfCreateDnsRecord(
  "mewmax.xyz",
  { type: "CNAME", name: "api.mewmax.xyz", content: "x.vercel-dns-017.com", proxied: false },
  { CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ZONE_ID: "z" } as unknown as NodeJS.ProcessEnv,
  async () => new Response(
    JSON.stringify({ success: true, result: {
      id: "1", type: "CNAME", name: "api.mewmax.xyz",
      content: "x.vercel-dns-017.com", proxied: false,
    } }),
    { status: 200 }
  )
);
assert.equal(created.ok, true);
if (created.ok) assert.equal(created.data.name, "api.mewmax.xyz");

console.log("site-content tests pass");
