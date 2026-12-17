/**
 * Harvest salatcalendar.com (IAC) per-city 2026 tables and compare with ESA.
 *
 * Why the two-step dance: salatcalendar does NOT honour the city id in
 * /countries/select_city/<id>. That path 307-redirects home and leaves the
 * `user_location` cookie at whatever IP geolocation produced (for this machine,
 * New Cairo). The only working setter is
 *
 *     POST /index.php/app/set_location
 *     userLat=<deg>&userLng=<deg>&geoData[lat]=..&geoData[lng]=..&geoData[name]=..
 *
 * which snaps the submitted point onto the site's own city record and echoes
 * that record back (id / City / Latitude / Longitude / Altitude / TimeZone).
 * So we feed it ESA's own inverted per-city coordinate and read back the IAC
 * city the site considers nearest — that also tells us how the two agencies'
 * city gazetteers line up.
 *
 * Identity is judged on exact %, never within ±1: Egyptian Delta cities are
 * ~25 km apart and are indistinguishable at one minute.
 */

import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const BASE = "https://www.salatcalendar.com/index.php";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

const MONTHS = [
  ["01/01/2026", "31/01/2026"], ["01/02/2026", "28/02/2026"],
  ["01/03/2026", "31/03/2026"], ["01/04/2026", "30/04/2026"],
  ["01/05/2026", "31/05/2026"], ["01/06/2026", "30/06/2026"],
  ["01/07/2026", "31/07/2026"], ["01/08/2026", "31/08/2026"],
  ["01/09/2026", "30/09/2026"], ["01/10/2026", "31/10/2026"],
  ["01/11/2026", "30/11/2026"], ["01/12/2026", "31/12/2026"],
];

const toMin = (s) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

/** Cities to compare. `esa` must exist in data/esa.sqlite. */
const WANTED = [
  "القاهرة", "القاهرة الجديدة", "الاسكندرية", "طنطا", "اسيوط",
  "اسوان", "الاقصر", "الغردقة", "الفيوم", "المنصورة", "بورسعيد",
  "السويس", "دمياط", "الزقازيق", "بني سويف", "المنيا", "سوهاج", "قنا",
  "شرم الشيخ", "مرسي علم", "مطروح", "السلوم", "حلايب", "شلاتين",
];

async function newSession() {
  const r = await fetch(`${BASE}/countries/cities/63`, { headers: { "user-agent": UA } });
  const cookies = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]);
  await r.text();
  return cookies.join("; ");
}

/**
 * Snap a coordinate onto IAC's gazetteer. Returns IAC's own record for the city
 * nearest the submitted point, or null.
 */
async function setLocation(cookie, lat, lon, name) {
  const geo = {
    "geoData[name]": name,
    "geoData[toponymName]": name,
    "geoData[lat]": String(lat),
    "geoData[lng]": String(lon),
    "geoData[countryCode]": "EG",
    "geoData[countryName]": "Egypt",
    "geoData[featureClass]": "P",
    "geoData[featureCode]": "PPL",
    "geoData[timezone]": "Africa/Cairo",
  };
  const body = new URLSearchParams({ userLat: String(lat), userLng: String(lon), ...geo }).toString();
  const r = await fetch(`${BASE}/app/set_location`, {
    method: "POST",
    headers: {
      "user-agent": UA,
      cookie,
      "x-requested-with": "XMLHttpRequest",
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      referer: `${BASE}/countries/cities/63`,
    },
    body,
  });
  const j = await r.json();
  if (!j?.Status || !j?.Result) return null;
  return j.Result;
}

async function period(cookie, from, to) {
  const r = await fetch(`${BASE}/app/get_period`, {
    method: "POST",
    headers: {
      "user-agent": UA,
      cookie,
      "x-requested-with": "XMLHttpRequest",
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      accept: "application/json, text/javascript, */*; q=0.01",
      referer: `${BASE}/countries/cities/63`,
    },
    body: new URLSearchParams({ from, to }).toString(),
  });
  const j = await r.json();
  const html = j.html ?? "";
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map((m) =>
      [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
        c[1].replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
      )
    )
    .filter((r2) => r2.length >= 8 && /^\d{2}\/\d{2}\/\d{4}$/.test(r2[1] ?? ""))
    .map((r2) => {
      const [d, m, y] = r2[1].split("/");
      return { date: `${y}-${m}-${d}`, t: r2.slice(3, 9) };
    });
  const foot = html.match(/\*الموقع[\s\S]{0,600}?(?:الانكسار:[^<]{0,30})/);
  return { rows, footer: foot ? foot[0].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null };
}

