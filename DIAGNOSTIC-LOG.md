# دفتر ثبت عیب‌یابی – سامانه جامع احکام عتبات
آخرین به‌روزرسانی: 2026-12-30

## معماری مبنا
- یک فایل HTML خودبسنده به‌عنوان برنامه و بانک داده.
- محتوای مرجع: 324 رکورد حکم و 66 تصویر جاسازی‌شده.
- افزودنی‌های PWA فقط manifest، آیکون‌ها و Service Worker هستند.
- فایل مرجع و محتوای احکام/تصاویر نباید در عیب‌یابی تغییر کنند.
- همهٔ آزمایش‌ها فقط روی شاخهٔ آزمایشی `pwa-singlefile-20261228` و سرویس Render آزمایشی انجام می‌شوند؛ شاخهٔ main و سایت اصلی خارج از دامنهٔ تغییرند.

## سوابق و نتایج

| شناسه | لایه | آزمایش | نتیجه | وضعیت |
|---|---|---|---|---|
| D-01 | یکپارچگی فایل | تطبیق فایل HTML در GitHub با blob مرجع | SHA فایل: `4962ceb9490af8f235dd1e0eec0f835dcef4acab`؛ 4,863,175 نویسه؛ app-data موجود؛ محتوای قبلاً تطبیق‌داده‌شده: 324 حکم و 66 تصویر | تأیید در سطح فایل مخزن |
| D-02 | اجرای صفحه | آزمایش iframe و فراخوانی دستی راه‌اندازی | صفحه در 15 ثانیه بارگذاری نشد؛ این نتیجه علت را مشخص نمی‌کند | غیرقطعی؛ تکرار نشود |
| D-03 | انتقال/داده | دریافت مستقیم صفحهٔ اصلی با Fetch و مهلت 30 ثانیه | بدون Service Worker و بدون Cache؛ fetch خاتمه نیافت؛ AbortError پس از 30,040ms؛ پاسخ، طول HTML و app-data دریافت نشد | دریافت کامل در مرورگر تأیید نشد |
| D-04 | مشاهدهٔ سرور | بررسی Render metrics و request logs در بازهٔ آزمایش D-03 | دادهٔ قابل استفاده برنگشت | نامشخص؛ عدم وجود لاگ به معنی عدم رسیدن درخواست نیست |
| D-05 | تفکیک انتقال | بررسی GET منابع کوچک، HEAD صفحهٔ اصلی و GET محدود Range از ابتدای صفحه | صفحهٔ تشخیصی مستقل ساخته شده؛ نتیجه هنوز دریافت نشده | در انتظار آزمایش مرورگر |


| D-06 | تحلیل ساختار و اجرای برنامه | استخراج اندازهٔ اجزای HTML و اجرای واقعی کد اصلی در موتور JavaScript با DOM آزمایشی | کد اصلی از نظر نحوی سالم؛ JSON بدون خطا؛ 324 حکم، 66 تصویر؛ راه‌اندازی در آزمون کنترل‌شده موفق و گزینه‌ها 4/6/116 پر شدند؛ جست‌وجوی نمونه با فیلتر مرجع/بخش/موضوع یک نتیجه داد | منطق پایهٔ راه‌اندازی و جست‌وجو در آزمون کنترل‌شده تأیید شد؛ اجرای مرورگر واقعی هنوز جداگانه نیازمند تأیید است |
| D-07 | تحلیل حجم و ترتیب بارگذاری | تفکیک حجم دادهٔ جاسازی‌شده | کل HTML: 4,863,175 نویسه؛ داده: 4,834,984؛ تصاویر Base64: 4,403,102 نویسه (91.1٪ داده)؛ متن 324 رکورد: 431,165 نویسه | علت ساختاریِ تأخیر محتمل: 66 تصویر داخل سند اصلی‌اند و راه‌اندازی فقط در DOMContentLoaded انجام می‌شود؛ تا پایان دریافت/parse کل سند، گزینه‌ها پر نمی‌شوند |
| D-08 | مستندات میزبانی و مرورگر | بررسی مستندات رسمی Render و MDN | Render اعلام می‌کند Static Sites را با Brotli فشرده می‌کند؛ MDN تأیید می‌کند DOMContentLoaded پس از parse کامل سند اجرا می‌شود | فشرده‌سازی متن احتمالاً کمک می‌کند، اما تصاویر JPEG از قبل فشرده‌اند و 91٪ داده را تشکیل می‌دهند؛ پس فشرده‌سازی به‌تنهایی راه‌حل تضمینی نیست |

