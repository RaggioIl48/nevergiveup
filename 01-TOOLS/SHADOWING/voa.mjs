// VOA Learning English: its own text and MP3s are public domain; stories crediting wire services are skipped.
const UA = { "user-agent": "Mozilla/5.0 (Upword shadowing builder)" };
const BASE = "https://learningenglish.voanews.com";

const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&rsquo;|&lsquo;/g, "’")
  .replace(/&quot;|&ldquo;|&rdquo;/g, "\"").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/\s+/g, " ").trim();

// VOA's servers drop some connections during long runs, so each request gets a few tries.
export async function fetchRetry(url, tries = 4) {
  for (let n = 1; ; n += 1) {
    try {
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return res;
    } catch (e) {
      if (n >= tries) throw e;
      await new Promise((r) => setTimeout(r, 2000 * n));
    }
  }
}

export async function getHtml(url) {
  return (await fetchRetry(url)).text();
}

export async function listStories(zone) {
  const html = await getHtml(`${BASE}/z/${zone}`);
  return [...new Set([...html.matchAll(/href="(\/a\/[^"]+\/\d+\.html)"/g)].map((m) => BASE + m[1]))];
}

export async function fetchVoa(url) {
  const html = await getHtml(url);
  const title = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || "");
  const mp3Url = [...html.matchAll(/https:\/\/voa-audio\.voanews\.eu\/[^"&?\s]+\.mp3/g)].map((m) => m[0]).find((u) => !u.endsWith("_hq.mp3")) || null;
  const start = html.indexOf('class="wsw"');
  const stop = html.indexOf("Words in This Story", start);
  const body = html.slice(start, stop > 0 ? stop : undefined);
  const paragraphs = [...body.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1])).filter((p) => p && !/^_+$/.test(p) && !/^I’m .+\.$|^I'm .+\.$/.test(p));
  const wireCredit = /Associated Press|Reuters|\bAFP\b|Agence France/i.test(body);
  return { title, mp3Url, paragraphs, wireCredit };
}
