(function registerIstgahyabI18n(global) {
  "use strict";

  const LOCALE_STORAGE_KEY = "istgahyab-locale-v1";
  const FALLBACK_LOCALE = "fa";
  const SUPPORTED_LOCALES = {
    fa: { nativeName: "فارسی", dir: "rtl", tag: "fa-IR", ogLocale: "fa_IR" },
    ar: { nativeName: "العربية", dir: "rtl", tag: "ar", ogLocale: "ar_AR" },
    en: { nativeName: "English", dir: "ltr", tag: "en", ogLocale: "en_US" },
    tr: { nativeName: "Türkçe", dir: "ltr", tag: "tr-TR", ogLocale: "tr_TR" },
  };

  const messages = {
    fa: {
      "app.name": "ایستگاه یاب", "nav.route": "مسیریابی", "nav.smart": "هوشمند", "nav.stations": "ایستگاه‌ها", "nav.lines": "خطوط مترو", "nav.busStops": "ایستگاه‌های اتوبوس", "nav.busLines": "خطوط اتوبوس", "nav.brtLines": "خطوط BRT", "nav.map": "نقشه", "nav.more": "بیشتر",
      "common.close": "بستن", "common.open": "باز کردن", "common.select": "انتخاب", "common.change": "تغییر", "common.enabled": "فعال", "common.disabled": "غیرفعال", "common.loading": "در حال بارگذاری...", "common.offline": "حالت آفلاین فعال است", "common.all": "همه", "common.station": "ایستگاه", "common.line": "خط", "common.metro": "مترو", "common.origin": "مبدا", "common.destination": "مقصد", "common.route": "مسیر", "common.settings": "تنظیمات", "common.search": "جستجو", "common.unknown": "نامشخص", "error.recoverable": "مشکلی پیش آمد؛ اطلاعات فعلی شما حفظ شده است. دوباره تلاش کنید.",
      "footer.rights": "تمامی حقوق مادی و معنوی برای سایت ایستگاه یاب محفوظ میباشد.", "footer.developedBy": "طراحی و توسعه توسط", "footer.author": "امیررضا شایسته فر", "footer.version": "نسخه ۲.۶.۱", "a11y.touch": "اندازه و لمس", "a11y.contrast": "کنتراست", "a11y.colorVision": "رنگ‌های قابل تشخیص", "a11y.skipToContent": "پرش به محتوای اصلی", "a11y.searchResults": "{{count}} نتیجه پیدا شد.", "a11y.searchNoResults": "نتیجه‌ای پیدا نشد.", "a11y.online": "اتصال اینترنت برقرار شد.", "a11y.offline": "اتصال اینترنت قطع شد؛ حالت آفلاین فعال است.", "install.updateOffline": "برای بررسی به‌روزرسانی، اتصال اینترنت را برقرار کنید.", "install.updateUnavailable": "بررسی به‌روزرسانی در این مرورگر در دسترس نیست.", "install.updateChecked": "به‌روزرسانی بررسی شد.", "install.updateReady": "نسخهٔ جدید آماده است؛ برای اعمال آن برنامه را یک‌بار کامل ببندید و دوباره باز کنید.",
      "onboarding.languageTitle": "زبان موردنظر خود را انتخاب کنید", "onboarding.languageText": "زبان رابط کاربری را انتخاب کنید. سپس شهر موردنظر خود را تعیین می‌کنید.", "onboarding.cityTitle": "کدام شهر را انتخاب می‌کنید؟", "onboarding.cityText": "شهر خود را انتخاب کنید؛ انتخاب شما روی همین دستگاه ذخیره می‌شود و بعداً از بخش «بیشتر» قابل تغییر است.", "onboarding.cityLoadError": "دادهٔ این شهر بارگذاری نشد. اتصال را بررسی کنید و دوباره روی شهر بزنید.", "sheet.showingFirstResults": "{{shown}} مورد از {{count}} نتیجه نمایش داده می‌شود؛ برای یافتن ایستگاه، نام یا کد آن را جستجو کنید.", "lines.search": "جستجوی خط", "lines.searchHint": "شمارهٔ خط یا نام پایانه را جستجو کنید", "header.tehran": "تهران",
      "settings.language": "زبان برنامه", "settings.languageHelp": "فارسی، عربی، انگلیسی یا ترکی", "settings.haptics": "بازخورد لرزشی", "settings.hapticsHelp": "لرزش کوتاه برای هشدارهای مسیر", "settings.offlineStorage": "حافظه آفلاین", "settings.clear": "پاکسازی", "settings.routePreference": "اولویت مسیر", "settings.routePreferenceHelp": "پیشنهاد پیش‌فرض برای مسیرهای طولانیِ دارای تعویض خط",
      "route.boarded": "سوار اولین ایستگاه شدم", "route.alertActive": "هشدار مسیر فعال است", "route.alertStarted": "هشدار مسیر فعال شد؛ ایستگاه بعدی با زمان تقریبی مسیر اعلام می‌شود.", "route.alertInvalid": "برای فعال‌سازی هشدار، ابتدا یک مسیر معتبر انتخاب کنید.", "route.arrived": "به مقصد «{{destination}}» رسیده‌اید.", "route.nextDestination": "ایستگاه بعدی، مقصد شما «{{destination}}» است.", "route.twoRemaining": "دو ایستگاه تا مقصد «{{destination}}» باقی مانده است.", "route.threeRemaining": "سه ایستگاه تا مقصد «{{destination}}» باقی مانده است.", "route.remaining": "به ایستگاه «{{station}}» نزدیک می‌شوید؛ {{count}} ایستگاه تا مقصد باقی مانده است.", "route.lastTrain": "آخرین حرکت شب در مبدا: {{time}}", "route.accuracyPrompt": "زمان این مسیر چقدر دقیق بود؟", "route.accuracyUp": "زمان مسیر دقیق بود", "route.accuracyDown": "زمان مسیر دقیق نبود", "route.accuracySaved": "بازخورد شما ثبت شد.",
      "search.stationPlaceholder": "نام ایستگاه را جستجو کنید", "search.station": "جستجوی ایستگاه", "search.noStation": "ایستگاهی با این نام پیدا نشد.", "search.noArea": "محدوده‌ای با این نام پیدا نشد.", "station.directoryTitle": "فهرست ایستگاه‌های {{transport}}",
      "meta.title": "ایستگاه یاب | مسیریاب آفلاین مترو و BRT ایران", "meta.description": "ایستگاه یاب؛ مسیریاب آفلاین مترو و BRT ایران برای پیدا کردن مسیر و جستجوی ایستگاه‌ها.",
      "plural.station.one": "{{count}} ایستگاه", "plural.station.other": "{{count}} ایستگاه",
    },
    ar: {
      "app.name": "دليل المحطة", "nav.route": "المسار", "nav.smart": "ذكي", "nav.stations": "المحطات", "nav.lines": "خطوط المترو", "nav.busStops": "مواقف الحافلات", "nav.busLines": "خطوط الحافلات", "nav.brtLines": "خطوط BRT", "nav.map": "الخريطة", "nav.more": "المزيد",
      "common.close": "إغلاق", "common.open": "فتح", "common.select": "اختيار", "common.change": "تغيير", "common.enabled": "مفعّل", "common.disabled": "غير مفعّل", "common.loading": "جارٍ التحميل...", "common.offline": "وضع عدم الاتصال نشط", "common.all": "الكل", "common.station": "محطة", "common.line": "خط", "common.metro": "المترو", "common.origin": "نقطة الانطلاق", "common.destination": "الوجهة", "common.route": "المسار", "common.settings": "الإعدادات", "common.search": "بحث", "common.unknown": "غير معروف", "error.recoverable": "حدثت مشكلة، لكن تم الاحتفاظ ببياناتك الحالية. حاول مرة أخرى.",
      "footer.rights": "All material and intellectual rights for Istgahyab are reserved.", "footer.developedBy": "Designed and developed by", "footer.author": "Amirreza Shayesteh Far", "footer.version": "Version 3.1.0", "a11y.touch": "الحجم واللمس", "a11y.contrast": "التباين", "a11y.colorVision": "ألوان أوضح", "a11y.skipToContent": "انتقل إلى المحتوى الرئيسي", "a11y.searchResults": "تم العثور على {{count}} نتيجة.", "a11y.searchNoResults": "لم يتم العثور على نتائج.", "a11y.online": "تم الاتصال بالإنترنت.", "a11y.offline": "انقطع الاتصال بالإنترنت؛ وضع عدم الاتصال نشط.", "install.updateOffline": "أعد الاتصال بالإنترنت للتحقق من التحديثات.", "install.updateUnavailable": "التحقق من التحديثات غير متاح في هذا المتصفح.", "install.updateChecked": "تم التحقق من التحديثات.", "install.updateReady": "الإصدار الجديد جاهز؛ أغلق التطبيق بالكامل وافتحه مرة أخرى لتطبيقه.",
      "onboarding.languageTitle": "اختر لغة التطبيق", "onboarding.languageText": "اختر لغة الواجهة أولاً، ثم اختر المدينة التي تريد استخدامها.", "onboarding.cityTitle": "أي مدينة تختار؟", "onboarding.cityText": "اختر مدينتك. يُحفظ اختيارك على هذا الجهاز ويمكن تغييره لاحقاً من قسم «المزيد».", "onboarding.cityLoadError": "تعذر تحميل بيانات هذه المدينة. تحقق من الاتصال واضغط على المدينة مرة أخرى.", "sheet.showingFirstResults": "تظهر {{shown}} من {{count}} نتيجة؛ ابحث باسم المحطة أو رمزها للعثور عليها.", "lines.search": "البحث عن خط", "lines.searchHint": "ابحث برقم الخط أو اسم المحطة النهائية", "header.tehran": "طهران",
      "settings.language": "لغة التطبيق", "settings.languageHelp": "الفارسية أو العربية أو الإنجليزية أو التركية", "settings.haptics": "الاستجابة الاهتزازية", "settings.hapticsHelp": "اهتزاز قصير لتنبيهات المسار", "settings.offlineStorage": "التخزين دون اتصال", "settings.clear": "مسح", "settings.routePreference": "أولوية المسار", "settings.routePreferenceHelp": "الخيار الافتراضي للرحلات الطويلة التي تتضمن تبديل الخطوط",
      "route.boarded": "ركبت من المحطة الأولى", "route.alertActive": "تنبيه المسار مفعّل", "route.alertStarted": "تم تفعيل تنبيه المسار؛ ستظهر المحطة التالية حسب الوقت التقديري.", "route.alertInvalid": "اختر مساراً صالحاً أولاً لتفعيل التنبيه.", "route.arrived": "لقد وصلت إلى «{{destination}}».", "route.nextDestination": "المحطة التالية هي وجهتك «{{destination}}».", "route.twoRemaining": "تبقّت محطتان للوصول إلى «{{destination}}».", "route.threeRemaining": "تبقّت ثلاث محطات للوصول إلى «{{destination}}».", "route.remaining": "أنت تقترب من «{{station}}»؛ تبقّى {{count}} محطات حتى الوجهة.", "route.lastTrain": "آخر رحلة ليلية من محطة الانطلاق: {{time}}", "route.accuracyPrompt": "ما مدى دقة وقت هذا المسار؟", "route.accuracyUp": "كان وقت المسار دقيقاً", "route.accuracyDown": "لم يكن وقت المسار دقيقاً", "route.accuracySaved": "تم تسجيل ملاحظتك.",
      "search.stationPlaceholder": "ابحث عن اسم المحطة", "search.station": "البحث عن محطة", "search.noStation": "لم يتم العثور على محطة بهذا الاسم.", "search.noArea": "لم يتم العثور على منطقة بهذا الاسم.", "station.directoryTitle": "دليل محطات {{transport}}",
      "meta.title": "دليل المحطة | مخطّط المترو والحافلات دون اتصال", "meta.description": "دليل المحطة لتخطيط رحلات المترو والحافلات والبحث عن المحطات دون اتصال.",
      "plural.station.zero": "لا توجد محطات", "plural.station.one": "محطة واحدة", "plural.station.two": "محطتان", "plural.station.few": "{{count}} محطات", "plural.station.many": "{{count}} محطة", "plural.station.other": "{{count}} محطة",
    },
    en: {
      "app.name": "Istgahyab", "nav.route": "Route", "nav.smart": "Smart", "nav.stations": "Stations", "nav.lines": "Metro lines", "nav.busStops": "Bus stops", "nav.busLines": "Bus lines", "nav.brtLines": "BRT lines", "nav.map": "Map", "nav.more": "More",
      "common.close": "Close", "common.open": "Open", "common.select": "Select", "common.change": "Change", "common.enabled": "On", "common.disabled": "Off", "common.loading": "Loading...", "common.offline": "Offline mode is active", "common.all": "All", "common.station": "Station", "common.line": "Line", "common.metro": "Metro", "common.origin": "Origin", "common.destination": "Destination", "common.route": "Route", "common.settings": "Settings", "common.search": "Search", "common.unknown": "Unknown", "error.recoverable": "Something went wrong, but your current information was kept. Please try again.",
      "footer.rights": "All material and intellectual rights for Istgahyab are reserved.", "footer.developedBy": "Designed and developed by", "footer.author": "Amirreza Shayesteh Far", "footer.version": "Version 3.1.0", "a11y.touch": "Text and touch", "a11y.contrast": "Contrast", "a11y.colorVision": "Color vision", "a11y.skipToContent": "Skip to main content", "a11y.searchResults": "{{count}} results found.", "a11y.searchNoResults": "No results found.", "a11y.online": "Internet connection restored.", "a11y.offline": "Internet connection lost; offline mode is active.", "install.updateOffline": "Connect to the internet to check for updates.", "install.updateUnavailable": "Update checks are unavailable in this browser.", "install.updateChecked": "Updates were checked.", "install.updateReady": "A new version is ready. Fully close and reopen the app to apply it.",
      "onboarding.languageTitle": "Choose your language", "onboarding.languageText": "Choose the interface language first, then select the city you want to use.", "onboarding.cityTitle": "Choose a city", "onboarding.cityText": "Choose your city. It is saved on this device and can be changed later in More.", "onboarding.cityLoadError": "City data could not be loaded. Check your connection and select the city again.", "sheet.showingFirstResults": "Showing {{shown}} of {{count}} results. Search by stop name or code to find a specific stop.", "lines.search": "Search lines", "lines.searchHint": "Search by line number or terminus", "header.tehran": "Tehran",
      "settings.language": "App language", "settings.languageHelp": "Persian, Arabic, English, or Turkish", "settings.haptics": "Haptic feedback", "settings.hapticsHelp": "A short vibration for route alerts", "settings.offlineStorage": "Offline storage", "settings.clear": "Clear", "settings.routePreference": "Route preference", "settings.routePreferenceHelp": "Default recommendation for long journeys with transfers",
      "route.boarded": "I boarded at the first station", "route.alertActive": "Route alert is active", "route.alertStarted": "Route alert is active. The next station will be announced using the estimated travel time.", "route.alertInvalid": "Choose a valid route before enabling an alert.", "route.arrived": "You have arrived at “{{destination}}”.", "route.nextDestination": "Your destination, “{{destination}}”, is the next station.", "route.twoRemaining": "Two stops remain before “{{destination}}”.", "route.threeRemaining": "Three stops remain before “{{destination}}”.", "route.remaining": "You are approaching “{{station}}”; {{count}} stops remain.", "route.lastTrain": "Last night train from the origin: {{time}}", "route.accuracyPrompt": "How accurate was this route time?", "route.accuracyUp": "The route time was accurate", "route.accuracyDown": "The route time was not accurate", "route.accuracySaved": "Your feedback was saved.",
      "search.stationPlaceholder": "Search for a station", "search.station": "Search stations", "search.noStation": "No station matches this search.", "search.noArea": "No area matches this search.", "station.directoryTitle": "{{transport}} station directory",
      "meta.title": "Istgahyab | Offline Metro and BRT route planner", "meta.description": "Istgahyab is an offline metro and BRT route planner with station search.",
      "plural.station.one": "{{count}} station", "plural.station.other": "{{count}} stations",
    },
    tr: {
      "app.name": "İstasyon Bul", "nav.route": "Rota", "nav.smart": "Akıllı", "nav.stations": "İstasyonlar", "nav.lines": "Metro hatları", "nav.busStops": "Otobüs durakları", "nav.busLines": "Otobüs hatları", "nav.brtLines": "BRT hatları", "nav.map": "Harita", "nav.more": "Diğer",
      "common.close": "Kapat", "common.open": "Aç", "common.select": "Seç", "common.change": "Değiştir", "common.enabled": "Açık", "common.disabled": "Kapalı", "common.loading": "Yükleniyor...", "common.offline": "Çevrim dışı mod etkin", "common.all": "Tümü", "common.station": "İstasyon", "common.line": "Hat", "common.metro": "Metro", "common.origin": "Başlangıç", "common.destination": "Varış", "common.route": "Rota", "common.settings": "Ayarlar", "common.search": "Ara", "common.unknown": "Bilinmiyor", "error.recoverable": "Bir sorun oluştu ancak mevcut bilgileriniz korundu. Lütfen yeniden deneyin.",
      "footer.rights": "All material and intellectual rights for Istgahyab are reserved.", "footer.developedBy": "Designed and developed by", "footer.author": "Amirreza Shayesteh Far", "footer.version": "Version 3.1.0", "a11y.touch": "Metin ve dokunma", "a11y.contrast": "Kontrast", "a11y.colorVision": "Renk görme", "a11y.skipToContent": "Ana içeriğe atla", "a11y.searchResults": "{{count}} sonuç bulundu.", "a11y.searchNoResults": "Sonuç bulunamadı.", "a11y.online": "İnternet bağlantısı yeniden kuruldu.", "a11y.offline": "İnternet bağlantısı kesildi; çevrim dışı mod etkin.", "install.updateOffline": "Güncellemeleri denetlemek için internete bağlanın.", "install.updateUnavailable": "Bu tarayıcıda güncelleme denetimi kullanılamıyor.", "install.updateChecked": "Güncellemeler denetlendi.", "install.updateReady": "Yeni sürüm hazır. Uygulamak için uygulamayı tamamen kapatıp yeniden açın.",
      "onboarding.languageTitle": "Dilini seç", "onboarding.languageText": "Önce arayüz dilini, ardından kullanmak istediğin şehri seç.", "onboarding.cityTitle": "Şehir seç", "onboarding.cityText": "Şehrini seç. Seçimin bu cihazda saklanır ve daha sonra Diğer bölümünden değiştirilebilir.", "onboarding.cityLoadError": "Şehir verileri yüklenemedi. Bağlantını kontrol edip şehri yeniden seç.", "sheet.showingFirstResults": "{{count}} sonuçtan {{shown}} tanesi gösteriliyor. Belirli bir durak için adını veya kodunu arayın.", "lines.search": "Hat ara", "lines.searchHint": "Hat numarası veya son durakla arayın", "header.tehran": "Tahran",
      "settings.language": "Uygulama dili", "settings.languageHelp": "Farsça, Arapça, İngilizce veya Türkçe", "settings.haptics": "Titreşim geri bildirimi", "settings.hapticsHelp": "Rota uyarıları için kısa titreşim", "settings.offlineStorage": "Çevrim dışı depolama", "settings.clear": "Temizle", "settings.routePreference": "Rota önceliği", "settings.routePreferenceHelp": "Aktarmalı uzun yolculuklar için varsayılan öneri",
      "route.boarded": "İlk istasyonda bindim", "route.alertActive": "Rota uyarısı açık", "route.alertStarted": "Rota uyarısı etkin. Sonraki istasyon tahmini süreye göre bildirilecek.", "route.alertInvalid": "Uyarıyı etkinleştirmek için geçerli bir rota seçin.", "route.arrived": "“{{destination}}” durağına ulaştınız.", "route.nextDestination": "Sonraki istasyon varış noktanız “{{destination}}”.", "route.twoRemaining": "“{{destination}}” için iki durak kaldı.", "route.threeRemaining": "“{{destination}}” için üç durak kaldı.", "route.remaining": "“{{station}}” istasyonuna yaklaşıyorsunuz; {{count}} durak kaldı.", "route.lastTrain": "Başlangıçtan son gece seferi: {{time}}", "route.accuracyPrompt": "Bu rota süresi ne kadar doğruydu?", "route.accuracyUp": "Rota süresi doğruydu", "route.accuracyDown": "Rota süresi doğru değildi", "route.accuracySaved": "Geri bildiriminiz kaydedildi.",
      "search.stationPlaceholder": "İstasyon ara", "search.station": "İstasyon ara", "search.noStation": "Bu aramayla eşleşen istasyon yok.", "search.noArea": "Bu aramayla eşleşen bölge yok.", "station.directoryTitle": "{{transport}} istasyonları listesi",
      "meta.title": "İstasyon Bul | Çevrim dışı metro ve BRT rota planlayıcı", "meta.description": "İstasyon Bul, istasyon araması içeren çevrim dışı metro ve BRT rota planlayıcısıdır.",
      "plural.station.one": "{{count}} istasyon", "plural.station.other": "{{count}} istasyon",
    },
  };

  const sourceKeys = {
    "مسیریابی": "nav.route", "هوشمند": "nav.smart", "ایستگاه‌ها": "nav.stations", "خطوط مترو": "nav.lines", "نقشه": "nav.map", "بیشتر": "nav.more", "بستن": "common.close", "باز کردن": "common.open", "انتخاب": "common.select", "تغییر": "common.change", "فعال": "common.enabled", "غیرفعال": "common.disabled", "همه": "common.all", "مبدا": "common.origin", "مقصد": "common.destination", "ایستگاه": "common.station", "خط": "common.line", "مترو": "common.metro", "تنظیمات": "common.settings", "جستجوی ایستگاه": "search.station", "نام ایستگاه را جستجو کنید": "search.stationPlaceholder", "ایستگاهی با این نام پیدا نشد.": "search.noStation", "محدوده‌ای با این نام پیدا نشد.": "search.noArea", "سوار اولین ایستگاه شدم": "route.boarded", "هشدار مسیر فعال است": "route.alertActive", "زبان برنامه": "settings.language", "حافظه آفلاین": "settings.offlineStorage", "پاکسازی": "settings.clear",
  };

  Object.assign(messages.fa, {
    "footer.version": "نسخه ۳.۱.۰",
    "footer.stationDirectory": "فهرست صفحات مستقل ایستگاه‌ها",
  });
  Object.assign(messages.ar, {
    "footer.version": "Version 3.1.0",
    "footer.stationDirectory": "دليل صفحات المحطات المستقلة",
  });
  Object.assign(messages.en, {
    "footer.version": "Version 3.1.0",
    "footer.stationDirectory": "Browse individual station pages",
  });
  Object.assign(messages.tr, {
    "footer.version": "Version 3.1.0",
    "footer.stationDirectory": "Ayrı istasyon sayfalarına göz atın",
  });

  const journeyPresentationMessages = {
    fa: { boardAt: "سوار شدن", transferAt: "تعویض خط", showIntermediate: "نمایش {{count}} ایستگاه میانی در {{line}}", hideIntermediate: "پنهان کردن {{count}} ایستگاه میانی در {{line}}", stationInfo: "اطلاعات {{station}}", journeyHelp: "مبدا، تعویض خط و مقصد نمایش داده شده‌اند. ایستگاه‌های میانی هر خط را می‌توانید باز کنید." },
    ar: { boardAt: "الصعود", transferAt: "تبديل الخط", showIntermediate: "عرض {{count}} محطات وسطية في {{line}}", hideIntermediate: "إخفاء {{count}} محطات وسطية في {{line}}", stationInfo: "معلومات محطة {{station}}", journeyHelp: "تظهر نقطة الانطلاق والتبديلات والوجهة. يمكنك عرض المحطات الوسطية لكل خط." },
    en: { boardAt: "Board here", transferAt: "Change lines", showIntermediate: "Show {{count}} intermediate stations on {{line}}", hideIntermediate: "Hide {{count}} intermediate stations on {{line}}", stationInfo: "Information about {{station}}", journeyHelp: "Origin, transfers and destination are shown. Expand each line to see intermediate stations." },
    tr: { boardAt: "Biniş", transferAt: "Hat değişimi", showIntermediate: "{{line}} üzerindeki {{count}} ara istasyonu göster", hideIntermediate: "{{line}} üzerindeki {{count}} ara istasyonu gizle", stationInfo: "{{station}} istasyonu bilgileri", journeyHelp: "Başlangıç, aktarmalar ve varış gösterilir. Ara istasyonları görmek için her hattı açın." },
  };
  Object.entries(journeyPresentationMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`route.${key}`] = value; });
  });

  const sheetMessages = {
    fa: { savedCustom: "ایستگاه‌های دلخواه", manageSaved: "تعیین و مدیریت", lineFilters: "فیلتر خطوط", areaSearch: "جستجوی محدوده", sameAsOrigin: "همان مبدا" },
    ar: { savedCustom: "محطات مخصصة", manageSaved: "تحديد وإدارة", lineFilters: "تصفية الخطوط", areaSearch: "البحث عن منطقة", sameAsOrigin: "نفس محطة الانطلاق" },
    en: { savedCustom: "Custom stations", manageSaved: "Set and manage", lineFilters: "Filter by line", areaSearch: "Search areas", sameAsOrigin: "Same as origin" },
    tr: { savedCustom: "Özel istasyonlar", manageSaved: "Belirle ve yönet", lineFilters: "Hatta göre filtrele", areaSearch: "Bölge ara", sameAsOrigin: "Başlangıçla aynı" },
  };
  Object.entries(sheetMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`sheet.${key}`] = value; });
  });

  const sourceTranslations = {
    ar: {
      "مسیریابی مترو": "مخطط مسار المترو", "کوتاه‌ترین مسیر بین دو ایستگاه": "أقصر مسار بين محطتين", "نمایش مسیر": "عرض المسار", "انتخاب ایستگاه مبدا": "اختر محطة الانطلاق", "انتخاب ایستگاه مقصد": "اختر محطة الوجهة", "جابجایی مبدا و مقصد": "تبديل نقطة الانطلاق والوجهة", "مسیر خود را بسازید": "أنشئ مسارك", "برای شروع، مبدا و مقصد را انتخاب کنید.": "اختر نقطة الانطلاق والوجهة للبدء.", "انتخاب‌ها کامل است": "اكتمل الاختيار", "اشتراک گذاری مسیر": "مشاركة المسار", "کپی مسیر": "نسخ المسار", "ایستگاه‌های ذخیره‌شده": "المحطات المحفوظة", "خانه": "المنزل", "محل کار": "العمل", "علاقه‌مندی": "المفضلة", "تعیین نشده": "غير محدد", "فهرست ایستگاه‌های مترو": "قائمة محطات المترو", "فیلتر امکانات ایستگاه": "تصفية مرافق المحطة", "آسانسور": "مصعد", "سرویس بهداشتی": "دورات المياه", "خودپرداز": "صراف آلي", "ایستگاهی پیدا نشد.": "لم يتم العثور على محطة.", "جستجو در": "ابحث في", "نقشه مترو": "خريطة المترو", "بزرگ‌نمایی": "تكبير", "کوچک‌نمایی": "تصغير", "اندازه اصلی": "الحجم الأصلي", "انتخاب ایستگاه": "اختيار محطة", "جزئیات ایستگاه": "تفاصيل المحطة", "امکانات ایستگاه": "مرافق المحطة", "مکان‌های نزدیک": "أماكن قريبة", "زمان‌بندی حرکت قطار": "مواعيد حركة القطار", "نمایش ایستگاه روی گوگل مپس": "عرض المحطة على خرائط Google", "نمایش ایستگاه روی Waze": "عرض المحطة على Waze", "نمایش ایستگاه روی بلد": "عرض المحطة على Balad", "نمایش ایستگاه روی نشان": "عرض المحطة على Neshan", "انتخاب به عنوان مبدا": "اختيار كنقطة انطلاق", "انتخاب به عنوان مقصد": "اختيار كوجهة", "افزودن به علاقه‌مندی‌ها": "إضافة إلى المفضلة", "ذخیره شده": "محفوظ", "شهر فعال": "المدينة النشطة", "تغییر شهر": "تغيير المدينة", "پوسته برنامه": "مظهر التطبيق", "حالت دسترس‌پذیری": "وضع إمكانية الوصول", "کنتراست بالا": "تباين عالٍ", "رنگ‌های قابل تشخیص": "ألوان أوضح", "نصب روی گوشی": "التثبيت على الهاتف", "نصب": "تثبيت", "درباره ما": "من نحن", "سوالات پرتکرار": "الأسئلة الشائعة", "حالت آفلاین فعال است": "وضع عدم الاتصال نشط", "در حال آماده سازی و بارگزاری...": "جارٍ الإعداد والتحميل...", "مسیریابی هوشمند": "التخطيط الذكي للمسار", "موقتاً غیرفعال": "غير متاح مؤقتاً",
    },
    en: {
      "مسیریابی مترو": "Metro route planner", "کوتاه‌ترین مسیر بین دو ایستگاه": "The shortest route between two stations", "نمایش مسیر": "Show route", "انتخاب ایستگاه مبدا": "Select origin station", "انتخاب ایستگاه مقصد": "Select destination station", "جابجایی مبدا و مقصد": "Swap origin and destination", "مسیر خود را بسازید": "Build your route", "برای شروع، مبدا و مقصد را انتخاب کنید.": "Select an origin and destination to begin.", "انتخاب‌ها کامل است": "Selections are complete", "اشتراک گذاری مسیر": "Share route", "کپی مسیر": "Copy route", "ایستگاه‌های ذخیره‌شده": "Saved stations", "خانه": "Home", "محل کار": "Work", "علاقه‌مندی": "Favorite", "تعیین نشده": "Not set", "فهرست ایستگاه‌های مترو": "Metro station directory", "فیلتر امکانات ایستگاه": "Station amenities", "آسانسور": "Elevator", "سرویس بهداشتی": "Restroom", "خودپرداز": "ATM", "ایستگاهی پیدا نشد.": "No stations found.", "جستجو در": "Search in", "نقشه مترو": "Metro map", "بزرگ‌نمایی": "Zoom in", "کوچک‌نمایی": "Zoom out", "اندازه اصلی": "Actual size", "انتخاب ایستگاه": "Select station", "جزئیات ایستگاه": "Station details", "امکانات ایستگاه": "Station amenities", "مکان‌های نزدیک": "Nearby places", "زمان‌بندی حرکت قطار": "Train schedule", "نمایش ایستگاه روی گوگل مپس": "Open in Google Maps", "نمایش ایستگاه روی Waze": "Open in Waze", "نمایش ایستگاه روی بلد": "Open in Balad", "نمایش ایستگاه روی نشان": "Open in Neshan", "انتخاب به عنوان مبدا": "Use as origin", "انتخاب به عنوان مقصد": "Use as destination", "افزودن به علاقه‌مندی‌ها": "Add to favorites", "ذخیره شده": "Saved", "شهر فعال": "Active city", "تغییر شهر": "Change city", "پوسته برنامه": "App theme", "حالت دسترس‌پذیری": "Accessibility mode", "کنتراست بالا": "High contrast", "رنگ‌های قابل تشخیص": "Color-vision palette", "نصب روی گوشی": "Install on phone", "نصب": "Install", "درباره ما": "About", "سوالات پرتکرار": "Frequently asked questions", "حالت آفلاین فعال است": "Offline mode is active", "در حال آماده سازی و بارگزاری...": "Preparing and loading...", "مسیریابی هوشمند": "Smart route planning", "موقتاً غیرفعال": "Temporarily unavailable",
    },
    tr: {
      "مسیریابی مترو": "Metro rota planlayıcı", "کوتاه‌ترین مسیر بین دو ایستگاه": "İki istasyon arasındaki en kısa rota", "نمایش مسیر": "Rotayı göster", "انتخاب ایستگاه مبدا": "Başlangıç istasyonunu seç", "انتخاب ایستگاه مقصد": "Varış istasyonunu seç", "جابجایی مبدا و مقصد": "Başlangıç ve varışı değiştir", "مسیر خود را بسازید": "Rotanı oluştur", "برای شروع، مبدا و مقصد را انتخاب کنید.": "Başlamak için başlangıç ve varış noktalarını seçin.", "انتخاب‌ها کامل است": "Seçimler tamam", "اشتراک گذاری مسیر": "Rotayı paylaş", "کپی مسیر": "Rotayı kopyala", "ایستگاه‌های ذخیره‌شده": "Kayıtlı istasyonlar", "خانه": "Ev", "محل کار": "İş", "علاقه‌مندی": "Favori", "تعیین نشده": "Belirlenmedi", "فهرست ایستگاه‌های مترو": "Metro istasyonları listesi", "فیلتر امکانات ایستگاه": "İstasyon olanakları", "آسانسور": "Asansör", "سرویس بهداشتی": "Tuvalet", "خودپرداز": "ATM", "ایستگاهی پیدا نشد.": "İstasyon bulunamadı.", "جستجو در": "Şurada ara", "نقشه مترو": "Metro haritası", "بزرگ‌نمایی": "Yakınlaştır", "کوچک‌نمایی": "Uzaklaştır", "اندازه اصلی": "Gerçek boyut", "انتخاب ایستگاه": "İstasyon seç", "جزئیات ایستگاه": "İstasyon ayrıntıları", "امکانات ایستگاه": "İstasyon olanakları", "مکان‌های نزدیک": "Yakındaki yerler", "زمان‌بندی حرکت قطار": "Tren saatleri", "نمایش ایستگاه روی گوگل مپس": "Google Maps'te aç", "نمایش ایستگاه روی Waze": "Waze'de aç", "نمایش ایستگاه روی بلد": "Balad'da aç", "نمایش ایستگاه روی نشان": "Neshan'da aç", "انتخاب به عنوان مبدا": "Başlangıç olarak kullan", "انتخاب به عنوان مقصد": "Varış olarak kullan", "افزودن به علاقه‌مندی‌ها": "Favorilere ekle", "ذخیره شده": "Kaydedildi", "شهر فعال": "Etkin şehir", "تغییر شهر": "Şehri değiştir", "پوسته برنامه": "Uygulama teması", "حالت دسترس‌پذیری": "Erişilebilirlik modu", "کنتراست بالا": "Yüksek kontrast", "رنگ‌های قابل تشخیص": "Renk körlüğü paleti", "نصب روی گوشی": "Telefona yükle", "نصب": "Yükle", "درباره ما": "Hakkımızda", "سوالات پرتکرار": "Sık sorulan sorular", "حالت آفلاین فعال است": "Çevrim dışı mod etkin", "در حال آماده سازی و بارگزاری...": "Hazırlanıyor ve yükleniyor...", "مسیریابی هوشمند": "Akıllı rota planlama", "موقتاً غیرفعال": "Geçici olarak kullanılamıyor",
    },
  };

  // Long-form settings copy uses explicit keys instead of post-render text replacement.
  const moreMessages = {
    fa: {
      title: "بیشتر", subtitle: "تنظیمات برنامه، نصب و اطلاعات {{app}}", activeCity: "شهر فعال", changeCity: "تغییر شهر", appearance: "پوسته برنامه", appearanceHelp: "روشن یا تاریک", light: "روشن", dark: "تاریک", accessibility: "حالت دسترس‌پذیری", accessibilityHelp: "فونت و اهداف لمسی بزرگ‌تر", highContrast: "کنتراست بالا", highContrastHelp: "رنگ‌های خواناتر، مستقل از پوسته", colorVision: "رنگ‌های قابل تشخیص", colorVisionHelp: "پالت مناسب‌تر برای کوررنگی", installPhone: "نصب روی گوشی", installPhoneHelp: "افزودن به صفحه اصلی", install: "نصب", metroMap: "نقشه مترو", fullNetwork: "نمای کامل شبکه", offlineFiles: "فایل‌های آفلاین برنامه روی همین دستگاه نگهداری می‌شوند.", savedStations: "ایستگاه‌های ذخیره‌شده", savedStationsHelp: "حداکثر ۳ علاقه‌مندی و یک میانبر برای خانه و محل کار", home: "خانه", work: "محل کار", favorite: "علاقه‌مندی", noFavorites: "هنوز ایستگاهی به علاقه‌مندی‌ها اضافه نشده است.", notSet: "ثبت نشده", remove: "حذف {{name}}", about: "درباره ما", aboutSubtitle: "{{app}} برای رفت‌وآمد روزانه در شهرهای ایران", aboutBody: "{{app}} با هدف ساده‌تر کردن جابه‌جایی در متروی تهران، اصفهان، شیراز، مشهد و تبریز ساخته شده است تا مسیریابی، مرور خطوط، مشاهده ایستگاه‌ها و دسترسی به اطلاعات ضروری در یک تجربه سریع، سبک و قابل نصب کنار هم قرار بگیرند.", disclaimer: "این وب اپلیکیشن هیچ ارتباطی با مترو، شهرداری و دولت ندارد و اطلاعات آن صرفاً برای راهنمایی عمومی ارائه می‌شود.", installGuide: "نحوه نصب روی گوشی", installGuideSubtitle: "راهنمای خیلی کوتاه برای افزودن به صفحه اصلی", androidIos: "اندروید / iOS", installStep1: "در مرورگر کروم، منوی سه‌نقطه را باز کنید.", installStep2: "گزینه «افزودن به صفحه اصلی» یا «نصب برنامه» را انتخاب کنید.", installStep3: "{{app}} را نصب کنید تا همیشه مانند یک اپ در دسترس باشد.", moreMaps: "نقشه‌های بیشتر", moreMapsSubtitle: "چند مرجع دیگر برای نمایش شبکه و ایستگاه‌های مترو تهران", threeLinks: "۳ لینک", googleMaps: "گوگل مپس", neshan: "نشان", balad: "بلد", googleMapHelp: "نمای مترو تهران روی نقشه سفارشی", neshanMapHelp: "نقشه مترو تهران در نشان", baladMapHelp: "ایستگاه‌های مترو تهران در بلد", contact: "ارتباط با ما", contactSubtitle: "برای پیشنهاد، گزارش خطا و بهبود تجربه استفاده", contactBadge: "تماس", supportHelp: "برای پیشنهاد، گزارش خطا یا پرسش درباره {{app}} از این راه با پشتیبانی در ارتباط باشید.", officialContact: "ارتباطات مترو تهران و حومه", officialContactSubtitle: "اطلاعات تماس رسمی برای پیگیری خدمات مترو", publicRelations: "ارتباطات مردمی مترو تهران و حومه", recordedPhone: "تلفن گویای مترو، دفتر مرکزی", metroWebsite: "سایت مترو استان تهران", faq: "سوالات پرتکرار", faqSubtitle: "چند پاسخ خیلی کوتاه برای استفاده روزانه", faqOfflineQ: "بدون اینترنت هم کار می‌کند؟", faqOfflineA: "بله، بعد از اولین بارگذاری، مسیریابی و مرور ایستگاه‌ها آفلاین هم در دسترس می‌ماند.", faqOriginQ: "چطور سریع‌تر مبدا را انتخاب کنم؟", faqOriginA: "در مسیریابی، دکمه موقعیت کنار مبدا را انتخاب کنید تا نزدیک‌ترین ایستگاه تعیین شود.", faqShareQ: "آیا می‌توان مسیر را برای دیگری ارسال کرد؟", faqShareA: "بله، از بخش اشتراک‌گذاری مسیر، لینک مسیر را بسازید و ارسال کنید.", faqCityQ: "چطور شهر یا نوع سرویس را تغییر دهم؟", faqCityA: "برای تغییر شهر روی نام آن در سربرگ بزنید. در تهران می‌توانید مترو یا سرویس اتوبوس و BRT را انتخاب کنید.", faqLiveQ: "آیا زمان رسیدن قطار یا اتوبوس زنده نمایش داده می‌شود؟", faqLiveA: "خیر. زمان‌های مسیر تخمینی یا بر اساس برنامهٔ ثبت‌شده‌اند و وضعیت لحظه‌ای سرویس دریافت نمی‌شود.",
    },
    ar: {
      title: "المزيد", subtitle: "إعدادات {{app}} وتثبيته ومعلوماته", activeCity: "المدينة النشطة", changeCity: "تغيير المدينة", appearance: "مظهر التطبيق", appearanceHelp: "فاتح أو داكن", light: "فاتح", dark: "داكن", accessibility: "وضع إمكانية الوصول", accessibilityHelp: "خط وأهداف لمس أكبر", highContrast: "تباين عالٍ", highContrastHelp: "ألوان أوضح مستقلة عن المظهر", colorVision: "ألوان أوضح", colorVisionHelp: "لوحة أنسب لضعف تمييز الألوان", installPhone: "التثبيت على الهاتف", installPhoneHelp: "إضافة إلى الشاشة الرئيسية", install: "تثبيت", metroMap: "خريطة المترو", fullNetwork: "عرض الشبكة بالكامل", offlineFiles: "تُحفظ ملفات التطبيق غير المتصلة على هذا الجهاز.", about: "من نحن", aboutSubtitle: "{{app}} للتنقل اليومي في مدن إيران", aboutBody: "صُمم {{app}} لتبسيط التنقل في مترو طهران وأصفهان وشيراز ومشهد وتبريز، بحيث يجمع تخطيط المسار واستعراض الخطوط والمحطات والمعلومات المهمة في تجربة سريعة وخفيفة وقابلة للتثبيت.", disclaimer: "هذا التطبيق لا يرتبط بالمترو أو البلدية أو الحكومة، وتُقدَّم معلوماته للإرشاد العام فقط.", installGuide: "طريقة التثبيت على الهاتف", installGuideSubtitle: "دليل قصير للإضافة إلى الشاشة الرئيسية", androidIos: "Android / iOS", installStep1: "افتح قائمة النقاط الثلاث في متصفح Chrome.", installStep2: "اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».", installStep3: "ثبّت {{app}} ليبقى متاحاً مثل أي تطبيق.", moreMaps: "خرائط إضافية", moreMapsSubtitle: "مراجع أخرى لعرض شبكة ومحطات مترو طهران", threeLinks: "3 روابط", googleMapHelp: "عرض مترو طهران على خريطة مخصصة", neshanMapHelp: "خريطة مترو طهران في Neshan", baladMapHelp: "محطات مترو طهران في Balad", contact: "تواصل معنا", contactSubtitle: "للاقتراحات والإبلاغ عن الأخطاء وتحسين التجربة", contactBadge: "اتصال", supportHelp: "تواصل مع الدعم عبر هذا العنوان للاقتراحات أو الإبلاغ عن الأخطاء أو الاستفسار عن {{app}}.", officialContact: "اتصالات مترو طهران وضواحيها", officialContactSubtitle: "بيانات الاتصال الرسمية لمتابعة خدمات المترو", publicRelations: "العلاقات العامة لمترو طهران وضواحيها", recordedPhone: "الهاتف الآلي للمترو، المكتب المركزي", metroWebsite: "موقع مترو محافظة طهران", faq: "الأسئلة الشائعة", faqSubtitle: "إجابات قصيرة للاستخدام اليومي", faqOfflineQ: "هل يعمل من دون إنترنت؟", faqOfflineA: "نعم. بعد التحميل الأول، يبقى تخطيط المسار واستعراض المحطات متاحين من دون اتصال.", faqOriginQ: "كيف أختار نقطة الانطلاق أسرع؟", faqOriginA: "اختر زر الموقع بجوار نقطة الانطلاق ليُحدَّد أقرب محطة.", faqShareQ: "هل يمكن إرسال المسار إلى شخص آخر؟", faqShareA: "نعم. أنشئ رابط المسار من قسم المشاركة ثم أرسله.", faqCityQ: "كيف أغيّر المدينة أو نوع الخدمة؟", faqCityA: "اضغط اسم المدينة في أعلى الصفحة لتغييرها. في طهران يمكنك اختيار المترو أو الحافلات وBRT.", faqLiveQ: "هل تُعرض أوقات وصول القطارات أو الحافلات مباشرة؟", faqLiveA: "لا. أوقات الرحلة تقديرية أو مبنية على الجداول المتاحة، ولا تصل بيانات الخدمة المباشرة.",
    },
    en: {
      title: "More", subtitle: "{{app}} settings, installation, and information", activeCity: "Active city", changeCity: "Change city", appearance: "App appearance", appearanceHelp: "Light or dark", light: "Light", dark: "Dark", accessibility: "Accessibility mode", accessibilityHelp: "Larger text and touch targets", highContrast: "High contrast", highContrastHelp: "Clearer colors independent of the theme", colorVision: "Color-vision palette", colorVisionHelp: "A clearer palette for color-vision deficiency", installPhone: "Install on phone", installPhoneHelp: "Add to the home screen", install: "Install", metroMap: "Metro map", fullNetwork: "Full network view", offlineFiles: "Offline app files are stored on this device.", about: "About", aboutSubtitle: "{{app}} for everyday travel in Iranian cities", aboutBody: "{{app}} makes travel on the Tehran, Isfahan, Shiraz, Mashhad, and Tabriz metro networks simpler by bringing route planning, line browsing, station information, and essential travel details into one fast, lightweight, installable experience.", disclaimer: "This web app is not affiliated with the metro, municipality, or government. Its information is provided for general guidance only.", installGuide: "Install on your phone", installGuideSubtitle: "A short guide for adding the app to your home screen", androidIos: "Android / iOS", installStep1: "Open the three-dot menu in Chrome.", installStep2: "Choose Add to Home screen or Install app.", installStep3: "Install {{app}} to keep it available like a regular app.", moreMaps: "More maps", moreMapsSubtitle: "Other references for the Tehran metro network and stations", threeLinks: "3 links", googleMapHelp: "Tehran metro on a custom Google map", neshanMapHelp: "Tehran metro map in Neshan", baladMapHelp: "Tehran metro stations in Balad", contact: "Contact us", contactSubtitle: "Suggestions, bug reports, and feedback", contactBadge: "Contact", supportHelp: "Use this address to contact support with suggestions, bug reports, or questions about {{app}}.", officialContact: "Tehran Metro and Suburbs contacts", officialContactSubtitle: "Official contact details for metro services", publicRelations: "Tehran Metro and Suburbs public relations", recordedPhone: "Metro automated phone, central office", metroWebsite: "Tehran Province Metro website", faq: "Frequently asked questions", faqSubtitle: "Short answers for everyday use", faqOfflineQ: "Does it work offline?", faqOfflineA: "Yes. After the first load, route planning and station browsing remain available offline.", faqOriginQ: "How can I select my origin faster?", faqOriginA: "Use the location button next to Origin to select the nearest station.", faqShareQ: "Can I send a route to someone else?", faqShareA: "Yes. Create a route link in the sharing section and send it.", faqCityQ: "How do I change the city or service?", faqCityA: "Tap the city name in the header to change it. In Tehran, you can choose metro or bus and BRT service.", faqLiveQ: "Are live train or bus arrival times shown?", faqLiveA: "No. Route times are estimates or based on available schedules; live service updates are not provided.",
    },
    tr: {
      title: "Diğer", subtitle: "{{app}} ayarları, yükleme ve bilgiler", activeCity: "Etkin şehir", changeCity: "Şehri değiştir", appearance: "Uygulama görünümü", appearanceHelp: "Açık veya koyu", light: "Açık", dark: "Koyu", accessibility: "Erişilebilirlik modu", accessibilityHelp: "Daha büyük yazı ve dokunma hedefleri", highContrast: "Yüksek kontrast", highContrastHelp: "Temadan bağımsız daha net renkler", colorVision: "Renk görme paleti", colorVisionHelp: "Renk görme farklılıkları için daha net palet", installPhone: "Telefona yükle", installPhoneHelp: "Ana ekrana ekle", install: "Yükle", metroMap: "Metro haritası", fullNetwork: "Tüm ağ görünümü", offlineFiles: "Çevrim dışı uygulama dosyaları bu cihazda saklanır.", about: "Hakkında", aboutSubtitle: "İran şehirlerinde günlük ulaşım için {{app}}", aboutBody: "{{app}}, Tahran, İsfahan, Şiraz, Meşhed ve Tebriz metro ağlarında yolculuğu kolaylaştırmak için rota planlamayı, hatları incelemeyi, istasyon bilgilerini ve temel yolculuk ayrıntılarını hızlı, hafif ve yüklenebilir bir deneyimde bir araya getirir.", disclaimer: "Bu web uygulamasının metro, belediye veya devlet ile bağlantısı yoktur. Bilgiler yalnızca genel rehberlik amacıyla sunulur.", installGuide: "Telefona yükleme", installGuideSubtitle: "Ana ekrana eklemek için kısa rehber", androidIos: "Android / iOS", installStep1: "Chrome'da üç nokta menüsünü açın.", installStep2: "Ana ekrana ekle veya Uygulamayı yükle seçeneğini seçin.", installStep3: "{{app}} uygulamasını normal bir uygulama gibi erişilebilir tutmak için yükleyin.", moreMaps: "Diğer haritalar", moreMapsSubtitle: "Tahran metro ağı ve istasyonları için başka kaynaklar", threeLinks: "3 bağlantı", googleMapHelp: "Özel Google haritasında Tahran metrosu", neshanMapHelp: "Neshan'da Tahran metro haritası", baladMapHelp: "Balad'da Tahran metro istasyonları", contact: "Bize ulaşın", contactSubtitle: "Öneriler, hata bildirimleri ve geri bildirim", contactBadge: "İletişim", supportHelp: "{{app}} hakkında öneri, hata bildirimi veya sorular için bu adresten destekle iletişime geçin.", officialContact: "Tahran Metro ve çevresi iletişim bilgileri", officialContactSubtitle: "Metro hizmetleri için resmi iletişim bilgileri", publicRelations: "Tahran Metro ve çevresi halkla ilişkiler", recordedPhone: "Metro otomatik telefon, merkez ofis", metroWebsite: "Tahran Eyaleti Metro web sitesi", faq: "Sık sorulan sorular", faqSubtitle: "Günlük kullanım için kısa yanıtlar", faqOfflineQ: "Çevrim dışı çalışır mı?", faqOfflineA: "Evet. İlk yüklemeden sonra rota planlama ve istasyon gezintisi çevrim dışı kullanılabilir.", faqOriginQ: "Başlangıcı daha hızlı nasıl seçerim?", faqOriginA: "En yakın istasyonu seçmek için Başlangıç yanındaki konum düğmesini kullanın.", faqShareQ: "Bir rotayı başka birine gönderebilir miyim?", faqShareA: "Evet. Paylaşım bölümünde rota bağlantısını oluşturup gönderebilirsiniz.", faqCityQ: "Şehri veya ulaşım türünü nasıl değiştiririm?", faqCityA: "Değiştirmek için üst bölümdeki şehir adına dokunun. Tahran’da metro veya otobüs ve BRT hizmetini seçebilirsiniz.", faqLiveQ: "Tren veya otobüs varış saatleri canlı gösteriliyor mu?", faqLiveA: "Hayır. Rota süreleri tahminidir veya mevcut tarifelere dayanır; canlı sefer bilgisi sağlanmaz.",
    },
  };

  const savedStationMessages = {
    ar: { savedStations: "المحطات المحفوظة", savedStationsHelp: "حتى 3 مفضلات واختصار واحد للمنزل والعمل", home: "المنزل", work: "العمل", favorite: "المفضلة", noFavorites: "لم تُضف أي محطة إلى المفضلة بعد.", notSet: "غير محدد", remove: "إزالة {{name}}", googleMaps: "خرائط Google", neshan: "Neshan", balad: "Balad" },
    en: { savedStations: "Saved stations", savedStationsHelp: "Up to 3 favorites plus one shortcut for home and work", home: "Home", work: "Work", favorite: "Favorite", noFavorites: "No stations have been added to favorites yet.", notSet: "Not set", remove: "Remove {{name}}", googleMaps: "Google Maps", neshan: "Neshan", balad: "Balad" },
    tr: { savedStations: "Kaydedilen istasyonlar", savedStationsHelp: "En fazla 3 favori, ev ve iş için birer kısayol", home: "Ev", work: "İş", favorite: "Favori", noFavorites: "Henüz favorilere istasyon eklenmedi.", notSet: "Belirlenmedi", remove: "{{name}} öğesini kaldır", googleMaps: "Google Maps", neshan: "Neshan", balad: "Balad" },
  };

  Object.assign(moreMessages.fa, { googleMapHelp: "نمای مترو تهران روی گوگل مپس" });
  Object.assign(moreMessages.ar, { googleMapHelp: "مترو طهران على خرائط Google" });
  Object.assign(moreMessages.en, { googleMapHelp: "Tehran metro on Google Maps" });
  Object.assign(moreMessages.tr, { googleMapHelp: "Google Maps'te Tahran metrosu" });

  Object.entries(moreMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`more.${key}`] = value; });
  });
  Object.entries(savedStationMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`more.${key}`] = value; });
  });

  const routeMessages = {
    fa: { plannerCaption: "مبدا و مقصد را انتخاب کنید تا مسیر حرکت و ایستگاه‌های بین راه نمایش داده شود.", swap: "جابه‌جایی", installName: "{{app}} روی گوشی", installText: "همیشه در یک لمس، حتی پس از بارگذاری اولیه آفلاین", installAction: "راهنمای نصب" },
    ar: { plannerCaption: "اختر نقطة الانطلاق والوجهة لعرض المسار والمحطات في الطريق.", swap: "تبديل", installName: "{{app}} على الهاتف", installText: "متاح بلمسة واحدة حتى بعد التحميل الأول دون اتصال", installAction: "دليل التثبيت" },
    en: { plannerCaption: "Select an origin and destination to view the journey and intermediate stations.", swap: "Swap", installName: "{{app}} on your phone", installText: "Always one tap away, even after the first offline load", installAction: "Installation guide" },
    tr: { plannerCaption: "Yolculuğu ve ara istasyonları görmek için başlangıç ve varışı seçin.", swap: "Değiştir", installName: "Telefonunuzda {{app}}", installText: "İlk çevrim dışı yüklemeden sonra bile tek dokunuş uzakta", installAction: "Yükleme rehberi" },
  };
  Object.entries(routeMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`route.${key}`] = value; });
  });

  const installMessages = {
    fa: {
      openGuide: "راهنمای نصب", openNativePrompt: "نصب برنامه", openIosGuide: "راهنمای نصب در iOS", checkUpdate: "بررسی نسخه تازه", updateChecked: "بررسی انجام شد. اگر نسخه تازه‌ای در دسترس باشد، با باز کردن دوباره برنامه اعمال می‌شود.", updateOffline: "برای بررسی نسخه تازه، ابتدا به اینترنت وصل شوید.", updateUnavailable: "فعلاً امکان بررسی نسخه تازه در این مرورگر در دسترس نیست.",
      "android.badge": "Android", "android.title": "نصب روی اندروید", "android.intro": "{{app}} را به صفحه اصلی اضافه کنید تا مانند یک برنامه باز شود.", "android.step1": "در Chrome، منوی سه‌نقطه را باز کنید.", "android.step2": "«نصب برنامه» یا «افزودن به صفحه اصلی» را انتخاب کنید.", "android.step3": "نصب را تأیید کنید تا {{app}} از صفحه اصلی در دسترس باشد.", "android.updateTitle": "دریافت نسخه تازه", "android.updateText": "برای دریافت تغییرات تازه، {{app}} را با اتصال اینترنت باز کنید. اگر تغییرات را ندیدید، برنامه را یک‌بار کامل ببندید و دوباره باز کنید.",
      "ios.badge": "iOS Safari", "ios.title": "نصب روی iPhone و iPad", "ios.intro": "در iOS، نصب از داخل Safari انجام می‌شود و دکمه نصب خودکار Chrome وجود ندارد.", "ios.step1": "این صفحه را در Safari باز کنید و دکمه اشتراک‌گذاری پایین صفحه را بزنید.", "ios.step2": "در فهرست، «Add to Home Screen» یا «افزودن به صفحه اصلی» را انتخاب کنید.", "ios.step3": "«Add» را بزنید تا {{app}} به صفحه اصلی اضافه شود.", "ios.updateTitle": "دریافت نسخه تازه در iOS", "ios.updateText": "برای دریافت نسخه تازه، {{app}} را با اینترنت باز کنید. اگر تغییرات را ندیدید، برنامه را کامل ببندید و دوباره از صفحه اصلی باز کنید.",
    },
    ar: {
      openGuide: "دليل التثبيت", openNativePrompt: "تثبيت التطبيق", openIosGuide: "دليل التثبيت على iOS", checkUpdate: "التحقق من الإصدار الجديد", updateChecked: "اكتمل التحقق. إذا توفر إصدار جديد، فسيُطبّق عند فتح التطبيق مرة أخرى.", updateOffline: "اتصل بالإنترنت أولاً للتحقق من الإصدار الجديد.", updateUnavailable: "لا يمكن التحقق من الإصدار الجديد في هذا المتصفح حالياً.",
      "android.badge": "Android", "android.title": "التثبيت على Android", "android.intro": "أضف {{app}} إلى الشاشة الرئيسية لفتحه كتطبيق.", "android.step1": "افتح قائمة النقاط الثلاث في Chrome.", "android.step2": "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».", "android.step3": "أكد التثبيت ليصبح {{app}} متاحاً من الشاشة الرئيسية.", "android.updateTitle": "الحصول على الإصدار الجديد", "android.updateText": "افتح {{app}} مع اتصال بالإنترنت للحصول على أحدث التغييرات. إذا لم تظهر، أغلق التطبيق تماماً وافتحه من جديد.",
      "ios.badge": "iOS Safari", "ios.title": "التثبيت على iPhone وiPad", "ios.intro": "في iOS يتم التثبيت من داخل Safari، ولا يظهر زر تثبيت Chrome التلقائي.", "ios.step1": "افتح هذه الصفحة في Safari واضغط زر المشاركة أسفل الشاشة.", "ios.step2": "اختر «Add to Home Screen» أو «إضافة إلى الشاشة الرئيسية» من القائمة.", "ios.step3": "اضغط «Add» لإضافة {{app}} إلى الشاشة الرئيسية.", "ios.updateTitle": "الحصول على الإصدار الجديد في iOS", "ios.updateText": "افتح {{app}} مع اتصال بالإنترنت للحصول على الإصدار الجديد. إذا لم تظهر التغييرات، أغلق التطبيق تماماً ثم افتحه من الشاشة الرئيسية.",
    },
    en: {
      openGuide: "Installation guide", openNativePrompt: "Install app", openIosGuide: "iOS installation guide", checkUpdate: "Check for update", updateChecked: "The check is complete. If an update is available, it will apply when you reopen the app.", updateOffline: "Connect to the internet first to check for an update.", updateUnavailable: "Update checking is not available in this browser right now.",
      "android.badge": "Android", "android.title": "Install on Android", "android.intro": "Add {{app}} to your home screen so it opens like an app.", "android.step1": "Open Chrome's three-dot menu.", "android.step2": "Choose Install app or Add to Home screen.", "android.step3": "Confirm installation to make {{app}} available from the home screen.", "android.updateTitle": "Get the latest version", "android.updateText": "Open {{app}} while connected to the internet to receive the latest changes. If they do not appear, fully close the app and open it again.",
      "ios.badge": "iOS Safari", "ios.title": "Install on iPhone and iPad", "ios.intro": "On iOS, installation happens inside Safari. Chrome's automatic install button is not available.", "ios.step1": "Open this page in Safari and tap the Share button at the bottom of the screen.", "ios.step2": "Choose Add to Home Screen from the list.", "ios.step3": "Tap Add to place {{app}} on your home screen.", "ios.updateTitle": "Get the latest version on iOS", "ios.updateText": "Open {{app}} while connected to the internet to receive the latest version. If changes do not appear, fully close it and reopen it from the home screen.",
    },
    tr: {
      openGuide: "Yükleme rehberi", openNativePrompt: "Uygulamayı yükle", openIosGuide: "iOS yükleme rehberi", checkUpdate: "Güncellemeyi denetle", updateChecked: "Denetim tamamlandı. Yeni sürüm varsa uygulamayı yeniden açtığınızda yüklenir.", updateOffline: "Güncellemeyi denetlemek için önce internete bağlanın.", updateUnavailable: "Bu tarayıcıda güncelleme denetimi şu anda kullanılamıyor.",
      "android.badge": "Android", "android.title": "Android'e yükle", "android.intro": "{{app}} uygulamasını ana ekrana ekleyerek normal bir uygulama gibi açın.", "android.step1": "Chrome'da üç nokta menüsünü açın.", "android.step2": "Uygulamayı yükle veya Ana ekrana ekle seçeneğini seçin.", "android.step3": "{{app}} uygulamasını ana ekrandan kullanmak için yüklemeyi onaylayın.", "android.updateTitle": "En yeni sürümü al", "android.updateText": "En yeni değişiklikleri almak için {{app}} uygulamasını internete bağlıyken açın. Görünmüyorsa uygulamayı tamamen kapatıp yeniden açın.",
      "ios.badge": "iOS Safari", "ios.title": "iPhone ve iPad'e yükle", "ios.intro": "iOS'te yükleme Safari içinde yapılır. Chrome'un otomatik yükleme düğmesi kullanılmaz.", "ios.step1": "Bu sayfayı Safari'de açın ve ekranın altındaki Paylaş düğmesine dokunun.", "ios.step2": "Listeden Ana Ekrana Ekle seçeneğini seçin.", "ios.step3": "{{app}} uygulamasını ana ekrana eklemek için Ekle'ye dokunun.", "ios.updateTitle": "iOS'te en yeni sürümü al", "ios.updateText": "En yeni sürümü almak için {{app}} uygulamasını internete bağlıyken açın. Değişiklikler görünmüyorsa uygulamayı tamamen kapatıp ana ekrandan yeniden açın.",
    },
  };
  Object.entries(installMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`install.${key}`] = value; });
  });

  const runtimeMessages = {
    fa: {
      "route.title": "مسیریابی {{transport}}", "route.arrivalNow": "زمان تقریبی رسیدن: اکنون", "route.arrivalAt": "زمان تقریبی رسیدن: {{time}}", "route.arrivalIn": "زمان تقریبی رسیدن: حدود {{time}} دیگر", "route.arrivedBadge": "به مقصد رسیده‌اید", "route.remainingStops": "{{count}} ایستگاه تا مقصد", "route.direction": "به سمت {{direction}}", "route.transferInstruction": "در {{station}} به {{line}} بروید.", "route.stopsOnRoute": "ایستگاه در مسیر", "route.transfers": "تعویض خط", "route.estimatedTime": "زمان تقریبی", "route.waiting": "انتظار تقریبی تا حرکت بعدی: {{time}}", "route.journey": "مسیر حرکت", "route.journeyHelp": "ایستگاه‌های بین راه و محل تعویض خط در این مسیر نمایش داده شده‌اند.", "route.sameStation": "مبدا و مقصد یکسان است و نیازی به حرکت بین ایستگاه‌ها نیست.", "route.timeConfidence": "سطح اطمینان زمان", "route.timeConfidence.high": "بالا", "route.timeConfidence.medium": "متوسط", "route.timeConfidence.limited": "محدود", "route.timeConfidence.highHelp": "بر اساس برنامه حرکت فعال خط‌های این مسیر محاسبه شده است.", "route.timeConfidence.mediumHelp": "بر اساس فاصله ایستگاه‌ها و زمان معمول حرکت تخمین زده شده است.", "route.timeConfidence.limitedHelp": "برنامه حرکت کامل در دسترس نیست؛ زمان مسیر تقریبی است.", "station.summary": "خلاصه ایستگاه", "station.lines": "خط‌های ایستگاه", "station.connections": "ایستگاه‌های متصل", "station.recordedFacilities": "امکانات ثبت‌شده", "station.nearbyCount": "مکان‌های نزدیک", "station.locationRecorded": "موقعیت ثبت شده", "station.locationMissing": "موقعیت ثبت نشده", "station.nearbyPlace": "مکان نزدیک", "station.nearbyCategory": "نقطه مهم", "station.available": "در این ایستگاه در دسترس است", "station.itemCount": "{{count}} مورد", "station.routeCount": "{{count}} مسیر"
    },
    ar: {
      "route.title": "مخطط مسار {{transport}}", "route.arrivalNow": "وقت الوصول التقريبي: الآن", "route.arrivalAt": "وقت الوصول التقريبي: {{time}}", "route.arrivalIn": "وقت الوصول التقريبي: بعد نحو {{time}}", "route.arrivedBadge": "وصلت إلى الوجهة", "route.remainingStops": "{{count}} محطات حتى الوجهة", "route.direction": "باتجاه {{direction}}", "route.transferInstruction": "في {{station}} انتقل إلى {{line}}.", "route.stopsOnRoute": "محطات الرحلة", "route.transfers": "تبديل الخط", "route.estimatedTime": "الوقت التقريبي", "route.waiting": "الانتظار التقريبي للمغادرة التالية: {{time}}", "route.journey": "خط سير الرحلة", "route.journeyHelp": "تظهر هنا المحطات الواقعة في الطريق ومواقع تبديل الخط.", "route.sameStation": "نقطة الانطلاق والوجهة متطابقتان؛ لا يلزم الانتقال بين المحطات.", "route.timeConfidence": "درجة الثقة في الوقت", "route.timeConfidence.high": "مرتفعة", "route.timeConfidence.medium": "متوسطة", "route.timeConfidence.limited": "محدودة", "route.timeConfidence.highHelp": "حُسب الوقت اعتماداً على جدول الحركة النشط لجميع خطوط المسار.", "route.timeConfidence.mediumHelp": "قُدّر الوقت اعتماداً على المسافات وزمن الحركة المعتاد بين المحطات.", "route.timeConfidence.limitedHelp": "لا يتوفر جدول حركة كامل؛ الوقت تقديري.", "station.summary": "ملخص المحطة", "station.lines": "خطوط المحطة", "station.connections": "المحطات المتصلة", "station.recordedFacilities": "المرافق المسجلة", "station.nearbyCount": "الأماكن القريبة", "station.locationRecorded": "الموقع مسجل", "station.locationMissing": "الموقع غير مسجل", "station.nearbyPlace": "مكان قريب", "station.nearbyCategory": "نقطة مهمة", "station.available": "متاح في هذه المحطة", "station.itemCount": "{{count}} عناصر", "station.routeCount": "{{count}} مسارات"
    },
    en: {
      "route.title": "{{transport}} route planner", "route.arrivalNow": "Estimated arrival: now", "route.arrivalAt": "Estimated arrival: {{time}}", "route.arrivalIn": "Estimated arrival: in about {{time}}", "route.arrivedBadge": "You have arrived", "route.remainingStops": "{{count}} stops to destination", "route.direction": "Towards {{direction}}", "route.transferInstruction": "At {{station}}, change to {{line}}.", "route.stopsOnRoute": "Stops on route", "route.transfers": "Line changes", "route.estimatedTime": "Estimated time", "route.waiting": "Estimated wait until the next departure: {{time}}", "route.journey": "Journey", "route.journeyHelp": "Intermediate stations and transfers are shown here.", "route.sameStation": "Your origin and destination are the same, so no travel is needed.", "route.timeConfidence": "Time confidence", "route.timeConfidence.high": "High", "route.timeConfidence.medium": "Medium", "route.timeConfidence.limited": "Limited", "route.timeConfidence.highHelp": "Calculated from active timetables for every line in this route.", "route.timeConfidence.mediumHelp": "Estimated from station distances and typical travel time.", "route.timeConfidence.limitedHelp": "A complete timetable is not available; the route time is approximate.", "station.summary": "Station summary", "station.lines": "Station lines", "station.connections": "Connected stations", "station.recordedFacilities": "Recorded amenities", "station.nearbyCount": "Nearby places", "station.locationRecorded": "Location recorded", "station.locationMissing": "Location not recorded", "station.nearbyPlace": "Nearby place", "station.nearbyCategory": "Point of interest", "station.available": "Available at this station", "station.itemCount": "{{count}} items", "station.routeCount": "{{count}} routes"
    },
    tr: {
      "route.title": "{{transport}} rota planlayıcı", "route.arrivalNow": "Tahmini varış: şimdi", "route.arrivalAt": "Tahmini varış: {{time}}", "route.arrivalIn": "Tahmini varış: yaklaşık {{time}} sonra", "route.arrivedBadge": "Varış noktasına ulaştınız", "route.remainingStops": "Varışa {{count}} durak", "route.direction": "{{direction}} yönünde", "route.transferInstruction": "{{station}} istasyonunda {{line}} hattına geçin.", "route.stopsOnRoute": "Rotadaki duraklar", "route.transfers": "Hat değişimi", "route.estimatedTime": "Tahmini süre", "route.waiting": "Sonraki hareket için tahmini bekleme: {{time}}", "route.journey": "Yolculuk", "route.journeyHelp": "Ara istasyonlar ve aktarmalar burada gösterilir.", "route.sameStation": "Başlangıç ve varış aynı; yolculuk yapmanız gerekmiyor.", "route.timeConfidence": "Süre güveni", "route.timeConfidence.high": "Yüksek", "route.timeConfidence.medium": "Orta", "route.timeConfidence.limited": "Sınırlı", "route.timeConfidence.highHelp": "Tüm hatlar için aktif hareket planına göre hesaplandı.", "route.timeConfidence.mediumHelp": "İstasyon mesafeleri ve tipik hareket süresine göre tahmin edildi.", "route.timeConfidence.limitedHelp": "Tam hareket planı mevcut değil; rota süresi yaklaşıktır.", "station.summary": "İstasyon özeti", "station.lines": "İstasyon hatları", "station.connections": "Bağlantılı istasyonlar", "station.recordedFacilities": "Kayıtlı olanaklar", "station.nearbyCount": "Yakındaki yerler", "station.locationRecorded": "Konum kaydedildi", "station.locationMissing": "Konum kaydedilmedi", "station.nearbyPlace": "Yakın yer", "station.nearbyCategory": "İlgi noktası", "station.available": "Bu istasyonda mevcut", "station.itemCount": "{{count}} öğe", "station.routeCount": "{{count}} rota"
    },
  };
  Object.entries(runtimeMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const homeThemeMessages = {
    fa: {
      "home.heroEyebrow": "{{transport}} {{city}}", "home.heroTitle": "مسیرتان را در {{city}} پیدا کنید", "home.heroText": "ایستگاه مبدا و مقصد را انتخاب کنید و مسیر را مرحله‌به‌مرحله ببینید.", "home.routeAction": "پیدا کردن مسیر", "home.mapAction": "نمایش نقشه", "home.shortcuts": "ایستگاه‌های شما", "home.shortcutsHelp": "خانه، محل کار، علاقه‌مندی‌ها و بازدیدهای اخیر", "home.shortcutHome": "خانه", "home.shortcutWork": "محل کار", "home.shortcutFavorite": "علاقه‌مندی", "home.shortcutRecent": "اخیر", "home.details": "جزئیات", "home.from": "مبدا", "home.to": "مقصد", "nearby.title": "ایستگاه‌های نزدیک من", "nearby.loading": "در حال یافتن ایستگاه‌های نزدیک...", "nearby.unavailable": "دسترسی به موقعیت مکانی در این مرورگر ممکن نیست.", "nearby.denied": "دسترسی به موقعیت مکانی داده نشد. از تنظیمات مرورگر آن را فعال کنید و دوباره تلاش کنید.", "nearby.error": "موقعیت مکانی پیدا نشد. دوباره تلاش کنید.", "nearby.empty": "برای این شهر ایستگاهی با موقعیت ثبت‌شده پیدا نشد.", "nearby.distance": "{{distance}} کیلومتر فاصلهٔ مستقیم", "nearby.distanceHelp": "فاصله‌ها مستقیم هستند و زمان یا مسیر سفر را نشان نمی‌دهند.", "nearby.retry": "تلاش دوباره", "theme.system": "پیروی از سیستم", "theme.help": "حالت پیش‌فرض روشن است؛ پیروی از سیستم را خودتان انتخاب کنید.", "theme.change": "تغییر پوسته",
    },
    ar: {
      "home.heroEyebrow": "{{transport}} {{city}}", "home.heroTitle": "اعثر على مسارك في {{city}}", "home.heroText": "اختر محطة البداية والوجهة لعرض خطوات الرحلة.", "home.routeAction": "البحث عن مسار", "home.mapAction": "عرض الخريطة", "home.shortcuts": "محطاتك", "home.shortcutsHelp": "المنزل والعمل والمفضلة والزيارات الأخيرة", "home.shortcutHome": "المنزل", "home.shortcutWork": "العمل", "home.shortcutFavorite": "المفضلة", "home.shortcutRecent": "الأخيرة", "home.details": "التفاصيل", "home.from": "البداية", "home.to": "الوجهة", "nearby.title": "المحطات القريبة مني", "nearby.loading": "جارٍ البحث عن محطات قريبة...", "nearby.unavailable": "الموقع الجغرافي غير متاح في هذا المتصفح.", "nearby.denied": "لم يُسمح بالوصول إلى الموقع. فعّله في إعدادات المتصفح وأعد المحاولة.", "nearby.error": "تعذر تحديد موقعك. حاول مجددًا.", "nearby.empty": "لا توجد محطات لها موقع مسجل في هذه المدينة.", "nearby.distance": "{{distance}} كم بخط مستقيم", "nearby.distanceHelp": "المسافات بخط مستقيم ولا تمثل وقت الرحلة أو مسارها.", "nearby.retry": "إعادة المحاولة", "theme.system": "اتباع النظام", "theme.help": "الوضع الفاتح افتراضي؛ اختر اتباع النظام بنفسك.", "theme.change": "تغيير المظهر",
    },
    en: {
      "home.heroEyebrow": "{{city}} {{transport}}", "home.heroTitle": "Find your route in {{city}}", "home.heroText": "Choose an origin and destination to see the journey step by step.", "home.routeAction": "Find a route", "home.mapAction": "View map", "home.shortcuts": "Your stations", "home.shortcutsHelp": "Home, work, favorites and recently viewed", "home.shortcutHome": "Home", "home.shortcutWork": "Work", "home.shortcutFavorite": "Favorite", "home.shortcutRecent": "Recent", "home.details": "Details", "home.from": "Origin", "home.to": "Destination", "nearby.title": "Stations near me", "nearby.loading": "Finding nearby stations...", "nearby.unavailable": "Location is not available in this browser.", "nearby.denied": "Location access was denied. Enable it in browser settings and try again.", "nearby.error": "Your location could not be found. Try again.", "nearby.empty": "No stations with recorded coordinates were found in this city.", "nearby.distance": "{{distance}} km straight-line distance", "nearby.distanceHelp": "Distances are straight-line estimates, not travel times or routes.", "nearby.retry": "Try again", "theme.system": "Follow system", "theme.help": "Light is the default. Choose Follow system to opt in.", "theme.change": "Change appearance",
    },
    tr: {
      "home.heroEyebrow": "{{city}} {{transport}}", "home.heroTitle": "{{city}} için rotanızı bulun", "home.heroText": "Yolculuğu adım adım görmek için başlangıç ve varış durağını seçin.", "home.routeAction": "Rota bul", "home.mapAction": "Haritayı göster", "home.shortcuts": "Duraklarınız", "home.shortcutsHelp": "Ev, iş, favoriler ve son ziyaretler", "home.shortcutHome": "Ev", "home.shortcutWork": "İş", "home.shortcutFavorite": "Favori", "home.shortcutRecent": "Son", "home.details": "Ayrıntılar", "home.from": "Başlangıç", "home.to": "Varış", "nearby.title": "Yakınımdaki duraklar", "nearby.loading": "Yakındaki duraklar bulunuyor...", "nearby.unavailable": "Bu tarayıcıda konum kullanılamıyor.", "nearby.denied": "Konum izni verilmedi. Tarayıcı ayarlarından açıp tekrar deneyin.", "nearby.error": "Konumunuz bulunamadı. Tekrar deneyin.", "nearby.empty": "Bu şehirde konumu kayıtlı durak bulunamadı.", "nearby.distance": "{{distance}} km kuş uçuşu", "nearby.distanceHelp": "Mesafeler kuş uçuşudur; yolculuk süresi veya rota değildir.", "nearby.retry": "Tekrar dene", "theme.system": "Sistemi izle", "theme.help": "Varsayılan tema açıktır. Sistemi izlemek için bunu seçin.", "theme.change": "Temayı değiştir",
    },
  };
  Object.entries(homeThemeMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const homeCompletionMessages = {
    fa: { "home.shortcutEmpty": "هنوز ایستگاهی ذخیره نکرده‌اید. از فهرست ایستگاه‌ها، جزئیات یک ایستگاه را باز و آن را ذخیره کنید.", "home.browseStations": "مرور ایستگاه‌ها", "home.detailsFor": "جزئیات {{station}}", "home.fromStation": "انتخاب {{station}} به عنوان مبدا", "home.toStation": "انتخاب {{station}} به عنوان مقصد", "home.mapUnavailable": "نقشهٔ آفلاین برای این شهر ثبت نشده است.", "home.streetMapOffline": "نمای خیابانی بدون اینترنت بارگذاری نمی‌شود.", "nearby.timeout": "زمان دریافت موقعیت مکانی به پایان رسید. دوباره تلاش کنید." },
    ar: { "home.shortcutEmpty": "لم تحفظ أي محطة بعد. افتح تفاصيل محطة من القائمة واحفظها.", "home.browseStations": "استعراض المحطات", "home.detailsFor": "تفاصيل {{station}}", "home.fromStation": "اختيار {{station}} كنقطة بداية", "home.toStation": "اختيار {{station}} كوجهة", "home.mapUnavailable": "لا تتوفر خريطة بلا اتصال لهذه المدينة.", "home.streetMapOffline": "لا يمكن تحميل عرض الشوارع دون اتصال.", "nearby.timeout": "انتهت مهلة تحديد الموقع. حاول مجددًا." },
    en: { "home.shortcutEmpty": "No stations saved yet. Open a station from the directory and save it from its details.", "home.browseStations": "Browse stations", "home.detailsFor": "Details for {{station}}", "home.fromStation": "Use {{station}} as origin", "home.toStation": "Use {{station}} as destination", "home.mapUnavailable": "No offline map is recorded for this city.", "home.streetMapOffline": "Street view cannot load offline.", "nearby.timeout": "Location request timed out. Try again." },
    tr: { "home.shortcutEmpty": "Henüz kayıtlı durak yok. Listeden bir durağın ayrıntılarını açıp kaydedin.", "home.browseStations": "Durakları görüntüle", "home.detailsFor": "{{station}} ayrıntıları", "home.fromStation": "{{station}} başlangıç noktası olsun", "home.toStation": "{{station}} varış noktası olsun", "home.mapUnavailable": "Bu şehir için çevrimdışı harita kayıtlı değil.", "home.streetMapOffline": "Sokak görünümü çevrimdışıyken yüklenemez.", "nearby.timeout": "Konum isteği zaman aşımına uğradı. Tekrar deneyin." },
  };
  Object.entries(homeCompletionMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const nearbyCoverageMessages = {
    fa: { "nearby.coverageHelp": "فقط ایستگاه‌های دارای موقعیت ثبت‌شده در این فهرست دیده می‌شوند.", "location.osmAttribution": "دادهٔ موقعیت از" },
    ar: { "nearby.coverageHelp": "تظهر في هذه القائمة المحطات ذات الموقع المسجل فقط.", "location.osmAttribution": "بيانات الموقع من" },
    en: { "nearby.coverageHelp": "This list includes only stations with recorded coordinates.", "location.osmAttribution": "Location data from" },
    tr: { "nearby.coverageHelp": "Bu listede yalnızca konumu kayıtlı duraklar gösterilir.", "location.osmAttribution": "Konum verilerinin kaynağı:" },
  };
  Object.entries(nearbyCoverageMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const stationSummaryMessages = {
    fa: { "station.transferSummary": "ایستگاه تقاطعی میان {{count}} خط", "station.transferHelp": "ایستگاه تقاطعی: برای تغییر خط، تابلوهای راهنمای خط بعدی را دنبال کنید.", "station.intermodalHelp": "اتصال مترو و BRT: این ایستگاه با ایستگاه BRT «{{station}}» هم‌نام است." },
    ar: { "station.transferSummary": "محطة تبادل بين {{count}} خطوط", "station.transferHelp": "للتبديل بين الخطوط، اتبع لوحات إرشاد الخط التالي.", "station.intermodalHelp": "اتصال المترو وBRT: تحمل هذه المحطة اسم محطة BRT «{{station}}»." },
    en: { "station.transferSummary": "Interchange between {{count}} lines", "station.transferHelp": "For a line change, follow signs for the next line.", "station.intermodalHelp": "Metro and BRT connection: this station shares its name with the BRT stop {{station}}." },
    tr: { "station.transferSummary": "{{count}} hat arasında aktarma", "station.transferHelp": "Hat değiştirmek için sonraki hattın yönlendirme işaretlerini izleyin.", "station.intermodalHelp": "Metro ve BRT bağlantısı: bu durak {{station}} BRT durağıyla aynı adı taşıyor." },
  };
  Object.entries(stationSummaryMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const stationCountPluralMessages = {
    fa: { "station.item.one": "{{count}} مورد", "station.item.other": "{{count}} مورد", "station.route.one": "{{count}} مسیر", "station.route.other": "{{count}} مسیر" },
    ar: { "station.item.zero": "لا عناصر", "station.item.one": "عنصر واحد", "station.item.two": "عنصران", "station.item.few": "{{count}} عناصر", "station.item.many": "{{count}} عنصرًا", "station.item.other": "{{count}} عنصر", "station.route.zero": "لا مسارات", "station.route.one": "مسار واحد", "station.route.two": "مساران", "station.route.few": "{{count}} مسارات", "station.route.many": "{{count}} مسارًا", "station.route.other": "{{count}} مسار" },
    en: { "station.item.one": "{{count}} item", "station.item.other": "{{count}} items", "station.route.one": "{{count}} route", "station.route.other": "{{count}} routes" },
    tr: { "station.item.one": "{{count}} öğe", "station.item.other": "{{count}} öğe", "station.route.one": "{{count}} rota", "station.route.other": "{{count}} rota" },
  };
  Object.entries(stationCountPluralMessages).forEach(([locale, catalog]) => Object.assign(messages[locale], catalog));

  const routeChoiceMessages = {
    fa: { choiceTitle: "نوع مسیر را انتخاب کنید", fastest: "سریع‌ترین مسیر", fastestHelp: "اولویت با کمترین زمان حرکت", fewestTransfers: "کمترین تعویض", fewestTransfersHelp: "اولویت با تغییر خط کمتر", fewestTransfersSame: "در این مسیر، تعداد تعویض با گزینه سریع‌تر یکسان است", choiceMeta: "{{stops}}، {{transfers}}", transferCount: "{{count}} تعویض", defaultChoice: "پیش‌فرض شما", timetable: "بر اساس برنامه حرکت: خروج {{departure}}، رسیدن تقریبی {{arrival}}" },
    ar: { choiceTitle: "اختر نوع المسار", fastest: "أسرع مسار", fastestHelp: "الأولوية لأقصر وقت رحلة", fewestTransfers: "أقل تبديلات", fewestTransfersHelp: "الأولوية لعدد تبديلات أقل", fewestTransfersSame: "عدد التبديلات في هذا المسار يساوي الخيار الأسرع", choiceMeta: "{{stops}}، {{transfers}}", transferCount: "{{count}} تبديلات", defaultChoice: "خيارك الافتراضي", timetable: "حسب جدول الحركة: المغادرة {{departure}}، الوصول التقريبي {{arrival}}" },
    en: { choiceTitle: "Choose a route", fastest: "Fastest route", fastestHelp: "Prioritizes the shortest travel time", fewestTransfers: "Fewest transfers", fewestTransfersHelp: "Prioritizes fewer line changes", fewestTransfersSame: "This route has the same number of changes as the fastest option", choiceMeta: "{{stops}}, {{transfers}}", transferCount: "{{count}} changes", defaultChoice: "Your default", timetable: "Based on the timetable: depart {{departure}}, estimated arrival {{arrival}}" },
    tr: { choiceTitle: "Rota türünü seçin", fastest: "En hızlı rota", fastestHelp: "En kısa yolculuk süresine öncelik verir", fewestTransfers: "En az aktarma", fewestTransfersHelp: "Daha az hat değişimine öncelik verir", fewestTransfersSame: "Bu rotadaki aktarma sayısı en hızlı seçenekle aynıdır", choiceMeta: "{{stops}}, {{transfers}}", transferCount: "{{count}} aktarma", defaultChoice: "Varsayılanınız", timetable: "Hareket planına göre: kalkış {{departure}}, tahmini varış {{arrival}}" },
  };
  Object.entries(routeChoiceMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`route.${key}`] = value; });
  });

  const facilityMessages = {
    fa: { wc: "سرویس بهداشتی", coffeeShop: "کافی‌شاپ", groceryStore: "فروشگاه", fastFood: "فست‌فود", atm: "خودپرداز", bicycleParking: "پارکینگ دوچرخه", waterCooler: "آب‌سردکن", prayerRoom: "نمازخانه", freeWifi: "وای‌فای", elevator: "آسانسور", cleanFood: "بوفه", metroPolice: "پلیس مترو", blindPath: "مسیر نابینایان", fireSuppressionSystem: "سامانه اطفای حریق", fireExtinguisher: "کپسول آتش‌نشانی", creditTicketSales: "فروش و شارژ بلیت", waitingChair: "صندلی انتظار", camera: "دوربین نظارتی", trashCan: "سطل زباله", smoking: "فضای استعمال دخانیات", petsAllowed: "امکان ورود حیوانات خانگی" },
    ar: { wc: "دورات المياه", coffeeShop: "مقهى", groceryStore: "متجر", fastFood: "وجبات سريعة", atm: "صراف آلي", bicycleParking: "مواقف الدراجات", waterCooler: "مبرد مياه", prayerRoom: "مصلى", freeWifi: "واي فاي", elevator: "مصعد", cleanFood: "بوفيه", metroPolice: "شرطة المترو", blindPath: "مسار للمكفوفين", fireSuppressionSystem: "نظام إطفاء الحرائق", fireExtinguisher: "طفاية حريق", creditTicketSales: "بيع وشحن التذاكر", waitingChair: "مقاعد انتظار", camera: "كاميرات مراقبة", trashCan: "سلة مهملات", smoking: "منطقة مخصصة للتدخين", petsAllowed: "السماح بدخول الحيوانات الأليفة" },
    en: { wc: "Restroom", coffeeShop: "Coffee shop", groceryStore: "Store", fastFood: "Fast food", atm: "ATM", bicycleParking: "Bicycle parking", waterCooler: "Water cooler", prayerRoom: "Prayer room", freeWifi: "Free Wi-Fi", elevator: "Elevator", cleanFood: "Snack bar", metroPolice: "Metro police", blindPath: "Tactile path", fireSuppressionSystem: "Fire suppression system", fireExtinguisher: "Fire extinguisher", creditTicketSales: "Ticket sales and recharge", waitingChair: "Waiting seats", camera: "Security cameras", trashCan: "Trash bins", smoking: "Smoking area", petsAllowed: "Pets allowed" },
    tr: { wc: "Tuvalet", coffeeShop: "Kafe", groceryStore: "Mağaza", fastFood: "Hızlı yemek", atm: "ATM", bicycleParking: "Bisiklet parkı", waterCooler: "Su sebili", prayerRoom: "Mescit", freeWifi: "Ücretsiz Wi-Fi", elevator: "Asansör", cleanFood: "Büfe", metroPolice: "Metro polisi", blindPath: "Dokunsal yol", fireSuppressionSystem: "Yangın söndürme sistemi", fireExtinguisher: "Yangın tüpü", creditTicketSales: "Bilet satışı ve yükleme", waitingChair: "Bekleme koltukları", camera: "Güvenlik kameraları", trashCan: "Çöp kutuları", smoking: "Sigara içme alanı", petsAllowed: "Evcil hayvanlara izin verilir" },
  };
  Object.entries(facilityMessages).forEach(([locale, catalog]) => {
    Object.entries(catalog).forEach(([key, value]) => { messages[locale][`facility.${key}`] = value; });
  });

  // These strings are still produced by the legacy template renderer. Keeping their
  // translations here lets the DOM localization pass cover every rendered surface
  // while the renderer is progressively moved to explicit translation keys.
  const supplementalSourceTranslations = {
    ar: {
      "بارگذاری داده‌ها انجام نشد": "تعذر تحميل البيانات",
      "برای استفاده از ایستگاه یاب لازم است فایل‌های داده یک‌بار کامل بارگذاری شوند.": "لاستخدام دليل المحطة، يجب تحميل ملفات البيانات بالكامل مرة واحدة.",
      "لوگوی ایستگاه یاب": "شعار دليل المحطة",
      "انتخاب مبدا": "اختيار نقطة الانطلاق",
      "انتخاب مقصد": "اختيار الوجهة",
      "انتخاب محدوده مبدا": "اختيار منطقة الانطلاق",
      "انتخاب محدوده مقصد": "اختيار منطقة الوجهة",
      "انتخاب ایستگاه خانه": "اختيار محطة المنزل",
      "انتخاب ایستگاه محل کار": "اختيار محطة العمل",
      "انتخاب ایستگاه روی نقشه": "اختيار محطة على الخريطة",
      "در حال آماده‌سازی ایستگاه یاب": "جارٍ إعداد دليل المحطة",
      "در حال بارگذاری صفحه": "جارٍ تحميل الصفحة",
      "ایستگاه تعویض خط": "محطة تبديل الخطوط",
      "ایستگاه مترو": "محطة مترو",
      "اتصال ثبت‌شده": "اتصالات مسجلة",
      "بلد": "Balad",
      "نشان": "Neshan",
      "گوگل مپس": "خرائط Google",
      "خانه": "المنزل",
      "محل کار": "العمل",
      "علاقه‌مندی": "المفضلة",
      "ایستگاه‌های ذخیره‌شده": "المحطات المحفوظة",
      "دسترسی مترو و BRT": "وصول بالمترو وBRT",
      "دسترسی BRT": "وصول بـBRT",
      "دسترسی مترو": "وصول بالمترو",
      "دسترسی سریع": "وصول سريع",
      "جستجوی سریع": "بحث سريع",
      "نمای کامل خطوط": "عرض كامل للخطوط",
      "ایستگاه نزدیک من": "أقرب محطة",
      "بر اساس موقعیت": "بحسب الموقع",
      "پوسته و نصب": "المظهر والتثبيت",
      "مرور خطوط": "استعراض الخطوط",
      "نمای کلی": "نظرة عامة",
      "ایستگاه‌های اخیر": "المحطات الأخيرة",
      "مسیرت را سریع پیدا کن": "اعثر على مسارك بسرعة",
      "مبدا و مقصد را انتخاب کنید تا مسیر حرکت بین ایستگاه‌ها مرحله‌به‌مرحله نمایش داده شود.": "اختر نقطة الانطلاق والوجهة لعرض الرحلة بين المحطات خطوة بخطوة.",
      "پیدا کردن مسیر": "إيجاد المسار",
      "نمایش نقشه": "عرض الخريطة",
      "انتخاب نزدیک‌ترین ایستگاه برای مبدا": "اختيار أقرب محطة كنقطة انطلاق",
      "انتخاب نزدیک‌ترین ایستگاه برای مقصد": "اختيار أقرب محطة كوجهة",
      "برای دیدن جزئیات حرکت، دکمه «نمایش مسیر» را انتخاب کنید.": "اختر «عرض المسار» لرؤية تفاصيل الرحلة.",
      "مسیر خاصی برای مبدا و مقصد مشخص شده وجود ندارد.": "لا يوجد مسار متاح لنقطتي الانطلاق والوجهة المحددتين.",
      "برای این دو ایستگاه، مسیر معتبری در داده فعلی ثبت نشده است.": "لا يحتوي مصدر البيانات الحالي على مسار صالح بين هاتين المحطتين.",
      "در حال حاضر ساعت کاری مترو نیست.": "المترو خارج ساعات العمل حالياً.",
      "ایستگاه در مسیر": "محطات الرحلة",
      "تعویض خط": "تبديل الخط",
      "زمان تقریبی": "الوقت التقديري",
      "مسیر حرکت": "خط سير الرحلة",
      "ایستگاه‌های بین راه و محل تعویض خط در این مسیر نمایش داده شده‌اند.": "تظهر هنا محطات الطريق ونقاط تبديل الخطوط.",
      "به مقصد رسیده‌اید": "وصلت إلى وجهتك",
      "اشتراک‌گذاری مسیر": "مشاركة المسار",
      "آماده ارسال": "جاهز للإرسال",
      "فهرست ایستگاه‌های مترو": "دليل محطات المترو",
      "ایستگاه موردنظر را جستجو کنید یا از میان خطوط انتخاب کنید.": "ابحث عن المحطة أو اخترها من الخطوط.",
      "خطوط مترو": "خطوط المترو",
      "هر خط را انتخاب کنید تا ایستگاه‌ها و مسیر حرکت آن واضح‌تر نمایش داده شود.": "اختر خطاً لعرض محطاته واتجاهه بوضوح.",
      "شبکه روزانه شهر": "شبكة المدينة اليومية",
      "تعداد ایستگاه": "عدد المحطات",
      "شاخه فرعی": "فرع",
      "ندارد": "لا يوجد",
      "مسیر اصلی": "المسار الرئيسي",
      "هنوز خطی انتخاب نشده": "لم يُحدد خط بعد",
      "برای مشاهده مسیر و ایستگاه‌های هر خط، یکی از گزینه‌های بالا را انتخاب کنید.": "اختر أحد الخطوط أعلاه لمشاهدة مساره ومحطاته.",
      "نقشه اتوبوس و BRT تهران": "خريطة حافلات وBRT طهران",
      "نقشه متروی تهران": "خريطة مترو طهران",
      "نقشه کامل شبکه متروی تهران، قابل استفاده بدون اینترنت": "خريطة كاملة لمترو طهران متاحة دون اتصال.",
      "تصویر نقشه برای مشاهده آفلاین": "صورة الخريطة متاحة للعرض دون اتصال",
      "این تصویر قدیمی است؛ فهرست خطوط و ایستگاه‌ها وضعیت به‌روزتری دارد.": "هذه الصورة قديمة؛ قائمة الخطوط والمحطات أحدث منها.",
      "تصویر نقشه مترو در دسترس نیست.": "صورة خريطة المترو غير متاحة.",
      "اطلاعات نقشه تعاملی در دسترس نیست.": "بيانات الخريطة التفاعلية غير متاحة.",
      "اگر نقشه بارگذاری نشد، موقعیت ایستگاه را در یکی از سرویس‌های زیر باز کنید.": "إذا لم تظهر الخريطة، افتح موقع المحطة في إحدى الخدمات أدناه.",
      "نمای خیابانی ایستگاه‌ها": "عرض الشوارع للمحطات",
      "نمای OpenStreetMap در حالت آفلاین بارگذاری نمی‌شود. نقشه مترو همچنان در دسترس است.": "لا يُحمّل عرض OpenStreetMap دون اتصال. تظل خريطة المترو متاحة.",
      "برای دیدن موقعیت یک ایستگاه، آن را از فهرست انتخاب کنید.": "اختر محطة من القائمة لرؤية موقعها.",
      "آدرس این ایستگاه ثبت نشده است.": "عنوان هذه المحطة غير متاح.",
      "ایستگاه موردنظر پیدا نشد.": "لم يتم العثور على المحطة المطلوبة.",
      "مکان نزدیک ثبت نشده است.": "لا توجد أماكن قريبة مسجلة.",
      "برای این ایستگاه زمان‌بندی قابل نمایش پیدا نشد.": "لا تتوفر مواعيد قابلة للعرض لهذه المحطة.",
      "در این ایستگاه در دسترس است": "متاح في هذه المحطة",
      "مورد": "عنصر",
      "مسیر": "مسار",
      "حدود": "حوالي",
      "کیلومتر": "كم",
      "نزدیک‌ترین حرکت": "أقرب مغادرة",
      "زمان بعدی نامشخص": "المغادرة التالية غير معروفة",
      "اولین حرکت": "أول مغادرة",
      "آخرین حرکت": "آخر مغادرة",
      "بعدی": "التالي",
      "نامشخص": "غير معروف",
      "راهنمای نصب برنامه": "دليل تثبيت التطبيق",
      "بستن راهنمای نصب": "إغلاق دليل التثبيت",
      "نحوه نصب روی گوشی": "طريقة التثبيت على الهاتف",
      "ایستگاه یاب را به صفحه اصلی گوشی اضافه کنید تا همیشه مانند یک برنامه در دسترس باشد.": "أضف دليل المحطة إلى الشاشة الرئيسية ليبقى متاحاً كتطبيق.",
      "در مرورگر کروم، منوی سه‌نقطه را باز کنید.": "افتح قائمة النقاط الثلاث في Chrome.",
      "گزینه «افزودن به صفحه اصلی» یا «نصب برنامه» را انتخاب کنید.": "اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».",
      "ایستگاه یاب را نصب کنید تا از صفحه اصلی گوشی باز شود.": "ثبّت دليل المحطة لفتحه من الشاشة الرئيسية لهاتفك.",
      "تغییرات نسخه ۲.۱.۰": "تحديثات الإصدار 2.1.0",
      "اضافه شدن فیلتر خطوط هنگام انتخاب مبدا و مقصد": "إضافة تصفية الخطوط عند اختيار نقطة الانطلاق والوجهة",
      "امکان تعیین مسیر های مورد علاقه، خانه و محل کار": "إضافة اختيار المفضلات والمنزل والعمل",
      "رفع و بهبود موارد ظاهری ایستگاه یاب": "تحسين مظهر دليل المحطة وإصلاح مشكلاته",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "تحسين الأداء في الخلفية",
      "بهبود قابلیت های Accessibility": "تحسين ميزات إمكانية الوصول",
      "رفع مشکل لینک اشتراک گذاری مسیر": "إصلاح مشكلة رابط مشاركة المسار",
      "افزودن باگ های بیشتر برای رفع کردن!": "إضافة مزيد من الأخطاء لإصلاحها!",
      "تغییرات نسخه ۲.۳.۰": "تحديثات الإصدار 2.3.0",
      "تغییر و بهبود دیزاین وب اپلیکیشن": "تحديث وتحسين تصميم تطبيق الويب",
      "حذف قابلیت های Accessibility": "إزالة ميزات إمكانية الوصول",
      "رفع مشکل اشتراک گذاری مسیر با لینک": "إصلاح مشكلة مشاركة المسار عبر الرابط",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "تحسين أداء دليل المحطة في الخلفية",
      "افزودن باگ های بیشتر برای رفع کردن!": "إضافة مزيد من الأخطاء لإصلاحها!",
      "متوجه شدم!": "فهمت",
    },
    en: {
      "بارگذاری داده‌ها انجام نشد": "Data could not be loaded",
      "برای استفاده از ایستگاه یاب لازم است فایل‌های داده یک‌بار کامل بارگذاری شوند.": "Istgahyab needs its data files to finish loading once before use.",
      "لوگوی ایستگاه یاب": "Istgahyab logo",
      "انتخاب مبدا": "Select origin",
      "انتخاب مقصد": "Select destination",
      "انتخاب محدوده مبدا": "Select origin area",
      "انتخاب محدوده مقصد": "Select destination area",
      "انتخاب ایستگاه خانه": "Select home station",
      "انتخاب ایستگاه محل کار": "Select work station",
      "انتخاب ایستگاه روی نقشه": "Select a station on the map",
      "در حال آماده‌سازی ایستگاه یاب": "Preparing Istgahyab",
      "در حال بارگذاری صفحه": "Loading page",
      "ایستگاه تعویض خط": "Interchange station",
      "ایستگاه مترو": "Metro station",
      "اتصال ثبت‌شده": "recorded connections",
      "بلد": "Balad",
      "نشان": "Neshan",
      "گوگل مپس": "Google Maps",
      "خانه": "Home",
      "محل کار": "Work",
      "علاقه‌مندی": "Favorite",
      "ایستگاه‌های ذخیره‌شده": "Saved stations",
      "دسترسی مترو و BRT": "Metro and BRT access",
      "دسترسی BRT": "BRT access",
      "دسترسی مترو": "Metro access",
      "دسترسی سریع": "Quick access",
      "جستجوی سریع": "Quick search",
      "نمای کامل خطوط": "Full line view",
      "ایستگاه نزدیک من": "Nearest station",
      "بر اساس موقعیت": "Based on your location",
      "پوسته و نصب": "Theme and installation",
      "مرور خطوط": "Browse lines",
      "نمای کلی": "Overview",
      "ایستگاه‌های اخیر": "Recent stations",
      "مسیرت را سریع پیدا کن": "Find your route quickly",
      "مبدا و مقصد را انتخاب کنید تا مسیر حرکت بین ایستگاه‌ها مرحله‌به‌مرحله نمایش داده شود.": "Select an origin and destination to see the journey step by step.",
      "پیدا کردن مسیر": "Find route",
      "نمایش نقشه": "View map",
      "انتخاب نزدیک‌ترین ایستگاه برای مبدا": "Choose the nearest station as origin",
      "انتخاب نزدیک‌ترین ایستگاه برای مقصد": "Choose the nearest station as destination",
      "برای دیدن جزئیات حرکت، دکمه «نمایش مسیر» را انتخاب کنید.": "Select Show route to see journey details.",
      "مسیر خاصی برای مبدا و مقصد مشخص شده وجود ندارد.": "No route is available for the selected origin and destination.",
      "برای این دو ایستگاه، مسیر معتبری در داده فعلی ثبت نشده است.": "The current data has no valid route between these stations.",
      "در حال حاضر ساعت کاری مترو نیست.": "The metro is currently outside operating hours.",
      "ایستگاه در مسیر": "Stops on route",
      "تعویض خط": "Line changes",
      "زمان تقریبی": "Estimated time",
      "مسیر حرکت": "Journey",
      "ایستگاه‌های بین راه و محل تعویض خط در این مسیر نمایش داده شده‌اند.": "Intermediate stations and transfers are shown here.",
      "به مقصد رسیده‌اید": "You have arrived",
      "اشتراک‌گذاری مسیر": "Share route",
      "آماده ارسال": "Ready to send",
      "فهرست ایستگاه‌های مترو": "Metro station directory",
      "ایستگاه موردنظر را جستجو کنید یا از میان خطوط انتخاب کنید.": "Search for a station or choose one from a line.",
      "خطوط مترو": "Metro lines",
      "هر خط را انتخاب کنید تا ایستگاه‌ها و مسیر حرکت آن واضح‌تر نمایش داده شود.": "Choose a line to see its stations and direction more clearly.",
      "شبکه روزانه شهر": "Daily city network",
      "تعداد ایستگاه": "Station count",
      "شاخه فرعی": "Branch",
      "ندارد": "None",
      "مسیر اصلی": "Main route",
      "هنوز خطی انتخاب نشده": "No line selected yet",
      "برای مشاهده مسیر و ایستگاه‌های هر خط، یکی از گزینه‌های بالا را انتخاب کنید.": "Choose a line above to view its route and stations.",
      "نقشه اتوبوس و BRT تهران": "Tehran bus and BRT map",
      "نقشه متروی تهران": "Tehran metro map",
      "نقشه کامل شبکه متروی تهران، قابل استفاده بدون اینترنت": "The complete Tehran metro map, available offline.",
      "تصویر نقشه برای مشاهده آفلاین": "Map image available for offline viewing",
      "این تصویر قدیمی است؛ فهرست خطوط و ایستگاه‌ها وضعیت به‌روزتری دارد.": "This image is outdated; the lines and stations list is more current.",
      "تصویر نقشه مترو در دسترس نیست.": "The metro map image is unavailable.",
      "اطلاعات نقشه تعاملی در دسترس نیست.": "Interactive map data is unavailable.",
      "اگر نقشه بارگذاری نشد، موقعیت ایستگاه را در یکی از سرویس‌های زیر باز کنید.": "If the map does not load, open the station location in one of the services below.",
      "نمای خیابانی ایستگاه‌ها": "Station street view",
      "نمای OpenStreetMap در حالت آفلاین بارگذاری نمی‌شود. نقشه مترو همچنان در دسترس است.": "OpenStreetMap is not loaded offline. The metro map remains available.",
      "برای دیدن موقعیت یک ایستگاه، آن را از فهرست انتخاب کنید.": "Choose a station from the list to see its location.",
      "آدرس این ایستگاه ثبت نشده است.": "No address is available for this station.",
      "ایستگاه موردنظر پیدا نشد.": "The requested station was not found.",
      "مکان نزدیک ثبت نشده است.": "No nearby places are listed.",
      "برای این ایستگاه زمان‌بندی قابل نمایش پیدا نشد.": "No displayable schedule was found for this station.",
      "در این ایستگاه در دسترس است": "Available at this station",
      "مورد": "items",
      "مسیر": "route",
      "حدود": "About",
      "کیلومتر": "km",
      "نزدیک‌ترین حرکت": "Next departure",
      "زمان بعدی نامشخص": "Next departure unknown",
      "اولین حرکت": "First departure",
      "آخرین حرکت": "Last departure",
      "بعدی": "Next",
      "نامشخص": "Unknown",
      "راهنمای نصب برنامه": "App installation guide",
      "بستن راهنمای نصب": "Close installation guide",
      "نحوه نصب روی گوشی": "Install on your phone",
      "ایستگاه یاب را به صفحه اصلی گوشی اضافه کنید تا همیشه مانند یک برنامه در دسترس باشد.": "Add Istgahyab to your home screen to keep it available like an app.",
      "در مرورگر کروم، منوی سه‌نقطه را باز کنید.": "Open Chrome’s three-dot menu.",
      "گزینه «افزودن به صفحه اصلی» یا «نصب برنامه» را انتخاب کنید.": "Choose Add to Home screen or Install app.",
      "ایستگاه یاب را نصب کنید تا از صفحه اصلی گوشی باز شود.": "Install Istgahyab to open it from your phone's home screen.",
      "تغییرات نسخه ۲.۱.۰": "What’s new in version 2.1.0",
      "اضافه شدن فیلتر خطوط هنگام انتخاب مبدا و مقصد": "Line filters when choosing an origin and destination",
      "امکان تعیین مسیر های مورد علاقه، خانه و محل کار": "Favorite routes, home, and work station shortcuts",
      "رفع و بهبود موارد ظاهری ایستگاه یاب": "Visual fixes and refinements across Istgahyab",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "Improved background performance",
      "بهبود قابلیت های Accessibility": "Improved accessibility features",
      "رفع مشکل لینک اشتراک گذاری مسیر": "Fixed the route-sharing link",
      "افزودن باگ های بیشتر برای رفع کردن!": "Added more bugs to fix!",
      "تغییرات نسخه ۲.۳.۰": "What’s new in version 2.3.0",
      "تغییر و بهبود دیزاین وب اپلیکیشن": "Redesigned and refined the web app",
      "حذف قابلیت های Accessibility": "Removed accessibility features",
      "رفع مشکل اشتراک گذاری مسیر با لینک": "Fixed route sharing by link",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "Improved Istgahyab background performance",
      "افزودن باگ های بیشتر برای رفع کردن!": "Added more bugs to fix!",
      "متوجه شدم!": "Got it",
    },
    tr: {
      "بارگذاری داده‌ها انجام نشد": "Veriler yüklenemedi",
      "برای استفاده از ایستگاه یاب لازم است فایل‌های داده یک‌بار کامل بارگذاری شوند.": "İstasyon Bul'u kullanmak için veri dosyalarının bir kez tamamen yüklenmesi gerekir.",
      "لوگوی ایستگاه یاب": "İstasyon Bul logosu",
      "انتخاب مبدا": "Başlangıcı seç",
      "انتخاب مقصد": "Varışı seç",
      "انتخاب محدوده مبدا": "Başlangıç bölgesini seç",
      "انتخاب محدوده مقصد": "Varış bölgesini seç",
      "انتخاب ایستگاه خانه": "Ev istasyonunu seç",
      "انتخاب ایستگاه محل کار": "İş istasyonunu seç",
      "انتخاب ایستگاه روی نقشه": "Haritada istasyon seç",
      "در حال آماده‌سازی ایستگاه یاب": "İstasyon Bul hazırlanıyor",
      "در حال بارگذاری صفحه": "Sayfa yükleniyor",
      "ایستگاه تعویض خط": "Aktarma istasyonu",
      "ایستگاه مترو": "Metro istasyonu",
      "اتصال ثبت‌شده": "kayıtlı bağlantı",
      "بلد": "Balad",
      "نشان": "Neshan",
      "گوگل مپس": "Google Maps",
      "خانه": "Ev",
      "محل کار": "İş",
      "علاقه‌مندی": "Favori",
      "ایستگاه‌های ذخیره‌شده": "Kaydedilen istasyonlar",
      "دسترسی مترو و BRT": "Metro ve BRT erişimi",
      "دسترسی BRT": "BRT erişimi",
      "دسترسی مترو": "Metro erişimi",
      "دسترسی سریع": "Hızlı erişim",
      "جستجوی سریع": "Hızlı arama",
      "نمای کامل خطوط": "Tam hat görünümü",
      "ایستگاه نزدیک من": "En yakın istasyon",
      "بر اساس موقعیت": "Konumunuza göre",
      "پوسته و نصب": "Tema ve yükleme",
      "مرور خطوط": "Hatları incele",
      "نمای کلی": "Genel bakış",
      "ایستگاه‌های اخیر": "Son istasyonlar",
      "مسیرت را سریع پیدا کن": "Rotanı hızlıca bul",
      "مبدا و مقصد را انتخاب کنید تا مسیر حرکت بین ایستگاه‌ها مرحله‌به‌مرحله نمایش داده شود.": "Yolculuğu adım adım görmek için başlangıç ve varışı seçin.",
      "پیدا کردن مسیر": "Rota bul",
      "نمایش نقشه": "Haritayı görüntüle",
      "انتخاب نزدیک‌ترین ایستگاه برای مبدا": "En yakın istasyonu başlangıç olarak seç",
      "انتخاب نزدیک‌ترین ایستگاه برای مقصد": "En yakın istasyonu varış olarak seç",
      "برای دیدن جزئیات حرکت، دکمه «نمایش مسیر» را انتخاب کنید.": "Yolculuk ayrıntılarını görmek için Rotayı göster seçeneğini kullanın.",
      "مسیر خاصی برای مبدا و مقصد مشخص شده وجود ندارد.": "Seçilen başlangıç ve varış için uygun rota yok.",
      "برای این دو ایستگاه، مسیر معتبری در داده فعلی ثبت نشده است.": "Mevcut veride bu iki istasyon arasında geçerli rota yok.",
      "در حال حاضر ساعت کاری مترو نیست.": "Metro şu anda çalışma saatleri dışında.",
      "ایستگاه در مسیر": "Rotadaki duraklar",
      "تعویض خط": "Hat değişimi",
      "زمان تقریبی": "Tahmini süre",
      "مسیر حرکت": "Yolculuk",
      "ایستگاه‌های بین راه و محل تعویض خط در این مسیر نمایش داده شده‌اند.": "Ara istasyonlar ve aktarmalar burada gösterilir.",
      "به مقصد رسیده‌اید": "Varış noktasına ulaştınız",
      "اشتراک‌گذاری مسیر": "Rotayı paylaş",
      "آماده ارسال": "Göndermeye hazır",
      "فهرست ایستگاه‌های مترو": "Metro istasyonları listesi",
      "ایستگاه موردنظر را جستجو کنید یا از میان خطوط انتخاب کنید.": "Bir istasyon arayın veya hatlardan seçin.",
      "خطوط مترو": "Metro hatları",
      "هر خط را انتخاب کنید تا ایستگاه‌ها و مسیر حرکت آن واضح‌تر نمایش داده شود.": "İstasyonlarını ve yönünü görmek için bir hat seçin.",
      "شبکه روزانه شهر": "Günlük şehir ağı",
      "تعداد ایستگاه": "İstasyon sayısı",
      "شاخه فرعی": "Dal",
      "ندارد": "Yok",
      "مسیر اصلی": "Ana rota",
      "هنوز خطی انتخاب نشده": "Henüz hat seçilmedi",
      "برای مشاهده مسیر و ایستگاه‌های هر خط، یکی از گزینه‌های بالا را انتخاب کنید.": "Güzergâhı ve istasyonları görmek için yukarıdan bir hat seçin.",
      "نقشه اتوبوس و BRT تهران": "Tahran otobüs ve BRT haritası",
      "نقشه متروی تهران": "Tahran metro haritası",
      "نقشه کامل شبکه متروی تهران، قابل استفاده بدون اینترنت": "Çevrim dışı kullanılabilen tam Tahran metro haritası.",
      "تصویر نقشه برای مشاهده آفلاین": "Harita görseli çevrim dışı görüntülenebilir",
      "این تصویر قدیمی است؛ فهرست خطوط و ایستگاه‌ها وضعیت به‌روزتری دارد.": "Bu görsel eskidir; hat ve istasyon listesi daha günceldir.",
      "تصویر نقشه مترو در دسترس نیست.": "Metro haritası görseli mevcut değil.",
      "اطلاعات نقشه تعاملی در دسترس نیست.": "Etkileşimli harita verisi kullanılamıyor.",
      "اگر نقشه بارگذاری نشد، موقعیت ایستگاه را در یکی از سرویس‌های زیر باز کنید.": "Harita yüklenmezse istasyonun konumunu aşağıdaki hizmetlerden birinde açın.",
      "نمای خیابانی ایستگاه‌ها": "İstasyon sokak görünümü",
      "نمای OpenStreetMap در حالت آفلاین بارگذاری نمی‌شود. نقشه مترو همچنان در دسترس است.": "OpenStreetMap çevrim dışıyken yüklenmez. Metro haritası kullanılabilir.",
      "برای دیدن موقعیت یک ایستگاه، آن را از فهرست انتخاب کنید.": "Konumunu görmek için listeden bir istasyon seçin.",
      "آدرس این ایستگاه ثبت نشده است.": "Bu istasyon için adres mevcut değil.",
      "ایستگاه موردنظر پیدا نشد.": "İstenen istasyon bulunamadı.",
      "مکان نزدیک ثبت نشده است.": "Yakındaki yerler listelenmemiş.",
      "برای این ایستگاه زمان‌بندی قابل نمایش پیدا نشد.": "Bu istasyon için görüntülenebilir saat bulunamadı.",
      "در این ایستگاه در دسترس است": "Bu istasyonda mevcut",
      "مورد": "öğe",
      "مسیر": "rota",
      "حدود": "Yaklaşık",
      "کیلومتر": "km",
      "نزدیک‌ترین حرکت": "Sonraki sefer",
      "زمان بعدی نامشخص": "Sonraki sefer bilinmiyor",
      "اولین حرکت": "İlk sefer",
      "آخرین حرکت": "Son sefer",
      "بعدی": "Sonraki",
      "نامشخص": "Bilinmiyor",
      "راهنمای نصب برنامه": "Uygulama yükleme rehberi",
      "بستن راهنمای نصب": "Yükleme rehberini kapat",
      "نحوه نصب روی گوشی": "Telefona yükleme",
      "ایستگاه یاب را به صفحه اصلی گوشی اضافه کنید تا همیشه مانند یک برنامه در دسترس باشد.": "İstasyon Bul'u uygulama gibi erişilebilir tutmak için ana ekranınıza ekleyin.",
      "در مرورگر کروم، منوی سه‌نقطه را باز کنید.": "Chrome'da üç nokta menüsünü açın.",
      "گزینه «افزودن به صفحه اصلی» یا «نصب برنامه» را انتخاب کنید.": "Ana ekrana ekle veya Uygulamayı yükle seçeneğini seçin.",
      "ایستگاه یاب را نصب کنید تا از صفحه اصلی گوشی باز شود.": "İstasyon Bul'u telefonunuzun ana ekranından açmak için yükleyin.",
      "تغییرات نسخه ۲.۱.۰": "2.1.0 sürümündeki yenilikler",
      "اضافه شدن فیلتر خطوط هنگام انتخاب مبدا و مقصد": "Başlangıç ve varış seçerken hat filtreleri eklendi",
      "امکان تعیین مسیر های مورد علاقه، خانه و محل کار": "Favori rotalar, ev ve iş istasyonu kısayolları eklendi",
      "رفع و بهبود موارد ظاهری ایستگاه یاب": "İstasyon Bul genelinde görsel iyileştirmeler yapıldı",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "Arka plan performansı iyileştirildi",
      "بهبود قابلیت های Accessibility": "Erişilebilirlik özellikleri iyileştirildi",
      "رفع مشکل لینک اشتراک گذاری مسیر": "Rota paylaşım bağlantısı sorunu giderildi",
      "افزودن باگ های بیشتر برای رفع کردن!": "Düzeltilecek daha fazla hata eklendi!",
      "تغییرات نسخه ۲.۳.۰": "2.3.0 sürümündeki yenilikler",
      "تغییر و بهبود دیزاین وب اپلیکیشن": "Web uygulamasının tasarımı yenilendi ve iyileştirildi",
      "حذف قابلیت های Accessibility": "Erişilebilirlik özellikleri kaldırıldı",
      "رفع مشکل اشتراک گذاری مسیر با لینک": "Bağlantıyla rota paylaşımı sorunu giderildi",
      "بهبود عملکرد پس زمینه ایستگاه یاب": "İstasyon Bul arka plan performansı iyileştirildi",
      "افزودن باگ های بیشتر برای رفع کردن!": "Düzeltilecek daha fazla hata eklendi!",
      "متوجه شدم!": "Anladım",
    },
  };
  Object.entries(supplementalSourceTranslations).forEach(([locale, catalog]) => Object.assign(sourceTranslations[locale], catalog));

  const release310 = {
    ar: ["تحديثات الإصدار 3.1.0", "إضافة بيانات الحافلات العادية والسريعة في طهران", "تحسين اختيار المحطات وعرض المسارات وتبديل الخطوط", "تحسين تحميل التطبيق والعمل دون اتصال", "تعزيز إعدادات الأمان وتحديث وثائق المشروع"],
    en: ["What’s new in version 3.1.0", "Added Tehran regular bus and BRT data", "Improved station selection, routes and transfers", "Improved application loading and offline use", "Strengthened security settings and expanded project documentation"],
    tr: ["3.1.0 sürümündeki yenilikler", "Tahran otobüs ve BRT verileri eklendi", "İstasyon seçimi, rotalar ve aktarmalar iyileştirildi", "Uygulama yükleme ve çevrimdışı kullanım iyileştirildi", "Güvenlik ayarları ve proje belgeleri geliştirildi"],
  };
  const releaseKeys310 = ["تغییرات نسخه ۳.۱.۰", "افزودن اطلاعات اتوبوس عادی و BRT تهران", "بهبود انتخاب ایستگاه و نمایش مسیر و تعویض خط", "بهبود بارگذاری برنامه و استفاده آفلاین", "تقویت تنظیمات امنیتی و تکمیل راهنماهای پروژه"];
  Object.entries(release310).forEach(([locale, values]) => {
    releaseKeys310.forEach((key, index) => { sourceTranslations[locale][key] = values[index]; });
  });

  Object.assign(sourceTranslations.ar, {
    "تغییرات نسخه ۳.۰.۰": "تحديثات الإصدار 3.0.0",
    "بهبود و اصلاح و رفع مشکلات بنیادی": "تحسين الجوانب الأساسية وإصلاح مشكلاتها",
    "اعمال و اصلاح فنی و عملکردی پروژه": "تطبيق تحسينات وإصلاحات تقنية وتحسين الأداء",
    "اعمال پیشنهادات و انتقادات کاربران!": "الأخذ باقتراحات المستخدمين وملاحظاتهم!",
    "تغییرات نسخه ۲.۴.۱": "تحديثات الإصدار 2.4.1",
    "بهبود عملکرد مسیریابی ایستگاه یاب": "تحسين أداء التخطيط للمسارات في دليل المحطة",
    "بهبود عملکرد جستجوی ایستگاه ها": "تحسين أداء البحث عن المحطات",
    "رفع و اصلاح برخی موارد ظاهری": "إصلاح وتحسين بعض التفاصيل المرئية",
    "بهبود های جزئی دسترسی پذیری": "تحسينات طفيفة على إمكانية الوصول",
  });
  Object.assign(sourceTranslations.en, {
    "تغییرات نسخه ۳.۰.۰": "What’s new in version 3.0.0",
    "بهبود و اصلاح و رفع مشکلات بنیادی": "Improved and fixed core issues",
    "اعمال و اصلاح فنی و عملکردی پروژه": "Applied technical and performance improvements",
    "اعمال پیشنهادات و انتقادات کاربران!": "Addressed user suggestions and feedback!",
    "تغییرات نسخه ۲.۴.۱": "What’s new in version 2.4.1",
    "بهبود عملکرد مسیریابی ایستگاه یاب": "Improved Istgahyab route planning performance",
    "بهبود عملکرد جستجوی ایستگاه ها": "Improved station search performance",
    "رفع و اصلاح برخی موارد ظاهری": "Fixed and refined several visual details",
    "بهبود های جزئی دسترسی پذیری": "Minor accessibility improvements",
  });
  Object.assign(sourceTranslations.tr, {
    "تغییرات نسخه ۳.۰.۰": "3.0.0 sürümündeki yenilikler",
    "بهبود و اصلاح و رفع مشکلات بنیادی": "Temel sorunlar giderildi ve iyileştirmeler yapıldı",
    "اعمال و اصلاح فنی و عملکردی پروژه": "Teknik ve performans iyileştirmeleri uygulandı",
    "اعمال پیشنهادات و انتقادات کاربران!": "Kullanıcı önerileri ve geri bildirimleri değerlendirildi!",
    "تغییرات نسخه ۲.۴.۱": "2.4.1 sürümündeki yenilikler",
    "بهبود عملکرد مسیریابی ایستگاه یاب": "İstasyon Bul rota planlama performansı iyileştirildi",
    "بهبود عملکرد جستجوی ایستگاه ها": "İstasyon arama performansı iyileştirildi",
    "رفع و اصلاح برخی موارد ظاهری": "Bazı görsel ayrıntılar düzeltildi ve iyileştirildi",
    "بهبود های جزئی دسترسی پذیری": "Küçük erişilebilirlik iyileştirmeleri",
  });

  Object.assign(sourceTranslations.ar, {
    "تغییرات نسخه ۲.۶.۰": "تحديثات الإصدار 2.6.0",
    "بهبود و بهینه سازی عملکرد وب اپلیکیشن": "تحسين أداء تطبيق الويب وكفاءته",
    "رفع مشکلات جزئی دسترسی پذیری": "إصلاح مشكلات طفيفة في إمكانية الوصول",
    "اصلاح و بهبود لوکیشن ایستگاه ها": "تصحيح وتحسين مواقع المحطات",
  });
  Object.assign(sourceTranslations.en, {
    "تغییرات نسخه ۲.۶.۰": "What’s new in version 2.6.0",
    "بهبود و بهینه سازی عملکرد وب اپلیکیشن": "Improved and optimized web app performance",
    "رفع مشکلات جزئی دسترسی پذیری": "Fixed minor accessibility issues",
    "اصلاح و بهبود لوکیشن ایستگاه ها": "Corrected and improved station locations",
  });
  Object.assign(sourceTranslations.tr, {
    "تغییرات نسخه ۲.۶.۰": "2.6.0 sürümündeki yenilikler",
    "بهبود و بهینه سازی عملکرد وب اپلیکیشن": "Web uygulaması performansı iyileştirildi ve optimize edildi",
    "رفع مشکلات جزئی دسترسی پذیری": "Küçük erişilebilirlik sorunları giderildi",
    "اصلاح و بهبود لوکیشن ایستگاه ها": "İstasyon konumları düzeltildi ve iyileştirildi",
  });

  Object.assign(sourceTranslations.ar, {
    "تغییرات نسخه ۲.۶.۱": "تحديثات الإصدار 2.6.1",
    "رفع مشکلات جزئی جستجو و مسیریابی": "إصلاح مشكلات طفيفة في البحث والتخطيط للمسارات",
  });
  Object.assign(sourceTranslations.en, {
    "تغییرات نسخه ۲.۶.۱": "What’s new in version 2.6.1",
    "رفع مشکلات جزئی جستجو و مسیریابی": "Fixed minor search and route-planning issues",
  });
  Object.assign(sourceTranslations.tr, {
    "تغییرات نسخه ۲.۶.۱": "2.6.1 sürümündeki yenilikler",
    "رفع مشکلات جزئی جستجو و مسیریابی": "Arama ve rota planlamadaki küçük sorunlar giderildi",
  });

  Object.assign(sourceTranslations.ar, {
    "تغییرات نسخه ۲.۷.۰": "تحديثات الإصدار 2.7.0",
    "بهبود عملکرد وب اپلیکیشن": "تحسين أداء تطبيق الويب",
    "رفع مشکلات فنی و جزئی": "إصلاح المشكلات التقنية البسيطة",
  });
  Object.assign(sourceTranslations.en, {
    "تغییرات نسخه ۲.۷.۰": "What’s new in version 2.7.0",
    "بهبود عملکرد وب اپلیکیشن": "Improved web app performance",
    "رفع مشکلات فنی و جزئی": "Fixed technical and minor issues",
  });
  Object.assign(sourceTranslations.tr, {
    "تغییرات نسخه ۲.۷.۰": "2.7.0 sürümündeki yenilikler",
    "بهبود عملکرد وب اپلیکیشن": "Web uygulaması performansı iyileştirildi",
    "رفع مشکلات فنی و جزئی": "Teknik ve küçük sorunlar giderildi",
  });

  Object.assign(sourceTranslations.ar, {
    "تغییرات نسخه ۳.۰.۰": "تحديثات الإصدار 3.0.0",
    "بهبود و اصلاح عملکرد وب اپلیکیشن": "تحسين أداء تطبيق الويب وإصلاح مشكلاته",
    "بهبود و رفع مشکلات ظاهری پروژه": "تحسين الواجهة وإصلاح مشكلات العرض",
    "بهبود بخش «علاقه مندی ها» در هر شهر": "تحسين قسم المفضلة لكل مدينة",
    "تغییرات نسخه ۲.۸.۰": "تحديثات الإصدار 2.8.0",
    "رفع مشکلات ظاهری و بصری": "إصلاح مشكلات المظهر والعرض",
    "افزودن ایستگاه های جدید به شهر مشهد!": "إضافة محطات جديدة إلى مدينة مشهد!",
  });
  Object.assign(sourceTranslations.en, {
    "تغییرات نسخه ۳.۰.۰": "What’s new in version 3.0.0",
    "بهبود و اصلاح عملکرد وب اپلیکیشن": "Improved web app performance and fixed issues",
    "بهبود و رفع مشکلات ظاهری پروژه": "Improved the interface and fixed visual issues",
    "بهبود بخش «علاقه مندی ها» در هر شهر": "Improved favorites for each city",
    "تغییرات نسخه ۲.۸.۰": "What’s new in version 2.8.0",
    "رفع مشکلات ظاهری و بصری": "Fixed visual and appearance issues",
    "افزودن ایستگاه های جدید به شهر مشهد!": "Added new stations for Mashhad",
  });
  Object.assign(sourceTranslations.tr, {
    "تغییرات نسخه ۳.۰.۰": "3.0.0 sürümündeki yenilikler",
    "بهبود و اصلاح عملکرد وب اپلیکیشن": "Web uygulamasının performansı iyileştirildi ve sorunlar giderildi",
    "بهبود و رفع مشکلات ظاهری پروژه": "Arayüz iyileştirildi ve görsel sorunlar giderildi",
    "بهبود بخش «علاقه مندی ها» در هر شهر": "Her şehir için favoriler bölümü iyileştirildi",
    "تغییرات نسخه ۲.۸.۰": "2.8.0 sürümündeki yenilikler",
    "رفع مشکلات ظاهری و بصری": "Görsel ve arayüz sorunları giderildi",
    "افزودن ایستگاه های جدید به شهر مشهد!": "Meşhed'e yeni istasyonlar eklendi!",
  });

  ["ar", "en", "tr"].forEach((locale) => {
    // Legacy source-only content is kept usable without suggesting that an
    // application feature is restricted to a particular language.
    messages[locale]["common.sourceUnavailable"] = locale === "ar"
      ? "تفاصيل إضافية غير متاحة بهذه اللغة."
      : locale === "tr"
        ? "Ek ayrıntılar bu dilde kullanılamıyor."
        : "Additional details are unavailable in this language.";
  });

  let activeLocale = readStoredLocale();

  function safeStorageGet(key) {
    try { return global.localStorage?.getItem(key) || null; } catch { return null; }
  }

  function safeStorageSet(key, value) {
    try { global.localStorage?.setItem(key, value); return true; } catch { return false; }
  }

  function readStoredLocale() {
    const stored = safeStorageGet(LOCALE_STORAGE_KEY);
    return SUPPORTED_LOCALES[stored] ? stored : null;
  }

  function getLocale() {
    return activeLocale || FALLBACK_LOCALE;
  }

  function getLocaleMeta(locale = getLocale()) {
    return SUPPORTED_LOCALES[locale] || SUPPORTED_LOCALES[FALLBACK_LOCALE];
  }

  function setLocale(locale, { persist = true } = {}) {
    const next = SUPPORTED_LOCALES[locale] ? locale : FALLBACK_LOCALE;
    activeLocale = next;
    if (persist) safeStorageSet(LOCALE_STORAGE_KEY, next);
    const meta = getLocaleMeta(next);
    document.documentElement.lang = meta.tag;
    document.documentElement.dir = meta.dir;
    document.documentElement.dataset.locale = next;
    return next;
  }

  function interpolate(template, values = {}) {
    return String(template).replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] == null ? "" : String(values[key]));
  }

  function t(key, values = {}, locale = getLocale()) {
    const catalog = messages[locale] || messages[FALLBACK_LOCALE];
    const fallback = messages[FALLBACK_LOCALE][key];
    return interpolate(catalog[key] || fallback || key, values);
  }

  function plural(key, count, values = {}, locale = getLocale()) {
    const rule = new Intl.PluralRules(getLocaleMeta(locale).tag).select(Number(count));
    return t(`${key}.${rule}`, { ...values, count: formatNumber(count, locale) }, locale);
  }

  function formatNumber(value, locale = getLocale()) {
    return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : getLocaleMeta(locale).tag).format(Number(value));
  }

  function formatDuration(minutes, locale = getLocale()) {
    const total = Number(minutes);
    if (!Number.isFinite(total)) return t("common.unknown", {}, locale);
    const hours = Math.floor(total / 60);
    const remainder = total % 60;
    if (!hours) return `${formatNumber(remainder, locale)} ${locale === "en" ? "min" : locale === "tr" ? "dk." : locale === "ar" ? "دقيقة" : "دقیقه"}`;
    if (!remainder) return `${formatNumber(hours, locale)} ${locale === "en" ? "hr" : locale === "tr" ? "sa." : locale === "ar" ? "ساعة" : "ساعت"}`;
    const connector = locale === "en" ? " " : locale === "tr" ? " " : locale === "ar" ? " و " : " و ";
    return `${formatNumber(hours, locale)} ${locale === "en" ? "hr" : locale === "tr" ? "sa." : locale === "ar" ? "ساعة" : "ساعت"}${connector}${formatNumber(remainder, locale)} ${locale === "en" ? "min" : locale === "tr" ? "dk." : locale === "ar" ? "دقيقة" : "دقیقه"}`;
  }

  function normalizeSearchText(value) {
    if (value == null) return "";
    return String(value)
      .normalize("NFKC")
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/[ـ]/g, "")
      .replace(/[\u200C\u200D]/g, "")
      .replace(/\u00A0/g, " ")
      .replace(/[آأإٱ]/g, "ا")
      .replace(/[يىئ]/g, "ی")
      .replace(/ك/g, "ک")
      .replace(/[ةۀە]/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ء/g, "")
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/[‘’`´]/g, "'")
      .replace(/[“”]/g, '"')
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Keeps user-entered search text bounded and free of control characters.
   * Station data itself is never mutated; this applies only to live input.
   * @param {unknown} value
   * @returns {string}
   */
  function sanitizeSearchInput(value) {
    if (value == null) return "";
    return String(value)
      .normalize("NFKC")
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/[<>"']/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
  }

  function buildSearchIndex(values) {
    return [...new Set(values.filter(Boolean).map(normalizeSearchText).filter(Boolean))];
  }

  function getNormalizedSearchScore(index, normalizedQuery) {
    if (!normalizedQuery) return 0;
    const queryTokens = normalizedQuery.split(" ").filter(Boolean);
    const values = Array.isArray(index) ? index : [index];
    let bestScore = Number.POSITIVE_INFINITY;

    values.forEach((rawValue, indexPosition) => {
      const value = normalizeSearchText(rawValue);
      if (!value) return;
      const words = value.split(" ");
      const positionBias = indexPosition / 1000;
      let score = Number.POSITIVE_INFINITY;

      if (value === normalizedQuery) score = positionBias;
      else if (value.startsWith(normalizedQuery)) score = 100 + value.length / 10000 + positionBias;
      else {
        const wordStart = words.findIndex((word) => word.startsWith(normalizedQuery));
        if (wordStart >= 0) score = 200 + wordStart + value.length / 10000 + positionBias;
        else if (queryTokens.length > 1 && queryTokens.every((token) => words.some((word) => word.startsWith(token)))) {
          score = 300 + queryTokens.reduce((total, token) => total + words.findIndex((word) => word.startsWith(token)), 0) + value.length / 10000 + positionBias;
        }
      }
      if (!Number.isFinite(score) && value.includes(normalizedQuery)) score = 400 + value.indexOf(normalizedQuery) + positionBias;
      else if (!Number.isFinite(score) && queryTokens.every((token) => value.includes(token))) score = 500 + queryTokens.reduce((total, token) => total + value.indexOf(token), 0) + positionBias;

      bestScore = Math.min(bestScore, score);
    });

    return bestScore;
  }

  function scoreSearch(index, query) {
    return getNormalizedSearchScore(index, normalizeSearchText(query));
  }

  function matchesSearch(index, query) {
    return Number.isFinite(scoreSearch(index, query));
  }

  function rankSearchResults(items, query, getIndex = (item) => item?.searchIndex || []) {
    if (!Array.isArray(items)) return [];
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return [...items];
    return items
      .map((item, originalIndex) => ({ item, originalIndex, score: getNormalizedSearchScore(getIndex(item), normalizedQuery) }))
      .filter((result) => Number.isFinite(result.score))
      .sort((left, right) => left.score - right.score || left.originalIndex - right.originalIndex)
      .map((result) => result.item);
  }

  function resolveLocalizedName(names, stableId, locale = getLocale()) {
    const safeNames = names || {};
    return safeNames[locale] || safeNames.en || safeNames.fa || stableId || "";
  }

  function translateSource(source, locale = getLocale()) {
    const key = sourceKeys[String(source).trim()];
    if (key) return t(key, {}, locale);
    return sourceTranslations[locale]?.[source] || source;
  }

  function containsUntranslatedPersian(source, locale = getLocale()) {
    if (!source || locale === "fa") return false;
    // Arabic intentionally shares most of the Unicode Arabic block with Persian.
    // These characters are specific to Persian and make a reliable leak signal.
    if (locale === "ar") return /[\u067E\u0686\u0698\u06AF\u06A9\u06CC]/.test(source);
    return /[\u0600-\u06FF]/.test(source);
  }

  function translateRenderedSource(source, locale = getLocale()) {
    const translated = translateSource(source, locale);
    if (translated !== source) return translated;
    return containsUntranslatedPersian(source, locale) ? t("common.sourceUnavailable", {}, locale) : source;
  }

  function localizeTree(root, { preserveSourceNames = null } = {}) {
    if (!root || getLocale() === "fa") return;
    root.querySelectorAll?.("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });
    root.querySelectorAll?.("[data-i18n-aria-label]").forEach((element) => {
      element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const parent = node.parentElement;
      if (!parent || ["SCRIPT", "STYLE"].includes(parent.tagName) || parent.closest("[data-preserve-language-name]")) return;
      const raw = node.nodeValue;
      const leading = raw.match(/^\s*/)?.[0] || "";
      const trailing = raw.match(/\s*$/)?.[0] || "";
      const source = raw.trim();
      if (preserveSourceNames?.has(source)) {
        parent.lang = "fa";
        parent.dir = "rtl";
        return;
      }
      const translated = translateRenderedSource(source);
      if (source && translated !== source) node.nodeValue = `${leading}${translated}${trailing}`;
    });
    root.querySelectorAll?.("[placeholder], [aria-label], [title], [alt]").forEach((element) => {
      if (element.hasAttribute("data-i18n-aria-label") || element.hasAttribute("data-preserve-language-name")) return;
      ["placeholder", "aria-label", "title", "alt"].forEach((attribute) => {
        const raw = element.getAttribute(attribute);
        if (!raw) return;
        if (preserveSourceNames?.has(raw)) return;
        if (element.closest("[data-preserve-language-name]")) return;
        const translated = translateRenderedSource(raw);
        if (translated !== raw) element.setAttribute(attribute, translated);
      });
    });
  }

  const arrivalUnknown = {
    fa: "زمان رسیدن به این ایستگاه در برنامه ثبت نشده است.",
    ar: "وقت الوصول إلى هذه المحطة غير متوفر في الجدول.",
    en: "Arrival time at this station is not available in the timetable.",
    tr: "Bu istasyonun varış saati tarifede bulunmuyor.",
  };
  const timeExplanation = {
    fa: "زمان کل شامل انتظار حرکت، سفر و انتظار تعویض خط است.",
    ar: "يشمل الوقت الإجمالي انتظار الانطلاق والسفر وانتظار التبديل.",
    en: "Total time includes waiting for departure, travel and transfer waits.",
    tr: "Toplam süre kalkış beklemesini, yolculuğu ve aktarma beklemelerini içerir.",
  };
  Object.entries(timeExplanation).forEach(([locale, value]) => { messages[locale]["route.timeExplanation"] = value; });
  Object.entries(arrivalUnknown).forEach(([locale, value]) => { messages[locale]["route.arrivalUnknown"] = value; });

  const api = { LOCALE_STORAGE_KEY, FALLBACK_LOCALE, SUPPORTED_LOCALES, messages, readStoredLocale, getLocale, getLocaleMeta, setLocale, t, plural, formatNumber, formatDuration, sanitizeSearchInput, normalizeSearchText, buildSearchIndex, scoreSearch, matchesSearch, rankSearchResults, resolveLocalizedName, translateSource, localizeTree };
  global.ISTGAHYAB_I18N = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