## تحلیل فنی فعلی
- شواهد کد نشان می‌دهد عناصر فرم و handlerهای راهنما/پاک‌کردن پیش از بلوک بزرگ داده ساخته می‌شوند؛ اما پر شدن فهرست‌های مراجع/بخش/موضوع و فعال شدن جست‌وجو به اجرای initializeAppData وابسته است.
- initializeAppData در DOMContentLoaded اجرا می‌شود؛ این رویداد پس از parse کامل HTML است.
- چون بلوک دادهٔ 4.83MB بعد از اسکریپت اصلی و پیش از پایان body قرار دارد، دریافت کند یا ناتمام آن می‌تواند دقیقاً ظاهر نیمه‌فعال گزارش‌شده را ایجاد کند.
- در موتور JavaScript با DOM آزمایشی، همان کد و همان داده با موفقیت راه‌اندازی و جست‌وجوی نمونه را اجرا کردند؛ بنابراین در این آزمون، خطای نحوی یا اشکال ذاتی در منطق پایهٔ initializeAppData مشاهده نشد.
- محدودیت مهم: محیط اجرای ما DNS/دسترسی مستقیم به میزبان Render را ندارد و Render نیز برای بازهٔ آزمایش، metrics و request logs قابل استفاده برنگرداند. بنابراین پاسخ HTTP و سرعت واقعی انتقال را خودمان از این محیط تأیید نکرده‌ایم.
- تصمیم معماری در دست بررسی: جدا کردن تصاویر از سند اصلی (و نگهداری تصاویر به‌صورت فایل‌های JPG مستقل با بارگذاری تنبل و ذخیره‌سازی آفلاین کنترل‌شده) می‌تواند سند اولیه را از حدود 4.86MB به حدود 0.45MB برساند، بدون تغییر متن احکام. پیش از اعمال، باید سازگاری با نیاز آفلاین و حفظ دقیق hash/محتوای 66 تصویر کنترل شود.

## قواعد ادامه
1. هر آزمایش باید یک فرضیهٔ مشخص را از فرضیهٔ دیگر جدا کند.
2. نتیجهٔ غیرقطعی تکرار نمی‌شود؛ آزمایش بعدی باید اطلاعات متمایز تولید کند.
3. تا قبل از تأیید انتقال و اجرای برنامه، کد جست‌وجو/فیلتر یا داده‌ها تغییر نمی‌کنند.
4. هیچ تغییر روی main یا سرویس اصلی انجام نمی‌شود.
5. پس از هر نتیجه، همین دفتر با یافته و تصمیم بعدی به‌روزرسانی می‌شود.

| D-09 | طراحی و پیاده‌سازی معماری جایگزین | جداسازی 66 تصویر JPEG از HTML و نگهداری بانک احکام در همان سند | HTML از 4,863,175 به 460,442 نویسه کاهش یافت (90.6٪)؛ records دقیقاً برابر منبع؛ همهٔ صفحات تصویری ارجاع‌شده موجودند؛ JavaScript جدید از نظر نحوی سالم است | نامزد نسخهٔ تکمیلی؛ آزمون مرورگر و آفلاین در انتظار |

| D-10 | آزمون یکپارچگی و رفتار نسخهٔ تفکیک‌شده | مقایسهٔ بانک احکام، بایت تصاویر، اجرای رابط و شبیه‌سازی نصب/آفلاین Service Worker | آرایهٔ 324 حکم دقیقاً برابر منبع؛ 66 فایل JPEG با مجموع 3,301,113 بایت و بایت‌های نمونه دقیقاً برابر Base64 اصلی؛ گزینه‌ها 4/6/116؛ جست‌وجوی نمونه یک نتیجه؛ Service Worker در شبیه‌سازی 70 منبع را cache کرد و صفحه و تصویر را در حالت offline از cache پاسخ داد | آزمون‌های کنترل‌شده موفق؛ مرورگر واقعی Android و انتقال واقعی Render هنوز نیازمند تأیید |
| D-11 | انتشار نسخهٔ نامزد روی سرویس آزمایشی مستقل | سرویس `ahkam-atabat-images-split-test` روی شاخهٔ `pwa-images-split-20261230` | نسخهٔ اولیه deploy موفق شد؛ پس از افزودن نشانگر وضعیت آفلاین، انتشار خودکار commit جدید آغاز شد | در انتظار تأیید live بودن آخرین deploy |

