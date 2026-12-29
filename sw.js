// Service Worker — دارایی‌های من
// با هر تغییر در فایل‌های اصلی، CACHE را عوض کن (مثلا assets-v11)
// تا نسخه جدید با پیام «نسخه جدید آماده است» به کاربر پیشنهاد شود.
const CACHE = "assets-v11";
const CORE = [
  "index.html",
  "style.css",
  "app.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
];

self.addEventListener("install", (event) => {
  // عمداً skipWaiting نمی‌کنیم تا نسخه جدید اول در برنامه
  // با پیام «نسخه جدید آماده است» به کاربر نشان داده شود
  // و خود کاربر با دکمه به‌روزرسانی آن را اعمال کند.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)));
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          // فقط کش‌های قدیمی خود همین برنامه پاک می‌شوند؛ روی دامنه
          // مشترک github.io برنامه‌های دیگر هم کش دارند و نباید دست بخورند.
          keys
            .filter((k) => k.startsWith("assets-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isFontRequest(url) {
  return (
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com"
  );
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // فونت Vazirmatn: stale-while-revalidate؛ بعد از اولین بازدید آفلاین
  // هم در دسترس است و اگر کش نشده باشد فونت سیستمی جایگزین می‌شود.
  if (isFontRequest(url)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        const network = fetch(event.request)
          .then((response) => {
            if (response.ok || response.type === "opaque") {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => null);
        return cached || network || Response.error();
      }),
    );
    return;
  }

  // پوسته برنامه (صفحه و فایل‌های خودش): اول کشِ همین نسخه، بعد شبکه.
  // این‌طوری تا وقتی کاربر به‌روزرسانی را قبول نکرده («بعداً»)، همه
  // فایل‌ها از یک نسخه می‌آیند و نسخه جدید و قدیمی قاطی نمی‌شوند؛
  // با قبول به‌روزرسانی، کش نسخه جدید یکجا جای قبلی را می‌گیرد.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const key =
          event.request.mode === "navigate" ||
          url.pathname.endsWith("/") ||
          url.pathname.endsWith("index.html")
            ? "index.html"
            : event.request;
        const cached = await cache.match(key);
        if (cached) return cached;
        const response = await fetch(event.request).catch(() => null);
        if (response && response.ok)
          cache.put(key, response.clone());
        return response || Response.error();
      }),
    );
    return;
  }

  // بقیه درخواست‌ها (مثل TGJU و TSETMC): کش نکن، مستقیم از شبکه بگیر.
});
