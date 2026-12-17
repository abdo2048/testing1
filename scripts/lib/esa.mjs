// Minimal ASP.NET WebForms client for esa.gov.eg prayer pages.
const BASE = 'https://www.esa.gov.eg/praytimes.aspx';
const DAY0 = Date.UTC(2000, 0, 1);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export const dayIndex = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - DAY0) / 86400000);
export const monthKey = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

export function parseHidden(html) {
  const out = {};
  for (const tag of html.match(/<input[^>]*type="hidden"[^>]*>/gi) || []) {
    const n = tag.match(/name="([^"]*)"/i);
    const v = tag.match(/value="([^"]*)"/i);
    if (n) out[n[1]] = v ? decode(v[1]) : '';
  }
  return out;
}

export function parseRows(html) {
  const rows = [];
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)]
      .map((x) => decode(x[1].replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim());
    if (tds.length !== 9) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tds[1])) continue;
    rows.push({ city: tds[0], date: tds[1], hijri: tds[2], raw: tds.slice(3) });
  }
  return rows;
}

export function to24(s) {
  const m = String(s).match(/(\d{1,2})\s*[:.]\s*(\d{1,2})\s*([صم]?)/);
  if (!m) return null;
  let h = +m[1];
  const mi = +m[2];
  const ap = m[3];
  if (ap === 'م' && h < 12) h += 12;
  if (ap === 'ص' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}

export const cityKey = (s) => s
  .replace(/\u0640/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/[\u064B-\u0652]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

export class EsaSession {
  constructor(name = 'S') {
    this.name = name;
    this.jar = new Map();
    this.fields = {};
    this.month = null; // {y,m}
    this.requests = 0;
  }

  cookieHeader() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  async raw(url, opts = {}) {
    this.requests++;
    const res = await fetch(url, {
      ...opts,
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'ar,en;q=0.8',
        ...(this.jar.size ? { Cookie: this.cookieHeader() } : {}),
        ...(opts.headers || {}),
      },
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const kv = c.split(';')[0];
      const i = kv.indexOf('=');
      if (i > 0) this.jar.set(kv.slice(0, i), kv.slice(i + 1));
    }
    return { status: res.status, text: await res.text() };
  }

  async load() {
    const { status, text } = await this.raw(BASE);
    if (status !== 200) throw new Error(`${this.name} GET ${status}`);
    this.fields = parseHidden(text);
    const now = new Date();
    this.month = { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1 };
    if (!this.fields.__VIEWSTATE) throw new Error(`${this.name} no viewstate`);
    return text;
  }

  async post(arg) {
    const body = new URLSearchParams({
      ...this.fields,
      __EVENTTARGET: 'ctl00$placeholder1$Calendar1',
      __EVENTARGUMENT: arg,
      'ctl00$placeholder1$DropDownList1': 'كل المدن',
    });
    const { status, text } = await this.raw(BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://www.esa.gov.eg', Referer: BASE },
      body,
    });
    if (status === 200) {
      const f = parseHidden(text);
      if (f.__VIEWSTATE) this.fields = f;
    }
    return { status, text };
  }

  async step(dir) {
    // dir -1 = previous month, +1 = next month
    const { y, m } = this.month;
    const d = new Date(Date.UTC(y, m - 1 + dir, 1));
    const ny = d.getUTCFullYear();
    const nm = d.getUTCMonth() + 1;
    const { status } = await this.post('V' + dayIndex(ny, nm, 1));
    if (status !== 200) return { ok: false, status };
    this.month = { y: ny, m: nm };
    return { ok: true, status };
  }

  async goToMonth(y, m, maxSteps = 80) {
    for (let i = 0; i < maxSteps; i++) {
      const cur = this.month.y * 12 + this.month.m;
      const tgt = y * 12 + m;
      if (cur === tgt) return true;
      const { ok } = await this.step(cur > tgt ? -1 : 1);
      if (!ok) return false;
    }
    return false;
  }

  async day(y, m, d) {
    const { status, text } = await this.post(String(dayIndex(y, m, d)));
    return { status, text };
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
