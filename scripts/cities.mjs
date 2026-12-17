import * as adhan from "adhan";
const { Coordinates, CalculationMethod, PrayerTimes, Madhab } = adhan;

const t = await fetch("https://www.esa.gov.eg/praytimes.aspx").then(r => r.text());
const gi = t.indexOf("placeholder1_GridView1");
const gv = t.slice(gi, t.indexOf("</table>", gi));
const rows = [];
for (const m of gv.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
  const c = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
  if (c.length >= 9 && /^\d{4}-\d{2}-\d{2}$/.test(c[1])) rows.push(c);
}
const cities = {
  "القاهرة": [30.0444, 31.2357],
  "الأسكندرية": [31.2001, 29.9187],
  "أسوان": [24.0889, 32.8998],
  "مطروح": [31.3543, 27.2373],
  "الغردقة": [27.2579, 33.8116],
  "الأقصر": [25.6872, 32.6396],
};
const parse = (s) => {
  const m = s.match(/(\d+):(\d+)\s*([صم])/);
  if (!m) return null;
  let h = +m[1];
  if (m[3] === "م" && h !== 12) h += 12;
  if (m[3] === "ص" && h === 12) h = 0;
  return h * 60 + +m[2];
};
const tzmin = (d) => {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  return (+p.find(x => x.type === "hour").value % 24) * 60 + +p.find(x => x.type === "minute").value;
};
const names = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
const out = [];
for (const [city, ll] of Object.entries(cities)) {
  const row = rows.find(r => r[0].replace(/\s/g, "") === city.replace(/\s/g, ""));
  if (!row) { out.push({ city, missing: true }); continue; }
  const [y, mo, d] = row[1].split("-").map(Number);
  const pt = new PrayerTimes(new Coordinates(ll[0], ll[1]), new Date(Date.UTC(y, mo - 1, d, 12)), params);
  const off = row.slice(3, 9).map(parse);
  const comp = names.map(n => tzmin(pt[n]));
  out.push({ city, date: row[1], official: row.slice(3, 9), diff: comp.map((c, i) => c - off[i]) });
}
const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(new Date(Date.UTC(2026, 11, 6, 12)));
console.log(JSON.stringify({ out, hijri, siteHijri: rows[0]?.[2] }, null, 1));
