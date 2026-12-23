# انتشار

به Node.js 22.19 یا بالاتر و zip و unzip نیاز دارید.

```bash
npm ci
npm test
npm run package:release
```

بسته در other/releases با نسخه package.json ساخته می‌شود. از میزبان فعال نسخه پشتیبان بگیرید و محتویات ZIP را در ریشه سایت استاتیک قرار دهید. تنظیمات .htaccess به Apache و mod_rewrite و mod_headers وابسته است. میزبان‌های دیگر به تنظیمات معادل نیاز دارند.

پس از انتشار HTTPS، ریدایرکت دامنه، پاسخ 404، صفحات ایستگاه و مسیر، sitemap و نصب و آفلاین PWA را بررسی کنید. در صورت خطا نسخه پشتیبان را بازگردانید و پاسخ‌ها را دوباره بررسی کنید.

```bash
curl -I https://istgahyab.ir/
curl -I https://istgahyab.ir/sw.js
npm run audit:seo:live -- https://istgahyab.ir
```
