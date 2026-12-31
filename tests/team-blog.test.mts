import assert from "node:assert";
import { cleanPermissions, hasPermission, normaliseTeamPath } from "../src/lib/team-access.ts";
import { blocksToMarkdown, markdownToBlocks, slugify } from "../src/lib/blog-store.ts";

assert.equal(normaliseTeamPath("/admin-v1"), "admin-v1");
assert.equal(normaliseTeamPath("team-x"), "team-x");
assert.equal(normaliseTeamPath("admin"), null);
assert.equal(normaliseTeamPath("blog"), null);
assert.equal(normaliseTeamPath("a"), null);
assert.deepEqual(cleanPermissions(["blogs.edit", "nope", "blogs.edit"]), ["blogs.edit"]);
assert.equal(hasPermission({kind:"mod",id:"1",name:"M",email:"m@x.com",permissions:["blogs.edit"]}, "blogs.publish"), false);
assert.equal(hasPermission({kind:"owner",id:"1",name:"O",email:"o@x.com",permissions:[]}, "team.manage"), true);
assert.equal(slugify("Hello MewMax World!"), "hello-mewmax-world");
const md = blocksToMarkdown([
  {type:"h2",text:"Start"},
  {type:"p",text:"Body"},
  {type:"list",items:["One","Two"]},
  {type:"steps",items:[["First","Do it"]]},
  {type:"callout",title:"Note",text:"Careful"},
], [["Why?","Because."]]);
const parsed = markdownToBlocks(md);
assert.equal(parsed.blocks.length, 5);
assert.deepEqual(parsed.faq, [["Why?","Because."]]);
console.log("team-blog tests pass");

