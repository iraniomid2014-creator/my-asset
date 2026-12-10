const $ = (i) => document.getElementById(i),
  DG = "۰۱۲۳۴۵۶۷۸۹",
  AR = "٠١٢٣٤٥٦٧٨٩";
const n = (s) =>
  parseFloat(
    String(s)
      .replace(/[۰-۹]/g, (d) => DG.indexOf(d))
      .replace(/[٠-٩]/g, (d) => AR.indexOf(d))
      .replace(/[٬,،\s]/g, "")
      .replace("٫", "."),
  ) || 0;
const f = (x, d = 0) => x.toLocaleString("fa-IR", { maximumFractionDigits: d });
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const KS = [
  ["usd", "دلار", "تومان", 0],
  ["gbp", "پوند", "تومان", 0],
  ["oz", "اونس جهانی", "دلار", 0],
  ["g18", "هر گرم طلای ۱۸", "تومان", 1],
  ["nim", "نیم پهلوی", "تومان", 1],
  ["rob", "ربع پهلوی", "تومان", 1],
  ["fund", "صندوق طلای عیار (کارگزاری مفید)", "تومان", 0],
];
const KN = { nim: "نیم پهلوی", rob: "ربع پهلوی" },
  W0 = { nim: 4.0665, rob: 2.03225 };
const GT = [
  "دستبند",
  "النگو",
  "گردنبند",
  "گوشواره",
  "انگشتر",
  "سرویس",
  "زنجیر",
  "شکسته/آب‌شده",
  "سایر",
];
const U = "https://servatmandi.com/Entity/Summary/",
  CL = { gold: "#e6b93a", coin: "#e8832a", cur: "#2fa878", fund: "#9b7ede" },
  LB = { gold: "طلا", coin: "سکه", cur: "ارز", fund: "صندوق" };
const TG = "https://call2.tgju.org/ajax.json",
  TM = {
    usd: "price_dollar_rl",
    gbp: "price_gbp",
    oz: "ons",
    g18: "geram18",
    fund: "ime_fund_ayar",
  };
const S0 = () => ({
  assets: [],
  mode: {},
  man: {},
  bub: {},
  w: {},
  on: {},
  prev: {},
  sell: { gold: 1.5, coin: 2, cur: 1 },
  src: {
    usd: U + "100000000001",
    gbp: U + "100000000008",
    oz: U + "10000000001901",
    g18: U + "5000000001102",
    fund: "https://servatmandi.com/TsetmcInstrument/Summary/34144395039913458",
  },
  ut: 0,
  bk: 0,
});
let S = S0(),
  ed = null,
  rm = null,
  cat = "gold",
  mergedMsg = null;
// دارایی مشابه یعنی همان نوع با همان مشخصات: طلا با همان نوع، وزن و عیار؛
// سکه با همان نوع؛ ارز با همان واحد؛ صندوق طلا همیشه یکی است.
function sameAsset(x, a) {
  if (x.t != a.t) return false;
  if (a.t == "gold") return x.gt == a.gt && x.wt == a.wt && x.kr == a.kr;
  if (a.t == "coin") return x.kd == a.kd;
  if (a.t == "cur") return x.cc == a.cc;
  if (a.t == "fund") return true;
  return false;
}
function mergeInto(ex, a) {
  if (a.t == "cur") ex.am = (ex.am || 0) + a.am;
  else ex.ct = cnt(ex) + cnt(a);
  if (a.nm) ex.nm = ex.nm ? ex.nm + "، " + a.nm : a.nm;
  return ex;
}
// ردیف‌های تکراری قدیمی را هم یک‌بار ادغام می‌کند، مثلا دو صندوق جدا.
function dedupeAssets() {
  const out = [];
  for (const a of S.assets) {
    const ex = out.find((x) => sameAsset(x, a));
    if (ex) mergeInto(ex, a);
    else out.push(a);
  }
  S.assets = out;
}
function showToast(msg) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    t.hidden = true;
  }, 3200);
}
function delta(k) {
  const cur = P(k),
    old = S.prev && S.prev[k];
  if (!cur || !old || old <= 0) return "";
  const d = ((cur - old) / old) * 100;
  if (Math.abs(d) < 0.05) return "";
  return `<small class="${d > 0 ? "up" : "dn"}">${d > 0 ? "▲" : "▼"} ${f(Math.abs(d), 1)}٪</small>`;
}
const W = (k) => (S.w[k] > 0 ? S.w[k] : W0[k]),
  cnt = (a) => (a.ct > 0 ? a.ct : 1),
  gk = (a) => a.t;
