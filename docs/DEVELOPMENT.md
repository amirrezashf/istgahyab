# توسعه و معماری

اسکریپت‌های سراسری در index.html به ترتیب بارگذاری می‌شوند. app.js چرخه رابط را هماهنگ می‌کند.

| فایل | مسئولیت |
| --- | --- |
| app-runtime.js و app-state.js | تنظیمات و وضعیت |
| app-storage.js | ذخیره محلی |
| app-data.js و app-search.js | داده و جست‌وجو |
| app-routing.js و route-timing.js | گراف مسیر و زمان‌بندی |
| app-navigation.js و app-seo.js | نشانی و فراداده |
| app-*-renderer.js و app-ui-controller.js | نمایش و کنترل رابط |
| i18n.js | ترجمه و قالب‌بندی |

پس از تغییر ورودی داده یا مولد، `npm run build` را اجرا کنید. صفحات stations و routes را دستی ویرایش نکنید. خروجی و manifest و sitemap را در git diff بررسی کنید.

برای تغییر رابط، ترتیب CSS، چهار زبان، فوکوس، موبایل و دسکتاپ و پوسته روشن و تیره را بررسی کنید. داده شخصی در مرورگر ذخیره می‌شود و با پاک کردن داده مرورگر ممکن است حذف شود.

[آزمون](TESTING.md) · [داده](DATA.md) · [انتشار](DEPLOYMENT.md)
