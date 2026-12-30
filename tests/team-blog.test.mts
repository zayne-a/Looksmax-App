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