function P(k) {
  const m = S.mode[k] || (k == "nim" || k == "rob" ? "formula" : "online");
  if (m == "manual") return S.man[k] > 0 ? S.man[k] : null;
  if (m == "online")
    return S.on[k] > 0 ? S.on[k] : S.man[k] > 0 ? S.man[k] : null;
  const u = P("usd"),
    z = P("oz");
  if (!u || !z) return null;
  const g = (u * z) / 31.1035;
  return k == "g18" ? g * 0.75 : g * 0.9 * W(k);
}
function val(a) {
  const p =
    a.t == "gold"
      ? P("g18")
      : a.t == "coin"
        ? P(a.kd)
        : a.t == "fund"
          ? P("fund")
          : P(a.cc);
  if (!p) return null;
  return a.t == "gold"
    ? ((cnt(a) * a.wt * a.kr) / 18) * p
    : a.t == "coin" || a.t == "fund"
      ? cnt(a) * p
      : a.am * p;
}
const SD0 = { gold: 1.5, coin: 2, cur: 1 },
  sd = (k) => (S.sell && S.sell[k] != null ? S.sell[k] : SD0[k]);
function sellVal(a) {
  if (a.t == "fund") return val(a);
  if (a.t == "coin") {
    const u = P(a.kd);
    return u ? cnt(a) * u * (1 - sd("coin") / 100) : null;
  }
  const v = val(a);
  return v == null ? null : v * (1 - sd(a.t == "gold" ? "gold" : "cur") / 100);
}
function save() {
  try {
    localStorage.setItem("assets_v1", JSON.stringify(S));
  } catch (e) {
    $("wn").hidden = false;
  }
}
function render() {
  let tot = 0,
    sub = { gold: 0, coin: 0, cur: 0, fund: 0 },
    miss = new Set(),
    gw = 0,
    ge = 0,
    gc = 0,
    by = {},
    fu = 0,
    fv = 0;
  const rows = S.assets.map((a) => {
    const v = val(a);
    if (v == null)
      miss.add(
        a.t == "gold"
          ? "g18"
          : a.t == "coin"
            ? a.kd
            : a.t == "fund"
              ? "fund"
              : a.cc,
      );
    else {
      tot += v;
      sub[gk(a)] += v;
    }
    if (a.t == "fund") {
      fu += cnt(a);
      fv += v || 0;
    }
    if (a.t == "gold") {
      const c = cnt(a),
        w = c * a.wt,
        g = a.gt || "سایر",
        b = (by[g] = by[g] || { c: 0, w: 0, v: 0 });
      gw += w;
      ge += (w * a.kr) / 18;
      gc += c;
      b.c += c;
      b.w += w;
      b.v += v || 0;
    }
    return [a, v];
  });
  let o = 0;
  const R = 40,
    L = 2 * Math.PI * R,
    ring = Object.keys(CL)
      .map((k) => {
        const p = tot ? sub[k] / tot : 0,
          s = `<circle r="${R}" cx="50" cy="50" fill="none" stroke="${CL[k]}" stroke-width="13" stroke-dasharray="${p * L} ${L}" stroke-dashoffset="${-o * L}" transform="rotate(-90 50 50)"/>`;
        o += p;
        return s;
      })
      .join("");
  const lg = Object.keys(CL)
    .map(
      (k) =>
        `<span><i style="background:${CL[k]}"></i>${LB[k]} ${f(sub[k])} · ${f(tot ? (sub[k] / tot) * 100 : 0)}٪</span>`,
    )
    .join("");
  $("sum").innerHTML =
    `<div><div class="m">ارزش کل (تومان)</div><div class="big">${f(tot)}</div><div class="lg">${lg}</div></div><svg viewBox="0 0 100 100"><circle r="${R}" cx="50" cy="50" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="13"/>${ring}</svg>` +
    (miss.size
      ? `<div class="er">قیمت ثبت‌نشده؛ در جمع نیامده: ${[...miss].map((k) => KS.find((x) => x[0] == k)[1]).join("، ")}</div>`
      : "") +
    `<small>${S.on.t ? "آخرین دریافت آنلاین: " + new Date(S.on.t).toLocaleString("fa-IR") : "قیمت آنلاین هنوز دریافت نشده"}</small>`;
  $("strip").innerHTML = ["usd", "g18", "nim", "rob"]
    .map((k) => {
      const p = P(k),
        l = KS.find((x) => x[0] == k)[1];
      return `<div style="min-width:0;text-align:center"><small>${l}</small><div style="font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p ? f(p, k == "oz" ? 2 : 0) : "—"}</div><div>${delta(k)}</div></div>`;
    })
    .join("");
  let st = 0,
    ss = { gold: 0, coin: 0, cur: 0, fund: 0 };
  S.assets.forEach((a) => {
    const v = sellVal(a);
    if (v != null) {
      st += v;
      ss[gk(a)] += v;
    }
  });
  $("sell").hidden = !S.assets.length;
  $("sell").innerHTML = S.assets.length
    ? `<div class="m">ارزش فروش</div><div class="big2">${f(st)}</div>${Object.keys(
        ss,
      )
        .map((k) =>
          ss[k] > 0
            ? `<div class="r h"><span>${LB[k]}</span><span>${f(ss[k])}</span></div>`
            : "",
        )
        .join(
          "",
        )}<div class="h" style="flex-wrap:wrap"><small>کسر ٪: طلا <input type="number" inputmode="decimal" data-k="gold" data-f="sell" value="${sd("gold")}" style="width:58px"> سکه <input type="number" inputmode="decimal" data-k="coin" data-f="sell" value="${sd("coin")}" style="width:58px"> ارز <input type="number" inputmode="decimal" data-k="cur" data-f="sell" value="${sd("cur")}" style="width:58px"></small></div>`
    : "";
  $("gs").innerHTML =
    gc || fu
      ? `<div class="card"><div class="m">طلای شما</div>${gc ? `<div class="big2">${f(gw, 2)} گرم</div><small>معادل ${f(ge, 2)} گرم ۱۸ عیار · ${f(gc)} قطعه</small>` : ""}${fu ? `<div><small>صندوق طلا: ${f(fu, 2)} واحد · ${f(fv)} تومان</small></div>` : ""}${
          gc
            ? `<details><summary><small>به تفکیک نوع</small></summary>${Object.keys(
                by,
              )
                .map(
                  (g) =>
                    `<div class="r h"><span>${esc(g)} <small>(${f(by[g].c)} عدد)</small></span><span>${f(by[g].w, 2)} گرم · ${f(by[g].v)}</span></div>`,
                )
                .join("")}</details>`
            : ""
        }</div>`
      : "";
  const row = ([a, v]) =>
    `<div class="r"><div class="h"><b>${a.t == "gold" ? esc(a.gt || "طلا") : a.t == "coin" ? "سکه " + (KN[a.kd] || "") : a.t == "fund" ? "صندوق طلا" : a.cc == "usd" ? "دلار" : "پوند"}${a.nm ? " <small>· " + esc(a.nm) + "</small>" : ""}</b><span>${v == null ? "—" : f(v)}</span></div><div class="h"><small>${a.t == "gold" ? f(cnt(a)) + " عدد × " + f(a.wt, 3) + " گرم · عیار " + f(a.kr, 1) : a.t == "coin" ? f(cnt(a), 2) + " عدد" : a.t == "fund" ? f(cnt(a), 2) + " واحد" : f(a.am, 2)}</small><span><button class="ib" data-e="${a.id}">ویرایش</button> <button class="ib" data-d="${a.id}">${rm == a.id ? "مطمئنی؟" : "حذف"}</button></span></div></div>`;
  const gp = (t, l) => {
    const x = rows.filter((r) => gk(r[0]) == t);
    return x.length
      ? `<details class="card"><summary><h2>${l}</h2><b>${f(sub[t])}</b></summary>${x.map(row).join("")}</details>`
      : "";
  };
  $("gp").innerHTML =
    gp("gold", "طلا") +
      gp("coin", "سکه") +
      gp("cur", "ارز") +
      gp("fund", "صندوق طلا") ||
    '<div class="card" style="text-align:center;padding:22px 14px"><div style="font-size:28px">◆</div><p class="m" style="margin:8px 0">هنوز دارایی‌ای ثبت نشده.</p><button id="empty-add" style="background:linear-gradient(135deg,#c99a22,#e8c457);color:#000;border:0;font-weight:700;padding:9px 20px">＋ افزودن اولین دارایی</button></div>';
  const used = new Set(
      S.assets
        .filter((a) => a.t == "coin" || a.t == "fund")
        .map((a) => (a.t == "fund" ? "fund" : a.kd)),
    ),
    shown = (x) => ["usd", "gbp", "oz", "g18"].includes(x[0]) || used.has(x[0]);
  $("pr").innerHTML = KS.filter(shown)
    .map(([k, l, u, d]) => {
      const m = S.mode[k] || (d ? "formula" : "online"),
        p = P(k),
        dc = k == "oz" ? 2 : 0,
        op = [
          ["online", "آنلاین"],
          ["manual", "دستی"],
        ];
      if (d) op.unshift(["formula", "فرمول"]);
      return `<div class="r"><div class="h"><b>${l}</b><span>${p ? f(p, dc) : "—"} <small>${u}</small> ${delta(k)}</span></div><div class="c"><select data-k="${k}" data-f="m">${op.map(([v, t]) => `<option value="${v}"${v == m ? " selected" : ""}>${t}</option>`).join("")}</select>
 ${m == "manual" ? `<input data-k="${k}" data-f="man" inputmode="decimal" autocomplete="off" value="${S.man[k] || ""}" placeholder="قیمت دستی">` : ""}
 ${m == "formula" && k != "g18" ? `<label><small>وزن</small> <input data-k="${k}" data-f="w" inputmode="decimal" value="${W(k)}" style="width:80px"></label>` : ""}
 ${m == "online" ? `<small>${S.on[k] > 0 ? "دریافت‌شده: " + f(S.on[k], dc) : "دریافت نشده"}</small><input data-k="${k}" data-f="man" inputmode="decimal" autocomplete="off" value="${S.man[k] || ""}" placeholder="دستی (اگر آنلاین نشد)">` : ""}</div></div>`;
    })
    .join("");
  $("sr").innerHTML = KS.filter(shown)
    .map(
      ([k, l]) =>
        `<label><small>${l}</small><input data-s="${k}" dir="ltr" style="width:100%;margin:2px 0 6px" value="${esc(S.src[k] || "")}" placeholder="https://servatmandi.com/Entity/Summary/..."></label>`,
    )
    .join("");
  $("bm").textContent = S.bk
    ? "آخرین پشتیبان: " + new Date(S.bk).toLocaleString("fa-IR")
    : "هنوز پشتیبان نگرفته‌ای";
}
async function grab(url) {
  let why = "net";
  for (const p of [
    "",
    "https://r.jina.ai/",
    "https://api.allorigins.win/raw?url=",
  ]) {
    try {
      const c = new AbortController(),
        t = setTimeout(() => c.abort(), p ? 20000 : 8000);
      const r = await fetch(
        !p ? url : p.includes("jina") ? p + url : p + encodeURIComponent(url),
        { signal: c.signal },
      );
      clearTimeout(t);
      if (!r.ok) {
        if (why != "nf") why = "http" + r.status;
        continue;
      }
      const m = (await r.text())
          .replace(/<[^>]*>/g, " ")
          .match(
            /آخرین\s*(?:قیمت|ارزش|مقدار)[\s|:：*]*([0-9۰-۹٠-٩][0-9۰-۹٠-٩,٬.٫]*)/,
          ),
        v = m && n(m[1]);
      if (v > 0) return { v };
      why = "nf";
    } catch (e) {}
  }
  return { why };
}
async function grabJson() {
  let why = "net";
  for (const u of [
    TG,
    "https://call1.tgju.org/ajax.json",
    "https://api.allorigins.win/raw?url=" + encodeURIComponent(TG),
  ]) {
    try {
      const c = new AbortController(),
        t = setTimeout(() => c.abort(), 20000);
      const r = await fetch(u, { signal: c.signal });
      clearTimeout(t);
      if (!r.ok) {
        why = "http" + r.status;
        continue;
      }
      const j = await r.json(),
        cur = j && j.current;
      if (!cur || typeof cur != "object") {
        why = "nf";
        continue;
      }
      const out = {},
        stale = [];
      let got = 0;
      for (const k in TM) {
        const it = cur[TM[k]],
          v = it && n(it.p);
        if (!(v > 0)) continue;
        if (k == "fund") {
          const ts = it.ts ? Date.parse(String(it.ts).replace(" ", "T")) : 0;
          if (ts && Date.now() - ts > 48 * 3600e3) {
            stale.push(k);
            continue;
          }
        }
        out[k] = k == "oz" ? v : v / 10;
        got++;
      }
      if (got) return { out, stale };
      why = "nf";
    } catch (e) {}
  }
  return { why };
}
async function grabFund() {
  try {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 20000);
    const r = await fetch(
      "https://cdn.tsetmc.com/api/ClosingPrice/GetClosingPriceInfo/34144395039913458",
      { signal: c.signal },
    );
    clearTimeout(t);
    if (!r.ok) return { why: "http" + r.status };
    const j = await r.json(),
      cp = j && j.closingPriceInfo,
      v = cp && (cp.pDrCotVal > 0 ? cp.pDrCotVal : cp.pClosing);
    return v > 0 ? { v: v / 10 } : { why: "nf" };
  } catch (e) {
    return { why: "net" };
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fetching = false,
  autoRetries = 0;
$("fx").onclick = () => fetchPrices(false);
async function fetchPrices(auto) {
  if (fetching) return;
  fetching = true;
  $("fx").disabled = true;
  $("os").textContent = "در حال دریافت قیمت…";
  const ok = [],
    bad = [];
  let j = await grabJson();
  for (let attempt = 1; attempt < 3 && !j.out; attempt++) {
    await sleep(1500);
    $("os").textContent =
      `دریافت ناموفق بود؛ تلاش دوباره (${attempt + 1} از ۳)…`;
    j = await grabJson();
  }
  if (j.out) {
    S.prev = {};
    for (const k in TM) if (S.on[k] > 0) S.prev[k] = S.on[k];
    for (const k in j.out) {
      S.on[k] = j.out[k];
      ok.push(k);
    }
  } else for (const k in TM) bad.push([k, j.why]);
  if (j.stale && j.stale.length)
    for (const k of j.stale) bad.push([k, "stale"]);
  if (!j.out || !j.out.fund) {
    const fr = await grabFund(),
      unbad = () => {
        const bi = bad.findIndex((b) => b[0] == "fund");
        if (bi >= 0) bad.splice(bi, 1);
      };
    if (fr.v) {
      S.on.fund = fr.v;
      ok.push("fund");
      unbad();
    } else if (S.src.fund) {
      const r = await grab(S.src.fund);
      if (r.v) {
        S.on.fund = r.v / 10;
        ok.push("fund");
        unbad();
      } else if (!bad.some((b) => b[0] == "fund"))
        bad.push(["fund", fr.why || r.why]);
    } else if (!bad.some((b) => b[0] == "fund")) bad.push(["fund", fr.why]);
  }
  // اگر TGJU برای بعضی قیمت‌ها ناقص ماند، از صفحه خلاصه همان قیمت تلاش کن.
  for (const k of ["usd", "gbp", "g18"]) {
    if (!ok.includes(k) && S.src[k]) {
      const r = await grab(S.src[k]);
      if (r.v) {
        if (S.on[k] > 0) S.prev[k] = S.on[k];
        S.on[k] = r.v / 10;
        ok.push(k);
        const bi = bad.findIndex((b) => b[0] == k);
        if (bi >= 0) bad.splice(bi, 1);
      }
    }
  }
  if (ok.length) {
    S.on.t = Date.now();
    save();
  }
  $("fx").disabled = false;
  fetching = false;
  if (!ok.length && auto && autoRetries < 2) {
    autoRetries++;
    $("os").textContent =
      "دریافت قیمت ناموفق بود؛ ۲۰ ثانیه دیگر دوباره تلاش می‌کنم…";
    setTimeout(() => fetchPrices(true), 20000);
  } else if (ok.length) autoRetries = 0;
  const why = (w) =>
      ({
        net: "اتصال برقرار نشد",
        nf: "قیمت در صفحه پیدا نشد",
        stale: "قیمت صندوق قدیمی است؛ دستی وارد کن",
      })[w] || "خطای سایت " + w,
    bt = bad
      .map(([k, w]) => KS.find((x) => x[0] == k)[1] + " (" + why(w) + ")")
      .join("، ");
  $("os").textContent = ok.length
    ? ok
        .map(
          (k) =>
            KS.find((x) => x[0] == k)[1] + ": " + f(S.on[k], k == "oz" ? 2 : 0),
        )
        .join(" · ") + (bt ? " · ناموفق: " + bt : "")
    : "دریافت ناموفق: " + bt;
  render();
}
document.addEventListener("change", (e) => {
  const t = e.target,
    k = t.dataset.k;
  if (t.dataset.s) {
    S.src[t.dataset.s] = t.value.trim();
    save();
    return;
  }
  if (!k) return;
  if (t.dataset.f == "m") S.mode[k] = t.value;
  else S[t.dataset.f][k] = n(t.value);
  save();
  render();
});
document.addEventListener("click", (e) => {
  const t = e.target,
    d = t.dataset || {};
  if (d.d) {
    if (rm == d.d) {
      S.assets = S.assets.filter((a) => a.id != rm);
      rm = null;
      save();
    } else rm = d.d;
    render();
  }
  if (d.e) {
    const a = S.assets.find((x) => x.id == d.e);
    if (a) openSh(a);
  }
  if (t.id == "empty-add") openSh();
  if (d.c) setCat(d.c);
  if (t.id == "sh") closeSh();
});
function tab(i) {
  $("pa").hidden = i != 1;
  $("pb").hidden = i != 2;
  $("t1").classList.toggle("on", i == 1);
  $("t2").classList.toggle("on", i == 2);
}
function setCat(c) {
  cat = c;
  document
    .querySelectorAll("[data-t]")
    .forEach((d) => (d.hidden = d.dataset.t != c));
  document
    .querySelectorAll("#cat button")
    .forEach((b) => b.classList.toggle("on", b.dataset.c == c));
}
function clr() {
  document.querySelectorAll(".pn input").forEach((i) => (i.value = ""));
  $("er").textContent = "";
}
function openSh(a) {
  ed = a ? a.id : null;
  clr();
  $("cat").hidden = !!a;
  setCat(a ? a.t : "gold");
  if (a) {
    $("nm").value = a.nm || "";
    if (a.t == "gold") {
      $("gt").value = a.gt || "سایر";
      $("wt").value = a.wt;
      $("gc").value = cnt(a) > 1 ? cnt(a) : "";
      $("kr").value = a.kr;
    }
    if (a.t == "coin") {
      $("kd").value = a.kd;
      $("kc").value = cnt(a);
    }
    if (a.t == "cur") {
      $("cc").value = a.cc;
      $("am").value = a.am;
    }
    if (a.t == "fund") $("fc").value = cnt(a);
  }
  $("ft").textContent = a ? "ویرایش دارایی" : "افزودن دارایی";
  $("sh").classList.add("on");
}
function closeSh() {
  $("sh").classList.remove("on");
  ed = null;
}
$("fab").onclick = () => openSh();
$("cl").onclick = closeSh;
$("t1").onclick = () => tab(1);
$("t2").onclick = () => tab(2);
$("sv").onclick = () => {
  const a = {
      id: ed || Date.now().toString(36),
      t: cat,
      nm: $("nm").value.trim(),
    },
    er = (s) => {
      $("er").textContent = s;
    };
  if (cat == "gold") {
    a.gt = $("gt").value;
    a.wt = n($("wt").value);
    a.ct = $("gc").value.trim() ? n($("gc").value) : 1;
    a.kr = $("kr").value.trim() ? n($("kr").value) : 18;
    if (!(a.wt > 0 && a.ct > 0 && a.kr > 0 && a.kr <= 24))
      return er("وزن، تعداد و عیار (حداکثر ۲۴) را درست وارد کن");
  }
  if (cat == "coin") {
    a.kd = $("kd").value;
    a.ct = n($("kc").value);
    if (!(a.ct > 0)) return er("تعداد را وارد کن");
  }
  if (cat == "cur") {
    a.cc = $("cc").value;
    a.am = n($("am").value);
    if (!(a.am > 0)) return er("مقدار را وارد کن");
  }
  if (cat == "fund") {
    a.ct = n($("fc").value);
    if (!(a.ct > 0)) return er("تعداد واحد را وارد کن");
  }
  const i = S.assets.findIndex((x) => x.id == a.id);
  if (ed) {
    i < 0 ? S.assets.push(a) : (S.assets[i] = a);
  } else {
    const ex = S.assets.find((x) => sameAsset(x, a));
    if (ex) {
      mergeInto(ex, a);
      mergedMsg =
        a.t == "gold"
          ? `به ${a.gt} موجود اضافه شد: +${f(cnt(a))} عدد`
          : a.t == "coin"
            ? `به سکه ${KN[a.kd] || ""} اضافه شد: +${f(cnt(a))} عدد`
            : a.t == "cur"
              ? `به ${a.cc == "usd" ? "دلار" : "پوند"} اضافه شد: +${f(a.am, 2)}`
              : `به صندوق طلا اضافه شد: +${f(cnt(a), 2)} واحد`;
    } else S.assets.push(a);
  }
  save();
  closeSh();
  render();
  if (mergedMsg) {
    showToast(mergedMsg);
    mergedMsg = null;
  }
};
$("ex").onclick = () => {
  S.bk = Date.now();
  save();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(S)], { type: "application/json" }),
  );
  a.download =
    "assets-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  render();
};
$("im").onclick = () => $("fi").click();
$("fi").onchange = (e) => {
  const fl = e.target.files[0];
  if (!fl) return;
  const r = new FileReader();
  r.onload = () => {
    let ok = 1;
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d.assets)) throw 0;
      S = Object.assign(S0(), d);
      S.src = Object.assign(S0().src, S.src);
      dedupeAssets();
      save();
      render();
    } catch (x) {
      ok = 0;
    }
    $("bm").textContent = ok ? "بازیابی شد ✓" : "فایل معتبر نیست";
  };
  r.readAsText(fl);
  e.target.value = "";
};
$("gt").innerHTML = GT.map((g) => `<option>${g}</option>`).join("");
try {
  S = Object.assign(S0(), JSON.parse(localStorage.getItem("assets_v1")));
} catch (e) {}
S.src = Object.assign(S0().src, S.src);
dedupeAssets();
if (S.src.tam == U + "5000000001202") delete S.src.tam;
if (S.sv != 2) {
  S.sell = { gold: 1.5, coin: 2, cur: 1 };
  S.sv = 2;
}
try {
  navigator.storage.persist().catch(() => {});
} catch (e) {}
setCat("gold");
render();
if (!S.on.t || Date.now() - S.on.t > 18e5)
  setTimeout(() => fetchPrices(true), 300);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && (!S.on.t || Date.now() - S.on.t > 18e5))
    fetchPrices(true);
});
let swReg = null,
  swWaiting = null;
function showUpdate() {
  const u = $("upd");
  if (u) u.hidden = false;
}
$("upd-btn").onclick = () => {
  if (swWaiting) swWaiting.postMessage({ type: "SKIP_WAITING" });
  else location.reload();
};
$("upd-later").onclick = () => {
  $("upd").hidden = true;
};
if (location.protocol.indexOf("http") == 0 && "serviceWorker" in navigator) {
  try {
    navigator.serviceWorker
      .register("sw.js")
      .then((reg) => {
        swReg = reg;
        if (reg.waiting) {
          swWaiting = reg.waiting;
          showUpdate();
        }
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state == "installed" && navigator.serviceWorker.controller) {
              swWaiting = nw;
              showUpdate();
            }
          });
        });
        setInterval(() => {
          reg.update().catch(() => {});
        }, 3600e3);
      })
      .catch(() => {});
    let swReloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!swReloading) {
        swReloading = true;
        location.reload();
      }
    });
  } catch (e) {}
}
