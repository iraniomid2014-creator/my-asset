const $ = (i) => document.getElementById(i),
  DG = "۰۱۲۳۴۵۶۷۸۹",
  AR = "٠١٢٣٤٥٦٧٨٩";
// تبدیل متن عدد به عدد: ارقام فارسی/عربی، جداکننده هزارگان و اعشار.
// «1,5» یعنی یک‌ونیم (نه ۱۵) و «1,500» یعنی هزاروپانصد.
const n = (s) => {
  let x = String(s)
    .replace(/[۰-۹]/g, (d) => DG.indexOf(d))
    .replace(/[٠-٩]/g, (d) => AR.indexOf(d))
    .replace(/[٬\s]/g, "")
    .replace(/٫/g, ".")
    .replace(/[^0-9.,-]/g, "");
  const dot = x.lastIndexOf("."),
    com = x.lastIndexOf(",");
  if (dot >= 0 && com >= 0) {
    // هرکدام آخر آمده، جداکننده اعشار است و دیگری هزارگان.
    x =
      dot > com
        ? x.replace(/,/g, "")
        : x.replace(/\./g, "").replace(",", ".");
  } else if (com >= 0) {
    x = /^-?\d{1,3}(,\d{3})+$/.test(x)
      ? x.replace(/,/g, "")
      : x.replace(/,(?=[^,]*,)/g, "").replace(",", ".");
  } else if (dot >= 0 && x.indexOf(".") != dot) {
    x = /^-?\d{1,3}(\.\d{3})+$/.test(x)
      ? x.replace(/\./g, "")
      : x.replace(/\.(?=[^.]*\.)/g, "");
  }
  return parseFloat(x) || 0;
};
// مثل n ولی ورودی خالی/بی‌عدد را null می‌دهد تا «خالی» با «صفر» قاطی نشود.
const pn = (s) => {
  const t = String(s).trim();
  if (!t || !/[0-9۰-۹٠-٩]/.test(t)) return null;
  const v = n(t);
  return Number.isFinite(v) ? v : null;
};
const f = (x, d = 0) => x.toLocaleString("fa-IR", { maximumFractionDigits: d });
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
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
const IC = { gold: "◆", coin: "●", cur: "$", fund: "▲" };

const TG = "https://call2.tgju.org/ajax.json",
  TM = {
    usd: "price_dollar_rl",
    gbp: "price_gbp",
    oz: "ons",
    g18: "geram18",
    fund: "ime_fund_ayar",
  };
// حالت پیش‌فرض هر قیمت؛ نمایش و محاسبه هر دو از همین استفاده می‌کنند
// تا برچسب حالت با مبنای واقعی قیمت یکی باشد.
const defMode = (k) => (k == "nim" || k == "rob" ? "formula" : "online");
// سکه نیم/ربع منبع آنلاین ندارد، پس حالت «آنلاین» برایشان عرضه نمی‌شود؛
// فرمول فقط برای طلای ۱۸ و سکه‌هاست.
function validMode(k, m) {
  if (m == "manual") return true;
  if (m == "online") return k != "nim" && k != "rob";
  if (m == "formula") return k == "g18" || k == "nim" || k == "rob";
  return false;
}
const S0 = () => ({
  assets: [],
  mode: {},
  man: {},
  w: {},
  on: {},
  onT: {},
  prev: {},
  prevT: {},
  prevIn: null,
  sell: { gold: 1.5, coin: 2, cur: 1 },
  src: {
    usd: U + "100000000001",
    gbp: U + "100000000008",
    g18: U + "5000000001102",
    fund: "https://servatmandi.com/TsetmcInstrument/Summary/34144395039913458",
  },
  bk: 0,
  sv: 0,
});
let S = S0(),
  ed = null,
  rm = null,
  cat = "gold",
  mergedMsg = null,
  lastFocus = null;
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
const cnt = (a) => (a.ct > 0 ? a.ct : 1);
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
// --- پاک‌سازی داده ذخیره‌شده / واردشده ---
// فایل پشتیبان خراب یا دستکاری‌شده نباید برنامه را خراب کند یا عدد
// بی‌معنی وارد جمع کند؛ هر بخش نامعتبر حذف یا به پیش‌فرض برگردانده می‌شود.
const pos = (v, max) =>
  typeof v == "number" && Number.isFinite(v) && v > 0 && (!max || v <= max)
    ? v
    : null;
const stamp = (v) =>
  typeof v == "number" && Number.isFinite(v) && v > 0 && v <= Date.now() + 864e5
    ? v
    : 0;