## نتیجهٔ فنی نسخهٔ نامزد
- سند اصلی اکنون حدود 460 KB است؛ کاهش حدود 90.5٪ نسبت به فایل تک‌سندی قبلی.
- بانک احکام همچنان داخل همان HTML است؛ بنابراین برای جست‌وجوی متنی به fetch یک JSON جداگانه وابسته نیست.
- تصاویر مستقل‌اند و فقط هنگام نمایش پاسخ درخواست می‌شوند؛ Service Worker همهٔ آن‌ها را برای استفادهٔ آفلاین پیش‌ذخیره می‌کند.
- نشانگر پایین صفحه پس از کنترل‌شدن صفحه توسط Service Worker عبارت «نسخهٔ آفلاین آماده است» را نشان می‌دهد؛ در صورت شکست ثبت یا نصب نیز پیام خطا نمایش داده می‌شود.
- هیچ تغییر در متن احکام، ترتیب رکوردها، تصاویر اصلی، شاخهٔ main یا سایت اصلی اعمال نشده است.


## D-12 | آزمون واقعی نسخهٔ نامزد در Android – 2026-12-30
- کاربر همهٔ کلیدها، جست‌وجو و فیلترها را آزمایش کرد؛ عملکرد پایه درست بود.
- در جست‌وجوی «سفر مقدار مسافت»، کادر/تصویر منبع ناقص یا خالی مشاهده شد و حالت آفلاین آماده نشد.
- PDF مرجع صفحات ۲۱ و ۲۲ مستقیماً رندر و بازبینی شد. حکم خامنه‌ای در صفحهٔ ۲۱ است؛ حکم سیستانی از صفحهٔ ۲۱ به ۲۲ امتداد دارد. مختصات موجود با محدودهٔ واقعی متن سازگارند؛ کادر انتهایی صفحهٔ ۲۲ فقط دو خط پایان و انتساب را می‌پوشاند.
- علت قطعی شکست آفلاین در مرورگر کاربر هنوز اثبات نشده است. معماری قبلی نصب را به موفقیت cache تمام ۶۶ تصویر در رویداد install وابسته می‌کرد؛ شکست هر تصویر می‌توانست نصب کامل SW را متوقف کند. این یک نقطهٔ شکست طراحیِ تأییدشده در کد است، نه اثبات اینکه دقیقاً همان درخواست در گوشی شکست خورده است.

## D-13 | اصلاح نسخهٔ v2 – پوستهٔ مستقل و تصاویر پس‌زمینه
- Service Worker ابتدا پوستهٔ اصلی، manifest و آیکون‌ها را cache می‌کند و فعال می‌شود؛ cache تصاویر پس از فعال‌شدن با پیام جداگانه شروع می‌شود.
- تصاویر در دسته‌های ۶تایی با سه تلاش دریافت می‌شوند؛ خطای یک تصویر مانع نصب پوسته و دریافت بقیه نمی‌شود.
- وضعیت واقعی تصاویر (در حال دریافت/کامل/ناقص و تعداد موفق/ناموفق) در Cache API ثبت و به صفحه گزارش می‌شود؛ در حالت ناقص امکان تلاش دوباره فراهم است.
- تصاویر پاسخ از lazy به eager تغییر کردند و قاب شکست تصویر پیام قابل‌فهم نشان می‌دهد.
- هیچ تغییر محتوایی در بانک احکام یا بایت تصاویر منبع انجام نشده است.
- آزمون واقعی گوشی برای این نسخه هنوز انجام نشده؛ ادعای رفع قطعی آفلاین تا آن آزمون مجاز نیست.


## D-14 | تشخیص شکست ذخیره‌سازی تصاویر در آزمایش واقعی – 2026-12-30
- گزارش کاربر: نسخهٔ وب در حالت آنلاین پاسخ‌ها و تصاویر را درست نمایش داد؛ در حالت آفلاین جست‌وجو و متن احکام کار کرد، اما همهٔ تصاویر خطای بارگذاری نشان دادند. پیام شمارش ۶۶ تصویر نیز مشاهده نشد.
- استنباط قطعی: پوسته و بانک احکام در دسترس آفلاین بوده‌اند؛ تصاویر از Cache API قابل بازیابی نبوده‌اند. علت اولیه هنوز مشخص نیست.
- بررسی کد: نسخهٔ v2 برای پاسخ تصویری خطای 503 کنترل‌شده می‌دهد، اما دلیل دریافت ناموفق تصویر را در وضعیت قابل مشاهدهٔ کاربر ثبت نمی‌کند. همچنین بررسی پاسخ HTTP به‌تنهایی کافی نبود و پاسخ HTML/غیر JPEG با وضعیت 200 می‌توانست به‌اشتباه ذخیره شود.
- اصلاح v3: نام cache تغییر کرد تا دادهٔ آزمایش قبلی با نسخهٔ جدید مخلوط نشود؛ پاسخ هر تصویر از نظر HTTP، content-type، امضای ابتدا/انتهای JPEG و موفقیت واقعی cache.put بررسی می‌شود؛ دریافت در دسته‌های چهارتایی انجام می‌شود؛ خطای هر تصویر با نشانی و علت ثبت می‌شود؛ تعداد cache‌شده در هر مرحله گزارش می‌شود؛ پیام به worker فعال ثبت‌شده اولویت می‌دهد و از ServiceWorkerRegistration.ready استفاده می‌کند.
- داده‌های ۳۲۴ حکم و بایت‌های ۶۶ تصویر تغییر نکرده‌اند. این تغییر فقط روی شاخهٔ آزمایشی است. آزمون واقعی مرورگر پس از انتشار لازم است.


