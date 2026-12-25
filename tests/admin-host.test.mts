import assert from "node:assert";
import { adminHostEnforced, allowedAdminHosts, kv2Allowed } from "../src/lib/admin-host.ts";
import { SITE_URL } from "../src/lib/site-url.ts";

assert.equal(SITE_URL, "https://mewmax.xyz");
assert.deepEqual(allowedAdminHosts({}), ["ad.mewmax.xyz"]);
assert.equal(adminHostEnforced({}), true);
assert.equal(kv2Allowed("ad.mewmax.xyz", {}), true);
assert.equal(kv2Allowed("mewmax.xyz", {}), false);
assert.equal(kv2Allowed("looksmax-app-ten.vercel.app", {}), false);
assert.equal(kv2Allowed("mewmax.xyz", { ADMIN_HOST_ENFORCEMENT: "off" }), true);
console.log("admin-host tests pass");