function cleanAsset(a, seen) {
  if (!a || typeof a != "object") return null;
  const t = a.t;
  if (!["gold", "coin", "cur", "fund"].includes(t)) return null;
  let id = a.id == null ? "" : String(a.id).slice(0, 64);
  if (!id || seen.has(id)) id = "a" + seen.size + Date.now().toString(36);
  seen.add(id);
  const o = { id, t, nm: typeof a.nm == "string" ? a.nm.slice(0, 80) : "" };
  if (t == "gold") {
    o.gt = typeof a.gt == "string" && a.gt ? a.gt.slice(0, 40) : "سایر";
    o.wt = pos(a.wt, 1e6);
    o.ct = pos(a.ct, 1e6) || 1;
    o.kr = pos(a.kr, 24);
    if (!o.wt || !o.kr) return null;
  } else if (t == "coin") {
    if (a.kd != "nim" && a.kd != "rob") return null;
    o.kd = a.kd;
    o.ct = pos(a.ct, 1e6);
    if (!o.ct) return null;
  } else if (t == "cur") {
    if (a.cc != "usd" && a.cc != "gbp") return null;
    o.cc = a.cc;
    o.am = pos(a.am, 1e12);
    if (!o.am) return null;
  } else {
    o.ct = pos(a.ct, 1e9);
    if (!o.ct) return null;
  }
  return o;
}
function cleanState(d, imported, notes) {
  const s = S0();
  if (!d || typeof d != "object") return s;
  const seen = new Set();
  if (Array.isArray(d.assets)) {
    for (const a of d.assets.slice(0, 1000)) {
      const c = cleanAsset(a, seen);
      if (c) s.assets.push(c);
      else if (notes) notes.dropped = (notes.dropped || 0) + 1;
    }
  }
  const numMap = (src, max) => {
    const o = {};
    if (src && typeof src == "object")
      for (const [k] of KS) {
        const v = pos(src[k], max);
        if (v) o[k] = v;
      }
    return o;
  };
  s.man = numMap(d.man, 1e12);
  s.w = numMap(d.w, 1000);
  s.on = numMap(d.on, 1e12);
  s.prev = numMap(d.prev, 1e12);
  if (d.on && typeof d.on == "object") s.on.t = stamp(d.on.t) || undefined;
  const timeMap = (src) => {
    const o = {};
    if (src && typeof src == "object")
      for (const [k] of KS) if (stamp(src[k])) o[k] = src[k];
    return o;
  };
  s.onT = timeMap(d.onT);
  s.prevT = timeMap(d.prevT);
  if (
    d.prevIn &&
    pos(d.prevIn.usd, 1e12) &&
    pos(d.prevIn.oz, 1e12) &&
    stamp(d.prevIn.t)
  )
    s.prevIn = { usd: d.prevIn.usd, oz: d.prevIn.oz, t: d.prevIn.t };
  if (d.mode && typeof d.mode == "object")
    for (const [k] of KS) {
      const m = d.mode[k];
      if (validMode(k, m)) s.mode[k] = m;
      // حالت «آنلاین» سکه در نسخه‌های قبل منبع نداشت و عملا قیمت دستی
      // استفاده می‌شد؛ همان مبنا حفظ می‌شود، وگرنه فرمول.
      else if (m == "online" && (k == "nim" || k == "rob"))
        s.mode[k] = s.man[k] ? "manual" : "formula";
    }
  if (d.sell && typeof d.sell == "object")
    for (const k of ["gold", "coin", "cur"]) {
      const v = d.sell[k];
      if (typeof v == "number" && Number.isFinite(v))
        s.sell[k] = Math.min(100, Math.max(0, v));
    }
  if (d.src && typeof d.src == "object")
    for (const k of Object.keys(s.src)) {
      const v = d.src[k];
      if (v === "") {
        s.src[k] = "";
        continue;
      }
      if (typeof v != "string") continue;
      let ok = false;
      try {
        const u = new URL(v);
        // لینک واردشده از فایل پشتیبان کورکورانه fetch نمی‌شود؛
        // فقط منبع شناخته‌شده خود برنامه پذیرفته می‌شود.
        ok =
          u.protocol == "https:" &&
          (!imported || u.hostname == "servatmandi.com");
      } catch (e) {}
      if (ok) s.src[k] = v;
      else if (notes && imported) notes.srcReset = true;
    }
  s.bk = stamp(d.bk);
  s.sv = d.sv == 2 ? 2 : 0;
  return s;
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
const W = (k) => (S.w[k] > 0 ? S.w[k] : W0[k]),
  gk = (a) => a.t;
// فرمول قیمت — عینا همان فرمول قبلی برنامه.
function formulaPrice(k, u, z) {
  const g = (u * z) / 31.1035;
  return k == "g18" ? g * 0.75 : g * 0.9 * W(k);
}
function P(k) {
  const m = validMode(k, S.mode[k]) ? S.mode[k] : defMode(k);
  if (m == "manual") return S.man[k] > 0 ? S.man[k] : null;
  if (m == "online")
    return S.on[k] > 0 ? S.on[k] : S.man[k] > 0 ? S.man[k] : null;
  const u = P("usd"),
    z = P("oz");
  if (!u || !z) return null;
  return formulaPrice(k, u, z);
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
  sd = (k) =>
    S.sell && typeof S.sell[k] == "number"
      ? Math.min(100, Math.max(0, S.sell[k]))
      : SD0[k];
function sellVal(a) {
  if (a.t == "fund") return val(a);
  if (a.t == "coin") {
    const u = P(a.kd);
    return u ? cnt(a) * u * (1 - sd("coin") / 100) : null;
  }
  const v = val(a);
  return v == null ? null : v * (1 - sd(a.t == "gold" ? "gold" : "cur") / 100);
}
// تغییر نسبت به دریافت قبلی؛ درصد همان محاسبه قبلی است و فقط مبنای
// مقایسه هم‌جنس و برچسب دوره‌اش روشن شده: حالت فرمولی با فرمولِ
// ورودی‌های قبلی، حالت آنلاین با قیمت آنلاین قبلی، دستی بدون تغییر.
function delta(k, labelled) {
  const m = validMode(k, S.mode[k]) ? S.mode[k] : defMode(k);
  if (m == "manual") return "";
  const cur = P(k);
  let old = null,
    oldT = 0;
  if (m == "formula") {
    if (S.prevIn) {
      old = formulaPrice(k, S.prevIn.usd, S.prevIn.oz);
      oldT = S.prevIn.t;
    }
  } else {
    old = S.prev && S.prev[k];
    oldT = (S.prevT && S.prevT[k]) || 0;
  }
  if (!cur || !old || old <= 0) return "";
  const d = ((cur - old) / old) * 100;
  if (Math.abs(d) < 0.05) return "";
  const when = oldT
    ? "دریافت قبلی: " + new Date(oldT).toLocaleString("fa-IR")
    : "دریافت قبلی";
  return `<small class="${d > 0 ? "up" : "dn"}" title="${esc(when)}" aria-label="تغییر ${f(Math.abs(d), 1)} درصد نسبت به ${esc(when)}">${d > 0 ? "▲" : "▼"} ${f(Math.abs(d), 1)}٪${labelled ? " از دریافت قبلی" : ""}</small>`;
}
function ageText(t) {
  if (!t) return "زمان دریافت نامشخص";
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 1) return "همین الان";
  if (m < 60) return f(m) + " دقیقه پیش";
  const h = Math.round(m / 60);
  if (h < 24) return f(h) + " ساعت پیش";
  return f(Math.round(h / 24)) + " روز پیش";
}
function save() {
  try {
    localStorage.setItem("assets_v1", JSON.stringify(S));
  } catch (e) {
    $("wn").hidden = false;
  }
}
function render() {
  // گروه‌های باز، فوکوس و متن در حال تایپ با هر بازترسیم حفظ می‌شود
  // تا دریافت خودکار قیمت، کار نیمه‌کاره کاربر را خراب نکند.
  const openGroups = new Set(
    [...document.querySelectorAll("details[data-g]")]
      .filter((d) => d.open)
      .map((d) => d.dataset.g),
  );
  const ae = document.activeElement;
  let foc = null;
  if (
    ae &&
    ae.dataset &&
    (ae.dataset.k || ae.dataset.s) &&
    (ae.tagName == "INPUT" || ae.tagName == "SELECT")
  )
    foc = {
      k: ae.dataset.k,
      f: ae.dataset.f,
      s: ae.dataset.s,
      v: ae.tagName == "INPUT" ? ae.value : null,
      sel: ae.tagName == "INPUT" ? ae.selectionStart : null,
    };
  let tot = 0,
    priced = 0,
    sub = { gold: 0, coin: 0, cur: 0, fund: 0 },
    subPriced = { gold: 0, coin: 0, cur: 0, fund: 0 },
    miss = new Set(),
    gw = 0,
    ge = 0,
    gc = 0,
    by = {},
    fu = 0,
    fv = 0,
    fvPriced = false;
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
      priced++;
      sub[gk(a)] += v;
      subPriced[gk(a)]++;
    }
    if (a.t == "fund") {
      fu += cnt(a);
      fv += v || 0;
      if (v != null) fvPriced = true;
    }
    if (a.t == "gold") {
      const c = cnt(a),
        w = c * a.wt,
        g = a.gt || "سایر",
        b = (by[g] = by[g] || { c: 0, w: 0, v: 0, vp: false });
      gw += w;
      ge += (w * a.kr) / 18;
      gc += c;
      b.c += c;
      b.w += w;
      b.v += v || 0;
      if (v != null) b.vp = true;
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
        `<span><i style="background:${CL[k]}"></i>${LB[k]} ${subPriced[k] ? f(sub[k]) : "—"} · ${f(tot ? (sub[k] / tot) * 100 : 0)}٪</span>`,
    )
    .join("");
  const onKeys = Object.keys(TM).filter((k) => S.on[k] > 0),
    onTimes = onKeys.map((k) => S.onT[k]).filter(Boolean),
    fresh = !onKeys.length
      ? "قیمت آنلاین هنوز دریافت نشده"
      : onTimes.length
        ? "قدیمی‌ترین قیمت آنلاین: " +
          ageText(Math.min(...onTimes)) +
          (onKeys.length < Object.keys(TM).length
            ? " · بعضی قیمت‌ها دریافت نشده‌اند"
            : "")
        : "قیمت آنلاین هست، ولی زمان دقیق دریافتش نامشخص است";
  const prevTot = (typeof window !== 'undefined' && window.__prevTot) || 0;
  if (typeof window !== 'undefined') window.__prevTot = tot;
  $("sum").innerHTML =
    `<div><div class="m">ارزش کل (تومان)</div><div class="big" id="tot-num">${S.assets.length && !priced ? "—" : f(tot)}</div><div class="lg">${lg}</div></div><svg viewBox="0 0 100 100" aria-hidden="true"><circle r="${R}" cx="50" cy="50" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="13"/>${ring}</svg>` +
    (miss.size
      ? `<div class="er">قیمت ثبت‌نشده؛ در جمع نیامده: ${[...miss].map((k) => KS.find((x) => x[0] == k)[1]).join("، ")}</div>`
      : "") +
    `<small>${fresh}</small>`;
  (() => {
    const el = document.getElementById("tot-num");
    if (!el || !priced || prevTot === tot || typeof requestAnimationFrame !== "function") return;
    const t0 = performance.now(), dur = 700;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = f(prevTot + (tot - prevTot) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  })();
  $("strip").innerHTML = ["usd", "g18", "nim", "rob"]
    .map((k) => {
      const p = P(k),
        l = KS.find((x) => x[0] == k)[1];
      return `<div class="pc"><small>${l}</small><div class="pv">${p ? f(p) : "—"}</div><div>${delta(k)}</div></div>`;
    })
    .join("");
  let st = 0,
    stPriced = 0,
    ss = { gold: 0, coin: 0, cur: 0, fund: 0 },
    ssPriced = { gold: 0, coin: 0, cur: 0, fund: 0 };
  S.assets.forEach((a) => {
    const v = sellVal(a);
    if (v != null) {
      st += v;
      stPriced++;
      ss[gk(a)] += v;
      ssPriced[gk(a)]++;
    }
  });
  $("sell").hidden = !S.assets.length;
  $("sell").innerHTML = S.assets.length
    ? `<div class="m">ارزش فروش</div><div class="big2">${stPriced ? f(st) : "—"}</div>${Object.keys(
        ss,
      )
        .map((k) =>
          ssPriced[k]
            ? `<div class="r h"><span>${LB[k]}</span><span>${f(ss[k])}</span></div>`
            : "",
        )
        .join(
          "",
        )}<div class="h" style="flex-wrap:wrap"><small>کسر ٪: <label>طلا <input type="number" inputmode="decimal" min="0" max="100" data-k="gold" data-f="sell" value="${sd("gold")}" style="width:58px"></label> <label>سکه <input type="number" inputmode="decimal" min="0" max="100" data-k="coin" data-f="sell" value="${sd("coin")}" style="width:58px"></label> <label>ارز <input type="number" inputmode="decimal" min="0" max="100" data-k="cur" data-f="sell" value="${sd("cur")}" style="width:58px"></label></small></div>`
    : "";
  $("gs").innerHTML =
    gc || fu
      ? `<div class="card"><div class="m">طلای شما</div>${gc ? `<div class="big2">${f(gw, 2)} گرم</div><small>معادل ${f(ge, 2)} گرم ۱۸ عیار · ${f(gc)} قطعه</small>` : ""}${fu ? `<div><small>صندوق طلا: ${f(fu, 2)} واحد · ${fvPriced ? f(fv) + " تومان" : "قیمت نامشخص"}</small></div>` : ""}${
          gc
            ? `<details data-g="bytype"${openGroups.has("bytype") ? " open" : ""}><summary><small>به تفکیک نوع</small></summary>${Object.keys(
                by,
              )
                .map(
                  (g) =>
                    `<div class="r h"><span>${esc(g)} <small>(${f(by[g].c)} عدد)</small></span><span>${f(by[g].w, 2)} گرم · ${by[g].vp ? f(by[g].v) : "—"}</span></div>`,
                )
                .join("")}</details>`
            : ""
        }</div>`
      : "";
  const row = ([a, v]) =>
    `<div class="r"><div class="h"><b>${a.t == "gold" ? esc(a.gt || "طلا") : a.t == "coin" ? "سکه " + (KN[a.kd] || "") : a.t == "fund" ? "صندوق طلا" : a.cc == "usd" ? "دلار" : "پوند"}${a.nm ? " <small>· " + esc(a.nm) + "</small>" : ""}</b><span>${v == null ? "—" : f(v)}</span></div><div class="h"><small>${a.t == "gold" ? f(cnt(a)) + " عدد × " + f(a.wt, 3) + " گرم · عیار " + f(a.kr, 1) : a.t == "coin" ? f(cnt(a), 2) + " عدد" : a.t == "fund" ? f(cnt(a), 2) + " واحد" : f(a.am, 2)}</small><span><button type="button" class="ib" data-e="${esc(a.id)}">ویرایش</button> <button type="button" class="ib" data-d="${esc(a.id)}">${rm == a.id ? "مطمئنی؟" : "حذف"}</button></span></div></div>`;
  const gp = (t, l) => {
    const x = rows.filter((r) => gk(r[0]) == t);
    return x.length
      ? `<details class="card" data-g="${t}" style="border-inline-start:4px solid ${CL[t]}"${openGroups.has(t) ? " open" : ""}><summary><h2><i class="gd" style="background:${CL[t]}">${IC[t]}</i>${l}</h2><b>${subPriced[t] ? f(sub[t]) : "—"}</b></summary>${x.map(row).join("")}</details>`
      : "";
  };
  $("gp").innerHTML =
    gp("gold", "طلا") +
      gp("coin", "سکه") +
      gp("cur", "ارز") +
      gp("fund", "صندوق طلا") ||
    '<div class="card" style="text-align:center;padding:22px 14px"><div style="font-size:28px" aria-hidden="true">◆</div><p class="m" style="margin:8px 0">هنوز دارایی‌ای ثبت نشده.</p><button type="button" id="empty-add" style="background:linear-gradient(135deg,#c99a22,#e8c457);color:#000;border:0;font-weight:700;padding:9px 20px">＋ افزودن اولین دارایی</button></div>';
  const used = new Set(
      S.assets
        .filter((a) => a.t == "coin" || a.t == "fund")
        .map((a) => (a.t == "fund" ? "fund" : a.kd)),
    ),
    shown = (x) => ["usd", "gbp", "oz", "g18"].includes(x[0]) || used.has(x[0]);
  $("pr").innerHTML = KS.filter(shown)
    .map(([k, l, u, d]) => {
      const m = validMode(k, S.mode[k]) ? S.mode[k] : defMode(k),
        p = P(k),
        dc = k == "oz" ? 2 : 0,
        op = [];
      if (d) op.push(["formula", "فرمول"]);
      if (k != "nim" && k != "rob") op.push(["online", "آنلاین"]);
      op.push(["manual", "دستی"]);
      const onInfo =
        S.on[k] > 0
          ? `دریافت‌شده: ${f(S.on[k], dc)} · ${ageText(S.onT[k])}`
          : S.man[k] > 0
            ? "آنلاین دریافت نشده؛ قیمت دستی استفاده می‌شود"
            : "دریافت نشده";
      return `<div class="r"><div class="h"><b>${l}</b><span>${p ? f(p, dc) : "—"} <small>${u}</small> ${delta(k, true)}</span></div><div class="c"><select data-k="${k}" data-f="m" aria-label="حالت قیمت ${esc(l)}">${op.map(([v, t]) => `<option value="${v}"${v == m ? " selected" : ""}>${t}</option>`).join("")}</select>
 ${m == "manual" ? `<input data-k="${k}" data-f="man" inputmode="decimal" autocomplete="off" value="${S.man[k] ? esc(S.man[k]) : ""}" placeholder="قیمت دستی" aria-label="قیمت دستی ${esc(l)}">` : ""}
 ${m == "formula" && k != "g18" ? `<label><small>وزن</small> <input data-k="${k}" data-f="w" inputmode="decimal" value="${esc(W(k))}" style="width:80px" aria-label="وزن ${esc(l)} (گرم)"></label>` : ""}
 ${m == "online" ? `<small>${onInfo}</small><input data-k="${k}" data-f="man" inputmode="decimal" autocomplete="off" value="${S.man[k] ? esc(S.man[k]) : ""}" placeholder="دستی (اگر آنلاین نشد)" aria-label="قیمت دستی جایگزین ${esc(l)}">` : ""}</div></div>`;
    })
    .join("");
  // فقط منابعی نشان داده می‌شوند که واقعا در دریافت قیمت استفاده می‌شوند.
  $("sr").innerHTML = KS.filter(([k]) => k in S.src && shown([k]))
    .map(
      ([k, l]) =>
        `<label for="src-${k}"><small>${l}</small></label><input id="src-${k}" data-s="${k}" dir="ltr" style="width:100%;margin:2px 0 6px" value="${esc(S.src[k] || "")}" placeholder="https://servatmandi.com/Entity/Summary/...">`,
    )
    .join("");
  $("bm").textContent = S.bk
    ? "آخرین پشتیبان: " + new Date(S.bk).toLocaleString("fa-IR")
    : "هنوز پشتیبان نگرفته‌ای";
  if (foc) {
    const el = [...document.querySelectorAll("input,select")].find(
      (x) =>
        x.dataset &&
        x.dataset.k == foc.k &&
        x.dataset.f == foc.f &&
        x.dataset.s == foc.s,
    );
    if (el) {
      if (foc.v != null) el.value = foc.v;
      el.focus();
      if (foc.sel != null && el.setSelectionRange)
        try {
          el.setSelectionRange(foc.sel, foc.sel);
        } catch (e) {}
    }
  }
}
// --- دریافت قیمت ---
// مهلت زمانی، خواندن بدنه پاسخ را هم پوشش می‌دهد تا پاسخ نیمه‌کاره
// دکمه دریافت را برای همیشه قفل نکند.
async function fetchBody(url, ms, kind) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) return { why: "http" + r.status };
    return { body: kind == "json" ? await r.json() : await r.text() };
  } catch (e) {
    return {
      why: e && e.name == "SyntaxError" ? "nf" : "net",
    };
  } finally {
    clearTimeout(t);
  }
}
// قیمت خوانده‌شده از صفحه باید در بازه معقول باشد و نسبت به قیمت
// قبلی جهش absurd نداشته باشد (مثلا عدد حجم معاملات به‌جای قیمت).
const RANGE = {
  usd: [1000, 1e8],
  gbp: [1000, 1e8],
  oz: [100, 1e5],
  g18: [1e5, 1e9],
  fund: [10, 1e7],
};
function sane(k, v) {
  if (!(v > 0) || !Number.isFinite(v)) return false;
  const r = RANGE[k];
  if (r && (v < r[0] || v > r[1])) return false;
  const old = S.on[k];
  if (old > 0 && (v > old * 10 || v < old / 10)) return false;
  return true;
}
async function grab(url) {
  let why = "net";
  for (const p of [
    "",
    "https://r.jina.ai/",
    "https://api.allorigins.win/raw?url=",
  ]) {
    const r = await fetchBody(
      !p ? url : p.includes("jina") ? p + url : p + encodeURIComponent(url),
      p ? 20000 : 8000,
      "text",
    );
    if (!r.body) {
      if (why != "nf") why = r.why;
      continue;
    }
    const m = r.body
        .replace(/<[^>]*>/g, " ")
        .match(
          /آخرین\s*(?:قیمت|ارزش|مقدار)[\s|:：*]*([0-9۰-۹٠-٩][0-9۰-۹٠-٩,٬.٫]*)/,
        ),
      v = m && n(m[1]);
    if (v > 0) return { v };
    why = "nf";
  }
  return { why };
}
function parseTgju(body) {
  const cur = body && body.current;
  if (!cur || typeof cur != "object") return null;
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
    const val2 = k == "oz" ? v : v / 10;
    if (!sane(k, val2)) continue;
    out[k] = val2;
    got++;
  }
  return got ? { out, stale } : null;
}
// قیمت‌های آماده کنار برنامه (prices.json): ثروتمندی و TSETMC را
// GitHub Actions هر چند دقیقه تازه می‌کند؛ منبع اصلی همین است.
async function grabPricesFile() {
  const r = await fetchBody("prices.json?t=" + Date.now(), 10000, "json");
  const p = r.body && r.body.prices;
  if (!p || !(Date.now() - (r.body.t || 0) < 45 * 60e3)) return null;
  const out = {};
  for (const k in TM) if (sane(k, p[k])) out[k] = p[k];
  return Object.keys(out).length ? out : null;
}
async function grabJson() {
  // دو آینه TGJU موازی؛ واسطه عمومی فقط اگر هر دو نشدند.
  const one = async (u) => {
    const r = await fetchBody(u, 15000, "json");
    return r.body ? parseTgju(r.body) || { why: "nf" } : { why: r.why };
  };
  const mirrors = [TG, "https://call1.tgju.org/ajax.json"].map(one);
  const first = await Promise.any(
    mirrors.map((p) =>
      p.then((r) => {
        if (!r.out) throw r;
        return r;
      }),
    ),
  ).catch((e) => (e.errors && e.errors[0]) || { why: "net" });
  if (first && first.out) return first;
  const viaProxy = await one(
    "https://api.allorigins.win/raw?url=" + encodeURIComponent(TG),
  );
  return viaProxy.out ? viaProxy : { why: viaProxy.why || first.why || "net" };
}
async function grabFund() {
  const r = await fetchBody(
    "https://cdn.tsetmc.com/api/ClosingPrice/GetClosingPriceInfo/34144395039913458",
    20000,
    "json",
  );
  if (!r.body) return { why: r.why };
  const cp = r.body && r.body.closingPriceInfo,
    v = cp && (cp.pDrCotVal > 0 ? cp.pDrCotVal : cp.pClosing);
  return v > 0 && sane("fund", v / 10) ? { v: v / 10 } : { why: "nf" };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fetching = false,
  autoRetries = 0,
  lastFetchAt = 0;
$("fx").onclick = () => {
  autoRetries = 0;
  fetchPrices(false);
};
async function fetchPrices(auto) {
  if (fetching) return;
  fetching = true;
  lastFetchAt = Date.now();
  $("fx").disabled = true;
  $("os").textContent = "در حال دریافت قیمت…";
  const upd = {},
    bad = [];
  try {
    const ready = await grabPricesFile();
    if (ready) Object.assign(upd, ready);
    // TGJU فقط برای قیمت‌هایی که فایل آماده ندارد، پشتیبان است.
    if (Object.keys(upd).length < Object.keys(TM).length) {
      let j = await grabJson();
      for (let attempt = 1; attempt < 3 && !j.out; attempt++) {
        await sleep(1500);
        $("os").textContent =
          `دریافت ناموفق بود؛ تلاش دوباره (${attempt + 1} از ۳)…`;
        j = await grabJson();
      }
      if (j.out)
        for (const k in j.out) if (!upd[k]) upd[k] = j.out[k];
      else if (!ready) for (const k in TM) bad.push([k, j.why]);
      if (j.stale && j.stale.length)
        for (const k of j.stale) if (!upd[k]) bad.push([k, "stale"]);
    }
    // راه‌های جایگزین مستقل از هم‌اند و موازی اجرا می‌شوند.
    const tasks = [];
    // صندوق عیار اول مستقیم از TSETMC روی گوشی کاربر؛ اگر نشد، قیمت آماده می‌ماند.
    tasks.push(
        (async () => {
          const fr = await grabFund();
          if (fr.v) return ["fund", fr.v];
          if (upd.fund) return ["fund", upd.fund];
          if (S.src.fund) {
            const r = await grab(S.src.fund);
            if (r.v && sane("fund", r.v / 10)) return ["fund", r.v / 10];
            return ["fund", null, fr.why || r.why];
          }
          return ["fund", null, fr.why];
        })(),
      );
    // اگر TGJU برای بعضی قیمت‌ها ناقص ماند، از صفحه خلاصه همان قیمت تلاش کن.
    for (const k of ["usd", "gbp", "g18"])
      if (!upd[k] && S.src[k])
        tasks.push(
          grab(S.src[k]).then((r) =>
            r.v && sane(k, r.v / 10) ? [k, r.v / 10] : [k, null, r.why],
          ),
        );
    for (const [k, v, why] of await Promise.all(tasks)) {
      if (v) {
        upd[k] = v;
        const bi = bad.findIndex((b) => b[0] == k);
        if (bi >= 0) bad.splice(bi, 1);
      } else if (!bad.some((b) => b[0] == k)) bad.push([k, why || "nf"]);
    }
    const ok = Object.keys(upd);
    if (ok.length) {
      const now = Date.now(),
        oldUsd = S.on.usd,
        oldOz = S.on.oz,
        oldInT = Math.min(S.onT.usd || Infinity, S.onT.oz || Infinity);
      if ((upd.usd || upd.oz) && oldUsd > 0 && oldOz > 0)
        S.prevIn = {
          usd: oldUsd,
          oz: oldOz,
          t: Number.isFinite(oldInT) ? oldInT : S.on.t || now,
        };
      for (const k of ok) {
        if (S.on[k] > 0) {
          S.prev[k] = S.on[k];
          S.prevT[k] = S.onT[k] || S.on.t || 0;
        }
        S.on[k] = upd[k];
        S.onT[k] = now;
      }
      // موفقیت ناقص، تازگی کلی ثبت نمی‌کند؛ زمان هر قیمت جداست.
      if (!bad.length) S.on.t = now;
      save();
    }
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
    // موفقیت ناقص هم دوباره تلاش می‌شود؛ قیمت‌های موفق سر جایشان می‌مانند
    // و فقط همان‌های ناموفق با زمان قدیمی‌شان برچسب می‌خورند.
    if (bad.length && autoRetries < 2) {
      autoRetries++;
      $("os").textContent += " · ۲۰ ثانیه دیگر دوباره تلاش می‌کنم…";
      setTimeout(() => fetchPrices(true), 20000);
    } else if (!bad.length) autoRetries = 0;
  } catch (e) {
    $("os").textContent = "دریافت قیمت ناموفق بود؛ دوباره تلاش کن.";
  } finally {
    $("fx").disabled = false;
    fetching = false;
    render();
  }
}
document.addEventListener("change", (e) => {
  const t = e.target,
    k = t.dataset.k;
  if (t.dataset.s) {
    const v = t.value.trim();
    if (!v) {
      S.src[t.dataset.s] = "";
      save();
      return;
    }
    let ok = false;
    try {
      ok = new URL(v).protocol == "https:";
    } catch (err) {}
    if (!ok) {
      showToast("لینک منبع باید با https:// شروع شود");
      t.value = S.src[t.dataset.s] || "";
      return;
    }
    S.src[t.dataset.s] = v;
    save();
    return;
  }
  if (!k) return;
  const fld = t.dataset.f;
  if (fld == "m") {
    if (validMode(k, t.value)) S.mode[k] = t.value;
  } else if (fld == "sell") {
    if (!t.value.trim()) {
      S.sell[k] = SD0[k];
      showToast("درصد کسر فروش به مقدار پیش‌فرض برگشت");
    } else {
      const v = pn(t.value);
      if (v == null) showToast("درصد کسر فروش معتبر نیست");
      else {
        S.sell[k] = Math.min(100, Math.max(0, v));
        if (S.sell[k] != v) showToast("درصد کسر فروش بین ۰ تا ۱۰۰ است");
      }
    }
  } else if (fld == "man" || fld == "w") {
    if (!t.value.trim()) {
      delete S[fld][k];
      showToast(fld == "man" ? "قیمت دستی پاک شد" : "وزن به مقدار پیش‌فرض برگشت");
    } else {
      const v = pn(t.value),
        max = fld == "w" ? 1000 : 1e12;
      if (v == null || !(v > 0) || v > max)
        showToast(fld == "man" ? "قیمت دستی باید عددی مثبت باشد" : "وزن باید عددی مثبت باشد");
      else S[fld][k] = v;
    }
  }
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
document.addEventListener("keydown", (e) => {
  if (!$("sh").classList.contains("on")) return;
  if (e.key == "Escape") closeSh();
  if (e.key == "Tab") {
    const els = [
      ...document.querySelectorAll(".pn button, .pn input, .pn select"),
    ].filter((x) => x.offsetParent !== null);
    if (!els.length) return;
    const first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && document.activeElement == first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement == last) {
      e.preventDefault();
      first.focus();
    }
  }
});
function tab(i) {
  $("pa").hidden = i != 1;
  $("pb").hidden = i != 2;
  $("t1").classList.toggle("on", i == 1);
  $("t2").classList.toggle("on", i == 2);
  $("t1").setAttribute("aria-selected", i == 1 ? "true" : "false");
  $("t2").setAttribute("aria-selected", i == 2 ? "true" : "false");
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
  lastFocus = document.activeElement;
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
  const first = document.querySelector(
    `.pn [data-t="${cat}"] input, .pn [data-t="${cat}"] select`,
  );
  if (first) first.focus();
}
function closeSh() {
  $("sh").classList.remove("on");
  ed = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus();
  lastFocus = null;
}
$("fab").onclick = () => openSh();
$("cl").onclick = closeSh;
$("t1").onclick = () => tab(1);
$("t2").onclick = () => tab(2);
const mergeMsg = (a) =>
  a.t == "gold"
    ? `به ${a.gt} موجود اضافه شد: +${f(cnt(a))} عدد`
    : a.t == "coin"
      ? `به سکه ${KN[a.kd] || ""} اضافه شد: +${f(cnt(a))} عدد`
      : a.t == "cur"
        ? `به ${a.cc == "usd" ? "دلار" : "پوند"} اضافه شد: +${f(a.am, 2)}`
        : `به صندوق طلا اضافه شد: +${f(cnt(a), 2)} واحد`;
$("sv").onclick = () => {
  const a = {
      id: ed || Date.now().toString(36),
      t: cat,
      nm: $("nm").value.trim().slice(0, 80),
    },
    er = (s) => {
      $("er").textContent = s;
    };
  if (cat == "gold") {
    a.gt = $("gt").value;
    a.wt = pn($("wt").value);
    a.ct = $("gc").value.trim() ? pn($("gc").value) : 1;
    a.kr = $("kr").value.trim() ? pn($("kr").value) : 18;
    if (!(a.wt > 0 && a.ct > 0 && a.kr > 0 && a.kr <= 24))
      return er("وزن، تعداد و عیار (حداکثر ۲۴) را درست وارد کن");
  }
  if (cat == "coin") {
    a.kd = $("kd").value;
    a.ct = pn($("kc").value);
    if (!(a.ct > 0)) return er("تعداد را وارد کن");
  }
  if (cat == "cur") {
    a.cc = $("cc").value;
    a.am = pn($("am").value);
    if (!(a.am > 0)) return er("مقدار را وارد کن");
  }
  if (cat == "fund") {
    a.ct = pn($("fc").value);
    if (!(a.ct > 0)) return er("تعداد واحد را وارد کن");
  }
  // ویرایش هم همان قاعده ادغام افزودن را دارد تا ردیف تکراری ساخته
  // نشود و بعدا بی‌خبر در شروع برنامه ادغام نشود.
  const i = S.assets.findIndex((x) => x.id == a.id),
    rest = S.assets.filter((x) => x.id != a.id),
    ex = rest.find((x) => sameAsset(x, a));
  if (ex) {
    mergeInto(ex, a);
    S.assets = rest;
    mergedMsg = mergeMsg(a);
  } else if (i >= 0) S.assets[i] = a;
  else S.assets.push(a);
  save();
  closeSh();
  render();
  if (mergedMsg) {
    showToast(mergedMsg);
    mergedMsg = null;
  }
};
$("ex").onclick = () => {
  if (!confirm("فایل پشتیبان از اطلاعات فعلی ذخیره شود؟")) return;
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
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  render();
};
$("im").onclick = () => $("fi").click();
$("fi").onchange = (e) => {
  const fl = e.target.files[0];
  e.target.value = "";
  if (!fl) return;
  if (fl.size > 2e6) {
    $("bm").textContent = "فایل پشتیبان بیش از حد بزرگ است";
    return;
  }
  const r = new FileReader();
  r.onload = () => {
    let d = null;
    try {
      d = JSON.parse(r.result);
    } catch (x) {}
    if (!d || !Array.isArray(d.assets)) {
      $("bm").textContent = "فایل معتبر نیست";
      return;
    }
    const notes = {},
      next = cleanState(d, true, notes);
    if (
      !confirm(
        `این پشتیبان ${f(next.assets.length)} دارایی دارد و جای اطلاعات فعلی را می‌گیرد. ادامه می‌دهی؟`,
      )
    ) {
      $("bm").textContent = "بازیابی لغو شد؛ اطلاعات فعلی دست نخورد";
      return;
    }
    S = next;
    dedupeAssets();
    save();
    render();
    $("bm").textContent =
      "بازیابی شد ✓" +
      (notes.dropped ? ` (${f(notes.dropped)} ردیف نامعتبر حذف شد)` : "") +
      (notes.srcReset ? "؛ لینک منبع ناشناخته به پیش‌فرض برگشت" : "");
  };
  r.readAsText(fl);
};
$("gt").innerHTML = GT.map((g) => `<option>${esc(g)}</option>`).join("");
try {
  S = cleanState(JSON.parse(localStorage.getItem("assets_v1")), false);
} catch (e) {
  S = S0();
}
dedupeAssets();
if (S.sv != 2) {
  S.sell = { gold: 1.5, coin: 2, cur: 1 };
  S.sv = 2;
  save();
}
try {
  navigator.storage.persist().catch(() => {});
} catch (e) {}
setCat("gold");
render();
const stalePrices = () =>
  Object.keys(TM).some(
    (k) => !(S.on[k] > 0) || Date.now() - (S.onT[k] || S.on.t || 0) > 18e5,
  );
if (stalePrices()) setTimeout(() => fetchPrices(true), 300);
document.addEventListener("visibilitychange", () => {
  if (
    !document.hidden &&
    stalePrices() &&
    Date.now() - lastFetchAt > 300e3
  )
    fetchPrices(true);
});
let swWaiting = null;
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
    // فقط اگر صفحه از قبل زیر کنترل نسخه قبلی بوده، با فعال شدن نسخه
    // جدید بارگذاری دوباره می‌شود؛ نصب اول نباید صفحه را رفرش کند.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (reg.waiting && hadController) {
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
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
      })
      .catch(() => {});
    let swReloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !swReloading) {
        swReloading = true;
        location.reload();
      }
    });
  } catch (e) {}
}

// حالت تیره/روشن با دکمه ساده، انتخاب کاربر ذخیره می‌شود.
const rootEl = document.documentElement || { dataset: {} };
try {
  const th = localStorage.getItem("assets_theme");
  if (th) rootEl.dataset.theme = th;
} catch (e) {}
function isDark() {
  return (
    rootEl.dataset.theme == "dark" ||
    (!rootEl.dataset.theme &&
      typeof matchMedia == "function" &&
      matchMedia("(prefers-color-scheme: dark)").matches)
  );
}
function themeBtn() {
  if ($("th")) $("th").textContent = isDark() ? "☀️" : "🌙";
}
if ($("th"))
  $("th").onclick = () => {
    rootEl.dataset.theme = isDark() ? "light" : "dark";
    try {
      localStorage.setItem("assets_theme", rootEl.dataset.theme);
    } catch (e) {}
    themeBtn();
  };
themeBtn();
