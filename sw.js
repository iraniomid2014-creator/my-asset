// Service Worker — دارایی‌های من
// با هر تغییر در فایل‌های اصلی، CACHE را عوض کن (مثلا assets-v7)
// تا نسخه قدیمی به کاربر نشان داده نشود.
const CACHE = "assets-v6";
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
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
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

  // 1) صفحه اصلی و ناوبری: اول شبکه، بعد کش.
  // این‌طوری نسخه جدید index.html همیشه جای نسخه قدیمی را می‌گیرد.
  // فقط وقتی آفلاین هستیم، نسخه کش‌شده نشان داده می‌شود.
  if (
    event.request.mode === "navigate" ||
    url.pathname.endsWith("index.html")
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put("index.html", copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match("index.html")
            .then((cached) => cached || Response.error()),
        ),
    );
    return;
  }

  // 2) فونت Vazirmatn: stale-while-revalidate.
  // بعد از اولین بازدید، فایل فونت در کش می‌ماند و آفلاین هم لود می‌شود.
  // اگر هنوز کش نشده باشد، فونت سیستمی (Tahoma / system-ui در style.css)
  // به‌عنوان جایگزین استفاده می‌شود.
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

  // 3) بقیه فایل‌های همین سایت (style.css ،app.js ، آیکون‌ها):
  // اول کش، بعد شبکه — و نتیجه شبکه در کش به‌روز می‌شود.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        const network = fetch(event.request)
          .then((response) => {
            if (response.ok) cache.put(event.request, response.clone());
            return response;
          })
          .catch(() => null);
        return cached || network || Response.error();
      }),
    );
    return;
  }

  // 4) بقیه درخواست‌ها (مثل TGJU و TSETMC): کش نکن، مستقیم از شبکه بگیر.
});