// Team login: code only, shared path (30 Dec 2026 link bug).
import { readFileSync } from "node:fs";
const loginRoute = readFileSync(new URL("../src/app/api/team-login/route.ts", import.meta.url), "utf8");
assert.match(loginRoute, /shouldCreateUser: false/);
assert.doesNotMatch(loginRoute, /shouldCreateUser: true/);
assert.doesNotMatch(loginRoute, /emailRedirectTo/);
assert.match(loginRoute, /ensureConfirmedAuthUser/);
assert.match(loginRoute, /findByPathAndEmail/);
const teamRoute = readFileSync(new URL("../src/app/api/admin/team/route.ts", import.meta.url), "utf8");
assert.doesNotMatch(teamRoute, /members\.some\(\(m\) => m\.path === path/);
assert.doesNotMatch(teamRoute, /invites\.some\(\(i\) => i\.path === path/);
const emailTemplate = readFileSync(new URL("../docs/supabase-team-login-email.html", import.meta.url), "utf8");
assert.match(emailTemplate, /\{\{ \.Token \}\}/);
assert.doesNotMatch(emailTemplate, /ConfirmationURL|TokenHash/);
console.log("team login code-only + shared path tests pass");

// Team invite email: exact door, permissions, steps, honest failure.
import { buildInviteEmail, sendTeamInviteEmail, INVITE_FROM } from "../src/lib/team-invite-email.ts";
const invite = { id:"i1", name:"A<B>", email:"mod@example.com", path:"admin-v1",
  permissions:["blogs.edit","approvals.decide"] as ("blogs.edit"|"approvals.decide")[], status:"pending" as const,
  createdAt:"2026-12-30T00:00:00Z", expiresAt:"2026-12-31T00:00:00Z", createdBy:"owner" };
const mail = buildInviteEmail(invite);
assert.match(mail.html, /https:\/\/mewmax\.xyz\/admin-v1/);
assert.match(mail.html, /Create and edit blog drafts/);
assert.match(mail.html, /Approve or reject submissions/);
assert.match(mail.text, /Enter this exact email: mod@example\.com/);
assert.match(mail.text, /sign-in code arrives by email/i);
assert.doesNotMatch(mail.html, /A<B>/);
assert.equal(INVITE_FROM, "MewMax <noreply@mewmax.xyz>");
const noKey = await sendTeamInviteEmail(invite, {});
assert.equal(noKey.sent, false);
let seen: any = null;
const okSend = await sendTeamInviteEmail(invite, { RESEND_API_KEY: "test-key" }, async (url: any, init: any) => {
  seen = { url, body: JSON.parse(init.body), auth: init.headers.Authorization };
  return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
});
assert.equal(okSend.sent, true);
assert.equal(seen.url, "https://api.resend.com/emails");
assert.equal(seen.body.from, "MewMax <noreply@mewmax.xyz>");
assert.deepEqual(seen.body.to, ["mod@example.com"]);
assert.match(seen.body.html, /admin-v1/);
const refused = await sendTeamInviteEmail(invite, { RESEND_API_KEY: "k" }, async () =>
  new Response(JSON.stringify({ message: "domain not verified" }), { status: 403 }));
assert.equal(refused.sent, false);
assert.match((refused as any).error, /domain not verified/);
console.log("team invite email tests pass");

// Landing: mods without control permissions never land on Growth.
import { canOpenControl, landingPathForPermissions } from "../src/lib/admin-landing.ts";
assert.equal(landingPathForPermissions(["blogs.view", "blogs.edit"]), "/admin/blog");
assert.equal(landingPathForPermissions(["approvals.view"]), "/admin/portal");
assert.equal(landingPathForPermissions(["posts.view"]), "/admin/forum");
assert.equal(landingPathForPermissions(["overview.view"]), "/admin");
assert.equal(landingPathForPermissions(["users.view"]), "/admin");
assert.equal(canOpenControl(["blogs.publish"]), false);
console.log("admin landing tests pass");
assert.equal(landingPathForPermissions(["blogs.edit"]), "/admin/blog");
assert.equal(canOpenControl(["settings.edit"]), true);
assert.equal(canOpenControl(["users.manage"]), true);
console.log("permission group view tests pass");

// User directory tags + filters: source evidence only, App default.
import { classifyUser, cleanCategory, matchesCategory } from "../src/lib/user-tags.ts";
const base = { email:"a@x.com", isAdmin:false, isOwner:false, appOpens:0, scanCount:0, hasDiscord:false, teamStatus:null } as const;
assert.deepEqual(classifyUser({...base, appOpens:3}), ["App user"]);
assert.deepEqual(classifyUser({...base, email:null}), ["App user"]);
assert.deepEqual(classifyUser({...base, hasDiscord:true}), ["Discord"]);
assert.deepEqual(classifyUser({...base, teamStatus:"active"}), ["Team"]);
assert.deepEqual(classifyUser({...base, teamStatus:"pending"}), ["Team invite"]);
assert.deepEqual(classifyUser({...base, isAdmin:true, isOwner:true, appOpens:1}), ["App user","Admin","Owner"]);
assert.deepEqual(classifyUser(base), ["Unclassified"]);
assert.equal(cleanCategory(null), "app");
assert.equal(matchesCategory(["Team"], "app"), false);
assert.equal(matchesCategory(["App user","Team"], "team"), true);
console.log("user tag filter tests pass");

// Blog create: edit permission creates/saves, view alone cannot.
const blogRoute = readFileSync(new URL("../src/app/api/admin/blog/route.ts", import.meta.url), "utf8");
assert.match(blogRoute, /action === "save"[\s\S]*hasPermission\(auth\.actor, "blogs\.edit"\)/);
assert.equal(hasPermission({kind:"mod",id:"1",name:"M",email:"m@x.com",permissions:["blogs.edit"]}, "blogs.edit"), true);
assert.equal(hasPermission({kind:"mod",id:"1",name:"M",email:"m@x.com",permissions:["blogs.view"]}, "blogs.edit"), false);
console.log("blog create permission tests pass");

// Composer races (31 Dec 2026): publish reverted to draft by a stale
// autosave, Saving looped, slug edits left duplicate drafts.
import { isStalePostSave, preservedSaveStatus, readMinsFor } from "../src/lib/blog-store.ts";
assert.equal(isStalePostSave({updatedAt:"2026-12-31T05:00:02.000Z"}, "2026-12-31T05:00:01.000Z"), true);
assert.equal(isStalePostSave({updatedAt:"2026-12-31T05:00:01.000Z"}, "2026-12-31T05:00:01.000Z"), false);
assert.equal(isStalePostSave({updatedAt:"2026-12-31T05:00:01.000Z"}, undefined), false);
assert.equal(preservedSaveStatus({status:"live"}, "draft"), "live");
assert.equal(preservedSaveStatus({status:"scheduled"}, "draft"), "scheduled");
assert.equal(preservedSaveStatus({status:"draft"}, "draft"), "draft");
assert.equal(preservedSaveStatus(null, "draft"), "draft");
assert.equal(readMinsFor(Array(250).fill("word").join(" ")), 1);
const composer = readFileSync(new URL("../src/app/admin/blog/page.tsx", import.meta.url), "utf8");
assert.match(composer, /saveChainRef/);
assert.match(composer, /actingRef/);
assert.match(composer, /crypto\.randomUUID\(\)/);
assert.match(composer, /Math\.round\(wordCount\(md\) \/ 200\)/);
assert.doesNotMatch(composer, /savingRef/);
assert.match(blogRoute, /isStalePostSave/);
assert.match(blogRoute, /deleteDuplicateSlugObjects\(cleaned\.id, cleaned\.slug\)/);
assert.match(blogRoute, /deleteDuplicateSlugObjects\(next\.id, next\.slug\)/);
assert.match(composer, /switchPost/);
assert.match(composer, /current\.id === payload\.id/);
console.log("blog composer race tests pass");
