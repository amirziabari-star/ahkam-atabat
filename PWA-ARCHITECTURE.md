# معماری آزمایشی PWA – جداسازی تصاویر از سند اصلی

## هدف
کاهش زمان آماده‌شدن رابط و فراهم‌کردن استفادهٔ آفلاین قابل‌اعتماد، بدون تغییر متن هیچ‌یک از ۳۲۴ حکم یا بایت‌های ۶۶ تصویر منبع.

## ساختار
- `index.html`: رابط کاربری، منطق جست‌وجو و بانک ۳۲۴ رکوردی.
- `page-images/{page}.jpg`: ۶۶ تصویر مستقل منبع.
- `manifest.webmanifest` و `icons/`: نصب و آیکون‌ها.
- `sw.js`: نصب پوستهٔ ضروری و ذخیره‌سازی پس‌زمینهٔ تصاویر.

## رفتار نصب و آفلاین – نسخهٔ v2
1. Service Worker ابتدا فقط سند اصلی، manifest و دو آیکون را دریافت و cache می‌کند؛ نصب پوسته به دریافت موفق ۶۶ تصویر وابسته نیست.
2. پس از فعال‌شدن و کنترل صفحه، مرورگر با پیام مستقل، ذخیره‌سازی تصاویر را آغاز می‌کند.
3. تصاویر در دسته‌های ۶تایی دریافت می‌شوند؛ هر تصویر تا سه بار تلاش دارد. خطای یک تصویر مانع نصب پوسته یا ذخیرهٔ سایر تصاویر نمی‌شود.
4. وضعیت ذخیره‌سازی در Cache API ثبت می‌شود و به صفحه گزارش می‌شود: در حال دریافت، کامل، یا ناقص؛ تعداد ذخیره‌شده و ناموفق نیز اعلام می‌شود.
5. در صورت نقص، دکمهٔ «تلاش دوباره برای ذخیرهٔ تصاویر» فقط پس از گزارش خطا ظاهر می‌شود و تصاویر موجود دوباره دانلود نمی‌شوند.
6. تصاویر پاسخ با بارگذاری eager درخواست می‌شوند تا درج پویا و lazy loading موجب تأخیر نامشخص در نمایش نشود. در صورت شکست دریافت، قاب تصویر پیام خطای روشن نشان می‌دهد.
7. مسیرهای navigation و منابع محلی cache-first هستند؛ در حالت آفلاین، صفحهٔ اصلی از cache ارائه می‌شود و تصویر ذخیره‌نشده پاسخ خطای کنترل‌شده می‌گیرد.

## بررسی مورد کاربر: «سفر مقدار مسافت»
- حکم آیت‌الله خامنه‌ای در صفحهٔ ۲۱ قرار دارد.
- حکم آیت‌الله سیستانی از پایین صفحهٔ ۲۱ آغاز و در بالای صفحهٔ ۲۲ با انتساب صریح پایان می‌یابد؛ هر دو صفحه باید نمایش داده شوند.
- تصویر PDF اصلی صفحات ۲۱ و ۲۲ مستقیماً بازبینی شد. مختصات ثبت‌شدهٔ کادر خامنه‌ای در صفحهٔ ۲۱ و کادر آغاز سیستانی در صفحهٔ ۲۱ با خطوط متن سازگارند.
- کادر سیستانی در صفحهٔ ۲۲ کوتاه است، زیرا فقط دو خط پایانی و انتساب در آن صفحه قرار دارد؛ مختصات فعلی با تصویر PDF هم‌خوان است و بی‌دلیل تغییر داده نشد.
- متن، انتساب مرجع، ۳۲۴ رکورد و تصاویر منبع در این اصلاح تغییر داده نشده‌اند.

## تضمین‌های حفظ محتوا
- آرایهٔ ۳۲۴ رکوردی و ترتیب آن دست‌نخورده باقی می‌ماند.
- ۶۶ تصویر JPEG همان بایت‌های استخراج‌شده از دادهٔ اصلی‌اند؛ هیچ بازفشرده‌سازی یا ویرایش تصویری انجام نشده است.
- این اصلاحات فقط در شاخهٔ آزمایشی `pwa-images-split-20261230` انجام می‌شوند؛ شاخهٔ `main` و سایت اصلی تغییر نمی‌کنند.

## آزمون‌ها
- آزمون‌های قبلی یکپارچگی داده و تصاویر همچنان مبنای این شاخه‌اند: ۳۲۴ رکورد برابر، ۶۶ تصویر و مجموع ۳٬۳۰۱٬۱۱۳ بایت.
- نسخهٔ v2 نیازمند آزمون مجدد شبیه‌سازی Service Worker، دریافت منابع، retry و بررسی واقعی مرورگر Android است.
- پیام «نسخهٔ آفلاین آماده است» فقط پس از ذخیره‌شدن هر ۶۶ تصویر نمایش داده می‌شود؛ کنترل‌شدن صفحه به‌تنهایی به‌معنی آماده‌بودن کامل آفلاین نیست.


## تشخیص تکمیلی v3
- نسخهٔ cache به `ahkam-atabat-images-v3-20261230` تغییر یافته تا نتایج ذخیره‌سازی ناقص نسخهٔ قبل با آزمون تازه اشتباه نشوند.
- هر پاسخ تصویری پیش از ذخیره باید HTTP موفق، content-type از نوع JPEG، امضای JPEG معتبر در ابتدا و انتها، و قابلیت بازیابی پس از cache.put داشته باشد.
- در صورت شکست، تعداد و نخستین علت خطا در صفحه نمایش داده می‌شود؛ خطاهای محدود نیز در وضعیت Service Worker ثبت می‌شوند.
- دسته‌های دریافت از ۶ به ۴ تصویر کاهش یافتند تا فشار هم‌زمان و تشخیص خطا آسان‌تر شود.
- این نسخه هنوز به آزمون واقعی Android نیاز دارد؛ نتیجهٔ شبیه‌سازی به‌تنهایی اثبات آفلاین بودن نیست.


## تشخیص v3.1 – lifecycle سرویس‌ورکر
- رابط کاربری دیگر قبل از نصب worker منتظر `navigator.serviceWorker.ready` به‌صورت نامحدود نمی‌ماند.
- stateهای worker بلافاصله پس از register پایش می‌شوند و وضعیت نصب/فعال‌سازی/شکست قابل مشاهده است.
- اگر پس از ۱۲ ثانیه worker فعال یا در حال نصب نباشد، پیام تشخیصی مشخص نمایش داده می‌شود.


### Lifecycle startup adjustment (2026-12-30)
Service-worker registration is initiated immediately by the final inline script rather than waiting for `window.load`. This avoids a stalled load event preventing all offline status diagnostics from starting. This change is experimental until verified on Android.


### Cache namespace and shell refresh (2026-12-30)
The service worker serves cached navigation responses before network requests. Any app-shell HTML change therefore requires a service-worker script change and cache namespace bump; v4 ensures clients can receive the revised HTML instead of continuing to use the v3 cached shell.


## Offline diagnostics v5 — 2026-12-30
The offline lifecycle monitor now loads as a separate `offline.js` resource rather than an inline script. This separates the app-data/application script from Service Worker diagnostics. It reports browser support and secure-context checks, registration progress and failure details, worker lifecycle states, page-level runtime errors, and a timeout when the page receives no status message from the worker. The cache namespace is `ahkam-atabat-images-v5-20261230` to force a fresh shell cache. This is a test-branch-only change; real-device online/offline image verification remains outstanding.