## D-15 | رفع گیرکردن وضعیت اولیهٔ پوسته – 2026-12-30
- گزارش کاربر در v3: پس از بازکردن، refresh و ورود مجدد، متن پایین صفحه همچنان «در حال آماده‌سازی پوستهٔ آفلاین...» باقی مانده و هیچ وضعیت یا شمارنده‌ای دریافت نشده است.
- علت قطعی در کد رابط پیدا شد: پس از register، کد بدون timeout منتظر navigator.serviceWorker.ready می‌ماند و فقط پس از resolve شدن آن، listener رویداد updatefound و گزارش state نصب را اضافه می‌کند. اگر worker در مرحلهٔ install شکست بخورد/فعال نشود، ready می‌تواند معلق بماند؛ بنابراین متن اولیه هرگز تغییر نمی‌کند و خطای واقعی پنهان می‌ماند.
- اصلاح: حذف انتظار نامحدود برای serviceWorker.ready؛ ثبت listener مربوط به updatefound بلافاصله پس از register؛ مشاهدهٔ stateهای installing/installed/activating/activated/redundant؛ نمایش وضعیت‌های مرحله‌ای؛ نمایش خطای register؛ و بررسی تشخیصی محدود پس از ۱۲ ثانیه برای جلوگیری از گیرکردن بی‌پایان روی متن اولیه.
- فایل SW و بانک/تصاویر تغییر محتوایی ندارند. این اصلاح رابط تشخیصی است و فقط در شاخهٔ آزمایشی اعمال شد.


### 2026-12-30 — v3.2: remove dependency on window load for service-worker registration
- Android test after v3.1 returned to the untouched initial footer text even after two minutes. The lifecycle diagnostic handler was attached only to `window.load`; if the document load event is delayed by any resource, registration and all status updates never begin.
- Changed the registration flow to start immediately when the final inline script executes (the DOM elements already exist at the end of the document), instead of waiting for `window.load`.
- The change is limited to the experimental `pwa-images-split-20261230` branch. No changes to `main`, production site, or installed app.
- Static JavaScript syntax check passed. Real Android lifecycle and offline-image caching remain unverified pending user retest.


### 2026-12-30 — v4 cache namespace bump
- The app shell is served cache-first by the active worker. Updating `index.html` alone would leave already-controlled clients on the old cached HTML because the worker script itself had not changed.
- Bumped the service-worker cache namespace from v3 to v4 so the browser detects a worker update, installs a fresh shell containing the immediate-registration fix, and removes the obsolete app cache during activation.
- This is still the isolated experimental branch; no production or `main` changes. Real device verification is pending.


## 2026-12-30 — Isolated offline diagnostics (v5)
- The offline lifecycle code was moved from the final inline script in `index.html` into a dedicated `offline.js` file. This isolates parsing/loading failures from the main application script and makes script-load failures distinguishable from Service Worker registration failures.
- The page now reports explicit stages: diagnostic script execution, HTTPS/support checks, registration pending, registration success, worker installing/installed/activating/activated/redundant, worker message timeout, image progress, and registration errors.
- Added page-level error and unhandled-rejection reporting to the offline status line.
- The Service Worker cache namespace was bumped to `ahkam-atabat-images-v5-20261230` so the updated shell and diagnostic script are fetched as a new version. This change is confined to branch `pwa-images-split-20261230`; production and `main` remain unchanged.
- Verification still required on a real Android browser: confirm the status advances beyond the initial text, then verify image cache count and actual offline image rendering. No offline-image success is claimed yet.
