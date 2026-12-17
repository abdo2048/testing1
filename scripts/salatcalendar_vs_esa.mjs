/**
 * salatcalendar.com (IAC) vs ESA archive — several Egyptian cities, full year 2026.
 *
 * salatcalendar.com is the International Astronomical Center's consumer site.
 * A session cookie comes from the city page; the table itself is a POST to
 * index.php/app/get_period {from,to}. Coordinates and elevation are printed
 * under each table, so we can re-derive the numbers from first principles.
 *
 * Identity is judged on exact %, never on within-±1 min: Egyptian Delta cities
 * are ~25 km apart and are indistinguishable at the ±1 min level.
 */

import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const BASE = "https://www.salatcalendar.com/index.php";
const PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

// salatcalendar city id -> ESA city_key
// NB: ESA stores city names without hamza/alef-madda (الاسكندرية, اسوان, اسيوط, الاقصر).
// `label` is the report column; `esa` is the key looked up in data/esa.sqlite.
const CITIES = [
  { id: "10751", label: "New Cairo ↔ ESA New Cairo (like for like)", esa: "القاهرة الجديدة" },
  { id: "10751", label: "New Cairo ↔ ESA Cairo (cross-city control)", esa: "القاهرة" },
  { id: "10706", label: "Alexandria", esa: "الاسكندرية" },
  { id: "10710", label: "Tanta", esa: "طنطا" },
  { id: "10711", label: "Asyut", esa: "اسيوط" },
  { id: "10718", label: "Aswan", esa: "اسوان" },
  { id: "10709", label: "Luxor", esa: "الاقصر" },
  { id: "20124", label: "Hurghada", esa: "الغردقة" },
  { id: "10721", label: "Fayyum", esa: "الفيوم" },
];

const toMin = (s) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

const MONTHS = [
  ["01/01/2026", "31/01/2026"], ["01/02/2026", "28/02/2026"],
  ["01/03/2026", "31/03/2026"], ["01/04/2026", "30/04/2026"],
  ["01/05/2026", "31/05/2026"], ["01/06/2026", "30/06/2026"],
  ["01/07/2026", "31/07/2026"], ["01/08/2026", "31/08/2026"],
  ["01/09/2026", "30/09/2026"], ["01/10/2026", "31/10/2026"],
  ["01/11/2026", "30/11/2026"], ["01/12/2026", "31/12/2026"],
];

async function session(id) {
  const page = await fetch(`${BASE}/countries/select_city/${id}`, {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  });
  const cookies = (page.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  const h = await page.text();
  // the daily table footer states the coordinates the site actually used
  const meta = h.match(/طول:[^<]{0,40}عرض:[^<]{0,40}/);
  return { cookies, meta: meta ? meta[0].replace(/\s+/g, " ") : null };
}

async function period(cookies, id, from, to) {
  const r = await fetch(`${BASE}/app/get_period`, {
    method: "POST",
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      "x-requested-with": "XMLHttpRequest",
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      accept: "application/json, text/javascript, */*; q=0.01",
      referer: `${BASE}/countries/select_city/${id}`,
      cookie: cookies,
    },
    body: new URLSearchParams({ from, to }).toString(),
  });
  const j = await r.json();
  const foot = j.html.match(/\*الموقع[\s\S]{0,400}?\*/);
  return {
    rows: [...j.html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)]
      .map((m) =>
        [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
          c[1].replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
        )
      )
      .filter((r) => r.length >= 8 && /^\d{2}\/\d{2}\/\d{4}$/.test(r[1] ?? ""))
      .map((r) => {
        const [d, m, y] = r[1].split("/");
        return { date: `${y}-${m}-${d}`, t: r.slice(3, 9) };
      }),
    footer: foot ? foot[0].replace(/\s+/g, " ").slice(0, 320) : null,
  };
}

const db = new DatabaseSync("data/esa.sqlite");
const out = [];
const summary = [];

for (const c of CITIES) {
  const { cookies } = await session(c.id);
  const theirs = new Map();
  let footer = null;
  for (const [a, b] of MONTHS) {
    const p = await period(cookies, c.id, a, b);
    if (!footer) footer = p.footer;
    for (const r of p.rows) theirs.set(r.date, r);
  }
  const ours = new Map();
  for (const r of db
    .prepare("select * from observations where provider='esa_daily' and city_key=? order by date")
    .all(c.esa)) {
    ours.set(r.date, r);
  }
  const stat = new Map(PRAYERS.map((p) => [p, { n: 0, ex: 0, w1: 0, ds: [] }]));
  let n = 0;
  for (const [date, th] of [...theirs].sort()) {
    const es = ours.get(date);
    if (!es) continue;
    n++;
    PRAYERS.forEach((p, i) => {
      const d = toMin(th.t[i]) - toMin(es[p]);
      const s = stat.get(p);
      s.n++; if (d === 0) s.ex++; if (Math.abs(d) <= 1) s.w1++; s.ds.push(d);
    });
  }
  let te = 0, tw = 0, tn = 0;
  const perPrayer = [];
  for (const p of PRAYERS) {
    const s = stat.get(p);
    te += s.ex; tw += s.w1; tn += s.n;
    perPrayer.push({ p, n: s.n, ex: s.ex, w1: s.w1, mean: s.ds.reduce((a, b) => a + b, 0) / s.n });
  }
  const rec = {
    label: c.label, esa: c.esa, matched: n, footer,
    exactPct: (100 * te) / tn, w1Pct: (100 * tw) / tn, perPrayer,
  };
  summary.push(rec);
  process.stderr.write(`  ${c.id} ${n} days, exact ${rec.exactPct.toFixed(2)}%\n`);}

const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
out.push("# salatcalendar.com (IAC) vs ESA archive — Egyptian cities, 2026");
out.push("");
out.push("salatcalendar.com is run by the International Astronomical Center (IAC) and");
out.push("computes each city from a single coordinate pair plus an elevation correction.");
out.push("ESA computes each city from its own single coordinate pair, with no elevation term.");
out.push("Both are therefore 'the same kind of calculation' and any leftover difference is");
out.push("coordinates, elevation, or rounding — not a different school of astronomy.");
out.push("");
out.push("| city | matched days | exact % | within ±1 min % |");
out.push("|---|---|---|---|");
for (const r of summary) out.push(`| ${r.label} | ${r.matched} | **${f2(r.exactPct)}** | ${f2(r.w1Pct)} |`);
out.push("");
out.push("## Per-prayer detail");
for (const r of summary) {
  out.push("");
  out.push(`### ${r.label}`);
  if (r.footer) out.push(`\nIAC footer as served: \`${r.footer}\`\n`);
  out.push("| prayer | n | exact % | within ±1 | mean diff (min) |");
  out.push("|---|---|---|---|---|");
  for (const p of r.perPrayer) {
    out.push(
      `| ${p.p} | ${p.n} | ${f2((100 * p.ex) / p.n)} | ${f2((100 * p.w1) / p.n)} | ${p.mean >= 0 ? "+" : ""}${f2(p.mean)} |`
    );
  }
}

fs.writeFileSync("reports/salatcalendar-vs-esa.md", out.join("\n") + "\n", "utf8");
fs.writeFileSync("reports/_salatcalendar_vs_esa_summary.json", JSON.stringify(summary, null, 2), "utf8");
console.log(out.join("\n").slice(0, 1500));
