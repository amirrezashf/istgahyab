/* Shared immutable application configuration and resilient browser storage. */
(function registerIstgahyabRuntime(root) {
  const tehranLineConfig = {
    1: { color: "#e0001f", darkColor: "#ff6d73", name: "خط ۱", endpoints: ["Tajrish", "Kahrizak"], endpointsFa: ["تجریش", "کهریزک"], branchPoint: "Shahed - BagherShahr", branchPointFa: "شاهد - باقرشهر", branchEndpoint: "Shahr-e Parand", branchEndpointFa: "شهر پرند" },
    2: { color: "#2563eb", darkColor: "#73a2ff", name: "خط ۲", endpoints: ["Farhangsara", "Tehran (Sadeghiyeh)"], endpointsFa: ["فرهنگسرا", "صادقیه"] },
    3: { color: "#0ea5e9", darkColor: "#52d1ff", name: "خط ۳", endpoints: ["Qa'em", "Azadegan"], endpointsFa: ["قائم", "آزادگان"] },
    4: { color: "#f4c20d", darkColor: "#ffd45c", name: "خط ۴", endpoints: ["Shahid Kolahdooz", "Allameh Jafari"], endpointsFa: ["کلاهدوز", "علامه جعفری"], branchPoint: "Bimeh", branchPointFa: "بیمه", branchEndpoint: "Mehrabad Airport Terminal 4&6", branchEndpointFa: "ترمینال ۴ و ۶ فرودگاه مهرآباد" },
    5: { color: "#16a34a", darkColor: "#55d17f", name: "خط ۵", endpoints: ["Tehran (Sadeghiyeh)", "Golshahr"], endpointsFa: ["صادقیه", "گلشهر"], branchPoint: "Golshahr", branchPointFa: "گلشهر", branchEndpoint: "Shahid Sepahbod Qasem Soleimani", branchEndpointFa: "شهید سپهبد قاسم سلیمانی" },
    6: { color: "#ef4e7b", darkColor: "#ff8fb4", name: "خط ۶", endpoints: ["Haram-e Hazrat-e Abdol Azim", "Kouhsar"], endpointsFa: ["حرم عبدالعظیم", "کوهسار"] },
    7: { color: "#8b5cf6", darkColor: "#baa0ff", name: "خط ۷", endpoints: ["Varzeshgah-e Takhti", "Meydan-e Ketab"], endpointsFa: ["ورزشگاه تختی", "میدان کتاب"] },
  };

  const CITY_STORAGE_KEY = "istgahyab-city";
  const CITY_CONFIG = {
    tehran: { name: "تهران و کرج", shortName: "تهران", names: { fa: "تهران و کرج", ar: "طهران و كرج", en: "Tehran and Karaj", tr: "Tahran ve Karaj" }, hasMap: true, mapSrc: "./data/map.png" },
    esfahan: { name: "اصفهان", shortName: "اصفهان", names: { fa: "اصفهان", ar: "أصفهان", en: "Isfahan", tr: "İsfahan" }, hasMap: true, mapSrc: "./assets/images/optimized/esfahan-metro-map.webp" },
    shiraz: { name: "شیراز", shortName: "شیراز", names: { fa: "شیراز", ar: "شيراز", en: "Shiraz", tr: "Şiraz" }, hasMap: true, mapSrc: "./assets/images/optimized/shiraz-metro-map.webp" },
    mashhad: { name: "مشهد", shortName: "مشهد", names: { fa: "مشهد", ar: "مشهد", en: "Mashhad", tr: "Meşhed" }, hasMap: false },
    tabriz: { name: "تبریز", shortName: "تبریز", names: { fa: "تبریز", ar: "تبريز", en: "Tabriz", tr: "Tebriz" }, hasMap: false },
    tehran_bus: { name: "اتوبوس و BRT تهران", shortName: "BRT تهران", names: { fa: "اتوبوس و BRT تهران", ar: "حافلات و BRT طهران", en: "Tehran bus and BRT", tr: "Tahran otobüs ve BRT" }, hasMap: false, transport: "bus" },
  };
  const CITY_COORDINATE_BOUNDS = {
    tehran: { lat: [35.4, 36.2], lon: [50.7, 52.2] }, tehran_bus: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
    esfahan: { lat: [32.3, 33], lon: [51.2, 52.1] }, mashhad: { lat: [35.4, 36.6], lon: [58.6, 60.4] },
    shiraz: { lat: [29.2, 30], lon: [52.2, 53.1] }, tabriz: { lat: [37.7, 38.6], lon: [45.8, 46.9] },
  };
  const scheduleTypeLabels = { 0: "شنبه تا چهارشنبه", 1: "پنجشنبه", 2: "جمعه", 3: "همه روزه", 4: "شنبه تا پنجشنبه", 5: "جمعه و تعطیل" };
  const facilityLabels = {
    wc: "سرویس بهداشتی", coffeeShop: "کافی‌شاپ", groceryStore: "فروشگاه", fastFood: "فست‌فود", atm: "خودپرداز",
    bicycleParking: "پارکینگ دوچرخه", waterCooler: "آب‌سردکن", prayerRoom: "نمازخانه", freeWifi: "وای‌فای",
    elevator: "آسانسور", cleanFood: "بوفه", metroPolice: "پلیس مترو", blindPath: "مسیر نابینایان",
    fireSuppressionSystem: "سامانه اطفای حریق", fireExtinguisher: "کپسول آتش‌نشانی",
    creditTicketSales: "فروش و شارژ بلیت", waitingChair: "صندلی انتظار", camera: "دوربین نظارتی",
    trashCan: "سطل زباله", smoking: "فضای استعمال دخانیات", petsAllowed: "امکان ورود حیوانات خانگی",
  };

  function safeStorageGet(key) {
    try { return root.localStorage?.getItem(key) ?? null; } catch { return null; }
  }
  function safeStorageSet(key, value) {
    try { root.localStorage?.setItem(key, String(value)); return true; } catch { return false; }
  }
  function safeStorageRemove(key) {
    try { root.localStorage?.removeItem(key); return true; } catch { return false; }
  }

  const SMART_ROUTE_AREA_OPTIONS = [
    { id: "tajrish", label: "تجریش و شمیران", metro: "Tajrish" }, { id: "vanak", label: "ونک، میرداماد و ملاصدرا", bus: "Mollasadra", nearestMetro: "Mirdamad" },
    { id: "narmak", label: "نارمک، هفت‌حوض و فدک", metro: "Fadak" }, { id: "tehranpars", label: "تهرانپارس و شرق تهران", metro: "Tehranpars", bus: "Chaharrah-e Tehranpars" },
    { id: "central", label: "فردوسی و مرکز تهران", metro: "Ferdowsi", bus: "Ferdowsi" }, { id: "valiasr", label: "ولیعصر، دانشگاه و تئاترشهر", metro: "Meydan-e Hazrat Vali Asr", bus: "Chaharah-e Vali asr" },
    { id: "enghelab", label: "انقلاب و کارگر", metro: "Meydan-e Enghelab-e Eslami", bus: "Meydan-e Enghelab" }, { id: "beheshti", label: "شهید بهشتی و سهروردی", metro: "Shahid Beheshti" },
    { id: "azadi", label: "آزادی و استاد معین", metro: "Meydan-e Azadi", bus: "Azadi" }, { id: "ekbatan", label: "اکباتان و شهرک غرب", metro: "Shahrak-e Ekbatan" },
    { id: "sadeghieh", label: "صادقیه و غرب تهران", metro: "Tehran (Sadeghiyeh)" }, { id: "tohid", label: "توحید و نواب", metro: "Towhid", bus: "Tohid" },
    { id: "naziyabad", label: "نازی‌آباد و پایانه جنوب", metro: "Payaneh Jonoub(Jonoub Terminal)", bus: "Terminal-e Jonoob" }, { id: "shahre-rey", label: "شهرری و جنوب‌شرق تهران", metro: "Shahr-e Rey" },
    { id: "kahrizak", label: "کهریزک و حرم مطهر", metro: "Kahrizak" },
  ];

  root.ISTGAHYAB_APP_RUNTIME = Object.freeze({
    tehranLineConfig, CITY_STORAGE_KEY, CITY_CONFIG, CITY_COORDINATE_BOUNDS, scheduleTypeLabels, facilityLabels,
    APP_NAME: "ایستگاه یاب", APP_DOMAIN: "istgahyab.ir", APP_VERSION: "3.0.0", ROUTE_STOP_BUFFER_MINUTES: 0.5,
    ROUTE_TRANSFER_BUFFER_MINUTES: 1, RELEASE_NOTES_READY: true, APP_PAGES: new Set(["home", "route", "smart-route", "stations", "lines", "map", "more"]),
    SMART_ROUTING_ENABLED: false, SUPPORT_URL: "https://github.com/amirrezashf/istgahyab/issues/new", LOADER_MIN_DURATION: 800,
    THEME_STORAGE_KEY: "istgahyab-theme", RECENTS_STORAGE_KEY: "istgahyab-recents", ROUTE_HISTORY_STORAGE_KEY: "istgahyab-route-history",
    ROUTE_ACCURACY_STORAGE_KEY: "istgahyab-route-accuracy-v1", ROUTE_PREFERENCE_STORAGE_KEY: "istgahyab-route-preference-v1",
    FAVORITE_STATIONS_STORAGE_KEY: "istgahyab-favorite-stations", HOME_STATION_STORAGE_KEY: "istgahyab-home-station",
    WORK_STATION_STORAGE_KEY: "istgahyab-work-station", RELEASE_STORAGE_KEY: "istgahyab-seen-release",
    SMART_ROUTE_AREA_OPTIONS, safeStorageGet, safeStorageSet, safeStorageRemove,
  });
}(typeof window === "undefined" ? globalThis : window));
