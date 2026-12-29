// ترتیب منابع: دلار و طلای ۱۸ اول مرکز نرخ بعد ثروتمندی؛ پوند و اونس
// ثروتمندی (مرکز نرخ رایگان ندارد)؛ صندوق عیار اول TSETMC بعد ثروتمندی.
// می‌گیرد و در prices.json می‌نویسد. GitHub Actions هر ۵ دقیقه اجراش می‌کند؛
// برنامه دارایی همان فایل را از کنار خودش می‌خواند، بدون هیچ سروری.
import { writeFileSync, readFileSync, existsSync } from "node:fs";

const TICKERS = {
  usd: "2:100000000001",
  gbp: "2:100000000008",
  oz: "2:10000000001901",
  g18: "2:5000000001102",
  fund: "1:34144395039913458:1",
};
const RANGE = { usd: [1e4, 1e8], gbp: [1e4, 1e8], oz: [100, 1e5], g18: [1e6, 1e9], fund: [1e3, 1e7] };
const sane = (k, v) => v > 0 && Number.isFinite(v) && v >= RANGE[k][0] && v <= RANGE[k][1];

async function get(url, headers = {}) {
  const r = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0", ...headers },
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error(url + " -> " + r.status);
  return r.text();
}

// پاسخ ثروتمندی: حرف آخر به اول منتقل شده و بقیه base64 است؛
// ردیف‌ها با ; جدا و ستون‌ها: زمان، باز، بیشترین، کمترین، بسته، حجم (ریال).
function decodeBars(text) {
  const t = text.trim();
  let b = t.slice(-1) + t.slice(0, -1);
  b += "=".repeat((4 - (b.length % 4)) % 4);
  return Buffer.from(b, "base64").toString("utf8");
}

async function servatmandi(k) {
  const q = new URLSearchParams({
    ticker: TICKERS[k], count: "3", to: String(Math.floor(Date.now() / 1000)),
    firstDataRequest: "true", resolution: "1D",
  });
  const raw = decodeBars(await get("https://servatmandi.com/Chart/GetBars?" + q,
    { ExpectedMethod: "POST", Referer: "https://servatmandi.com/" }));
  const rows = raw.split(";").filter(Boolean);
  const last = rows[rows.length - 1].split(",").map(Number);
  const close = last[4];
  return k === "oz" ? close : close / 10; // ریال -> تومان
}

const MARKAZ = { usd: "USD", g18: "GOLD_18K" };
let markazCache = null;
async function markaznerkh(k) {
  const key = process.env.MARKAZNERKH_KEY;
  if (!key) throw new Error("no MARKAZNERKH_KEY");
  if (!markazCache) {
    const j = JSON.parse(await get(
      "https://market.markaznerkh.ir/api/v1/rates?symbols=USD,GOLD_18K",
      { Authorization: "Bearer " + key, Origin: "https://iraniomid2014-creator.github.io" }));
    markazCache = Object.fromEntries((j.items || []).map(i => [i.code, i.sell]));
  }
  return markazCache[MARKAZ[k]]; // تومان
}

async function tsetmcFund() {
  const j = JSON.parse(await get(
    "https://cdn.tsetmc.com/api/ClosingPrice/GetClosingPriceInfo/34144395039913458"));
  const cp = j.closingPriceInfo || {};
  const v = cp.pDrCotVal > 0 ? cp.pDrCotVal : cp.pClosing;
  return v / 10;
}

async function alanchandFund() {
  const html = await get("https://alanchand.com/gold-fund/ayar");
  const m = html.match(/آخرین معامله<\/small><b>([۰-۹0-9][۰-۹0-9,٬]*)<\/b>/);
  if (!m) throw new Error("ayar price not found");
  const fa = "۰۱۲۳۴۵۶۷۸۹";
  return Number(m[1].replace(/[۰-۹]/g, d => fa.indexOf(d)).replace(/[,٬]/g, ""));
}

const prev = existsSync("prices.json") ? JSON.parse(readFileSync("prices.json", "utf8")) : {};
const out = { t: Date.now(), src: {}, prices: {} };
for (const k of Object.keys(TICKERS)) {
  const tries = k === "fund"
    ? [["tsetmc", tsetmcFund], ["alanchand", alanchandFund], ["servatmandi", () => servatmandi(k)]]
    : MARKAZ[k]
      ? [["markaznerkh", () => markaznerkh(k)], ["servatmandi", () => servatmandi(k)]]
      : [["servatmandi", () => servatmandi(k)]];
  // قیمت تازه مرکز نرخ که Muse گذاشته، بر ثروتمندی مقدم است.
  if (MARKAZ[k] && prev.src?.[k] === "markaznerkh" && prev.prices?.[k]
      && Date.now() - (prev.mt || 0) < 35 * 60 * 1000 && !process.env.MARKAZNERKH_KEY) {
    out.prices[k] = prev.prices[k]; out.src[k] = "markaznerkh"; out.mt = prev.mt; continue;
  }
  for (const [name, fn] of tries) {
    try {
      const v = await fn();
      if (sane(k, v)) { out.prices[k] = v; out.src[k] = name; break; }
      console.error(k, name, "out of range", v);
    } catch (e) { console.error(k, name, e.message); }
  }
  if (!out.prices[k] && prev.prices?.[k]) { // قیمت قبلی بماند، با زمان خودش
    out.prices[k] = prev.prices[k]; out.src[k] = (prev.src?.[k] || "?") + "-old";
  }
}
if (!Object.keys(out.prices).length) { console.error("no prices"); process.exit(1); }
writeFileSync("prices.json", JSON.stringify(out) + "\n");
console.log(out);
