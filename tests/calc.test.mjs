// تست محاسبات برنامه — بدون هیچ وابستگی:  node --test tests/*.test.mjs
// app.js یک اسکریپت مرورگری است؛ اینجا با یک DOM ساختگی کوچک در vm
// اجرا می‌شود و توابع خالصش برای تست بیرون کشیده می‌شوند.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const el = () => ({
  hidden: false,
  textContent: "",
  innerHTML: "",
  value: "",
  dataset: {},
  style: {},
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  setAttribute() {},
  addEventListener() {},
  querySelectorAll: () => [],
  focus() {},
  click() {},
  remove() {},
});
const els = new Map();
const ctx = {
  console,
  setTimeout: () => 0,
  clearTimeout() {},
  setInterval: () => 0,
  document: {
    getElementById: (i) => {
      if (!els.has(i)) els.set(i, el());
      return els.get(i);
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener() {},
    createElement: () => el(),
    body: el(),
    activeElement: null,
    hidden: false,
  },
  localStorage: { getItem: () => null, setItem() {} },
  navigator: {},
  location: { protocol: "file:", reload() {} },
};
vm.createContext(ctx);
const src =
  readFileSync(new URL("../app.js", import.meta.url), "utf8") +
  `\n;globalThis.__api = { n, pn, P, val, sellVal, sameAsset, mergeInto,
    sane, cleanState, defMode, validMode, delta, S0,
    get S() { return S; }, set S(v) { S = v; } };`;
vm.runInContext(src, ctx);
const A = ctx.__api;
const reset = () => {
  A.S = A.S0();
};

test("تجزیه عدد: اعشار و هزارگان قاطی نمی‌شوند", () => {
  assert.equal(A.n("1,5"), 1.5); // نه ۱۵
  assert.equal(A.n("1,500"), 1500);
  assert.equal(A.n("۱۲٫۵"), 12.5);
  assert.equal(A.n("۱٬۲۳۴"), 1234);
  assert.equal(A.n("1.234.567"), 1234567);
  assert.equal(A.n("1,234.56"), 1234.56);
  assert.equal(A.n("1.234,56"), 1234.56);
  assert.equal(A.pn(""), null);
  assert.equal(A.pn("abc"), null);
  assert.equal(A.pn("۰"), 0);
});

test("حالت پیش‌فرض قیمت‌ها یکدست است", () => {
  assert.equal(A.defMode("g18"), "online");
  assert.equal(A.defMode("nim"), "formula");
  assert.equal(A.defMode("rob"), "formula");
  assert.equal(A.defMode("usd"), "online");
  assert.equal(A.validMode("nim", "online"), false);
  assert.equal(A.validMode("usd", "formula"), false);
});

test("فرمول قیمت طلای ۱۸ و سکه عین فرمول قبلی است", () => {
  reset();
  A.S.on.usd = 100000;
  A.S.on.oz = 3000;
  A.S.mode.g18 = "formula";
  const g = (100000 * 3000) / 31.1035;
  assert.ok(Math.abs(A.P("g18") - g * 0.75) < 1e-6);
  assert.ok(Math.abs(A.P("nim") - g * 0.9 * 4.0665) < 1e-6);
  assert.ok(Math.abs(A.P("rob") - g * 0.9 * 2.03225) < 1e-6);
});

test("تبدیل عیار در ارزش طلا", () => {
  reset();
  A.S.mode.g18 = "manual";
  A.S.man.g18 = 9000000;
  // ۲ قطعه × ۱۰ گرم عیار ۲۴ = معادل ۲۶٫۶۶ گرم ۱۸ عیار
  const v = A.val({ t: "gold", gt: "النگو", wt: 10, ct: 2, kr: 24 });
  assert.ok(Math.abs(v - ((2 * 10 * 24) / 18) * 9000000) < 1e-6);
  // عیار ۱۸ همان وزن ضرب قیمت
  assert.equal(
    A.val({ t: "gold", gt: "النگو", wt: 5, ct: 1, kr: 18 }),
    5 * 9000000,
  );
});

test("ارزش فروش با درصد کسر و سقف ۰ تا ۱۰۰", () => {
  reset();
  A.S.mode.g18 = "manual";
  A.S.man.g18 = 1000000;
  A.S.sell.gold = 10;
  assert.equal(
    A.sellVal({ t: "gold", gt: "زنجیر", wt: 10, ct: 1, kr: 18 }),
    9000000,
  );
  A.S.sell.gold = 500; // بیرون از بازه، در محاسبه سقف می‌خورد
  assert.equal(
    A.sellVal({ t: "gold", gt: "زنجیر", wt: 10, ct: 1, kr: 18 }),
    0,
  );
});

test("قاعده ادغام دارایی مشابه", () => {
  const gold = { t: "gold", gt: "النگو", wt: 5, kr: 18, ct: 1 };
  assert.equal(A.sameAsset(gold, { ...gold }), true);
  assert.equal(A.sameAsset(gold, { ...gold, wt: 6 }), false);
  assert.equal(A.sameAsset(gold, { ...gold, kr: 21 }), false);
  assert.equal(
    A.sameAsset({ t: "coin", kd: "nim" }, { t: "coin", kd: "nim" }),
    true,
  );
  assert.equal(
    A.sameAsset({ t: "coin", kd: "nim" }, { t: "coin", kd: "rob" }),
    false,
  );
  assert.equal(
    A.sameAsset({ t: "cur", cc: "usd" }, { t: "cur", cc: "gbp" }),
    false,
  );
  assert.equal(A.sameAsset({ t: "fund" }, { t: "fund" }), true);
  const ex = { t: "fund", ct: 100, nm: "" };
  A.mergeInto(ex, { t: "fund", ct: 50, nm: "خرید دوم" });
  assert.equal(ex.ct, 150);
  assert.equal(ex.nm, "خرید دوم");
  const cur = { t: "cur", cc: "usd", am: 10 };
  A.mergeInto(cur, { t: "cur", cc: "usd", am: 2.5 });
  assert.equal(cur.am, 12.5);
});

test("تغییر سکه فرمولی نسبت به دریافت قبلی نشان داده می‌شود", () => {
  reset();
  A.S.on.usd = 110000;
  A.S.on.oz = 3000;
  A.S.prevIn = { usd: 100000, oz: 3000, t: Date.now() - 3600e3 };
  const d = A.delta("nim", true);
  assert.match(d, /▲/);
  assert.match(d, /۱۰/); // ۱۰٪ رشد دلار
  assert.match(d, /از دریافت قبلی/);
  // حالت دستی تغییر نشان نمی‌دهد
  A.S.mode.nim = "manual";
  A.S.man.nim = 50000000;
  assert.equal(A.delta("nim"), "");
});

test("قیمت خوانده‌شده نامعقول رد می‌شود", () => {
  reset();
  assert.equal(A.sane("usd", 100000), true);
  assert.equal(A.sane("usd", 5), false);
  assert.equal(A.sane("g18", 9000000), true);
  assert.equal(A.sane("oz", 3000), true);
  A.S.on.usd = 100000;
  assert.equal(A.sane("usd", 5000000), false); // جهش ۵۰ برابری
  assert.equal(A.sane("usd", 120000), true);
});

test("پاک‌سازی پشتیبان خراب: ردیف نامعتبر حذف، بقیه سالم", () => {
  const notes = {};
  const s = A.cleanState(
    {
      assets: [
        { id: 'x"><script>', t: "fund", ct: 10, nm: "اوکی" },
        { t: "gold", gt: "النگو", wt: "پنج", kr: 18 },
        { t: "coin", kd: "tamam", ct: 1 },
        { t: "cur", cc: "usd", am: -5 },
        "خراب",
        { t: "gold", gt: "زنجیر", wt: 3, kr: 18, ct: 2 },
      ],
      sell: { gold: 999, coin: -3, cur: "x" },
      mode: { nim: "online", usd: "formula", g18: "online" },
      src: { usd: "https://evil.example/x", gbp: "javascript:alert(1)" },
      on: { usd: "گران", oz: 3000 },
    },
    true,
    notes,
  );
  assert.equal(s.assets.length, 2);
  assert.equal(notes.dropped, 4);
  assert.equal(s.sell.gold, 100);
  assert.equal(s.sell.coin, 0);
  assert.equal(s.sell.cur, 1);
  assert.equal(s.mode.nim, "formula"); // آنلاین سکه منبع نداشت
  assert.equal(s.mode.usd, undefined);
  assert.match(s.src.usd, /^https:\/\/servatmandi\.com\//);
  assert.match(s.src.gbp, /^https:\/\/servatmandi\.com\//);
  assert.equal(s.on.usd, undefined);
  assert.equal(s.on.oz, 3000);
});

test("حالت آنلاین قدیمی سکه با قیمت دستی، دستی می‌ماند", () => {
  const s = A.cleanState(
    { assets: [], mode: { rob: "online" }, man: { rob: 20000000 } },
    false,
  );
  assert.equal(s.mode.rob, "manual");
  assert.equal(s.man.rob, 20000000);
});
