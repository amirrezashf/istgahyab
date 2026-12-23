# آزمون و رفع مشکل

پس از npm ci از ریشه مخزن اجرا کنید.

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:offline
npm run test:e2e
```

lint و typecheck بررسی نحوی هستند. آزمون‌های مرورگر از پورت 4195 استفاده می‌کنند. برای بررسی دیداری و Lighthouse دستورهای test:visual و test:lighthouse موجودند.

در صورت شکست، نام تست و خطا، نسخه Node، وضعیت پورت و داده ورودی را بررسی کنید. برای خطای آفلاین وضعیت Service Worker و کش را در ابزار توسعه مرورگر ببینید. پاک کردن داده مرورگر ممکن است تاریخچه و علاقه‌مندی‌ها را حذف کند.

[انتشار](DEPLOYMENT.md)
