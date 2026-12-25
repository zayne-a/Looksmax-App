// Submit sitemap URLs to IndexNow (Bing/Yandex). Run after deploy: node scripts/indexnow.mjs
const KEY = "f1e644c650471d26f7a9c129037a9fbf";
const xml = await (await fetch("https://mewmax.xyz/sitemap.xml")).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
for (let i = 0; i < urls.length; i += 1000) {
  const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify({ host: "mewmax.xyz", key: KEY, keyLocation: `https://mewmax.xyz/${KEY}.txt`, urlList: urls.slice(i, i+1000) }) });
  console.log(i, urls.slice(i,i+1000).length, r.status);
}