const db = new DatabaseSync("data/esa.sqlite");
const fitArr = JSON.parse(fs.readFileSync("data/city_fit.json", "utf8")).cities;
// city_fit.json stores `cities` as an array of {city, lon, lat, ...}; normalise to a map.
const fit = {};
for (const c of fitArr) fit[c.city] = c;

const results = [];
const harvested = [];

for (const esa of WANTED) {
  const f = fit[esa];
  if (!f) {
    process.stderr.write(`skip ${esa}: not in city_fit\n`);
    continue;
  }
  const cookie = await newSession();
  const rec = await setLocation(cookie, f.lat.toFixed(4), f.lon.toFixed(4), esa);
  if (!rec) {
    process.stderr.write(`skip ${esa}: set_location failed\n`);
    continue;
  }
  const theirs = new Map();
  let footer = null;
  for (const [a, b] of MONTHS) {
    const p = await period(cookie, a, b);
    if (!footer) footer = p.footer;
    for (const row of p.rows) theirs.set(row.date, row);
  }
  harvested.push({
    esa_key: esa,
    iac_id: rec.id ?? null,
    iac_city: rec.City ?? null,
    iac_lat: rec.Latitude ?? null,
    iac_lon: rec.Longitude ?? null,
    iac_alt: rec.Altitude ?? null,
    iac_tz: rec.TimeZone ?? null,
    esa_lat: f.lat,
    esa_lon: f.lon,
    days: theirs.size,
  });

  const ours = new Map();
  for (const r of db
    .prepare("select * from observations where provider='esa_daily' and city_key=? order by date")
    .all(esa)) {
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
  results.push({
    esa, iac_id: rec.id ?? null, iac_city: rec.City ?? null,
    iac_lat: rec.Latitude, iac_lon: rec.Longitude, iac_alt: rec.Altitude,
    esa_lat: f.lat, esa_lon: f.lon,
    matched: n, exactPct: tn ? (100 * te) / tn : 0, w1Pct: tn ? (100 * tw) / tn : 0,
    perPrayer, footer,
  });
  process.stderr.write(`  ${esa} -> IAC ${rec.id} ${rec.Altitude}m, ${n} days, exact ${(tn ? (100 * te) / tn : 0).toFixed(2)}%\n`);
}

fs.writeFileSync("reports/_salatcalendar_multi.json", JSON.stringify({ harvested, results }, null, 2), "utf8");

const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
const out = [];
out.push("# salatcalendar.com (IAC) vs ESA — Egyptian cities, 2026");
out.push("");
out.push("Generated by `scripts/salatcalendar_harvest.mjs`.");
out.push("");
out.push("Both agencies compute each city from a single coordinate pair with 19.5°/17.5°");
out.push("depression angles and Shafi Asr. They differ in whether an elevation term is");
out.push("applied and in which point they call the centre of a city. Identity is judged on");
out.push("exact %, never on within ±1 min: Delta cities are ~25 km apart.");
out.push("");
out.push("| ESA city | IAC city id | IAC lat | IAC lon | IAC alt (m) | days | exact % | within ±1 % |");
out.push("|---|---|---|---|---|---|---|---|");
for (const r of results) {
  out.push(`| ${r.esa} | ${r.iac_id} | ${r.iac_lat} | ${r.iac_lon} | ${r.iac_alt} | ${r.matched} | **${f2(r.exactPct)}** | ${f2(r.w1Pct)} |`);
}
out.push("");
out.push("## Per-prayer detail");
for (const r of results) {
  out.push("");
  out.push(`### ${r.esa} (IAC ${r.iac_id}, ${r.iac_alt} m)`);
  if (r.footer) out.push(`\nIAC footer: \`${r.footer}\``);
  out.push("");
  out.push("| prayer | n | exact % | within ±1 | mean diff (min) |");
  out.push("|---|---|---|---|---|");
  for (const p of r.perPrayer) {
    out.push(`| ${p.p} | ${p.n} | ${f2((100 * p.ex) / p.n)} | ${f2((100 * p.w1) / p.n)} | ${p.mean >= 0 ? "+" : ""}${f2(p.mean)} |`);
  }
}

fs.writeFileSync("reports/salatcalendar-vs-esa.md", out.join("\n") + "\n", "utf8");
console.log("wrote reports/salatcalendar-vs-esa.md");
