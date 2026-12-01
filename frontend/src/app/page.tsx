"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import "./eviko-premium.css";

type Lang = "uz" | "ru" | "en";

interface TranslationDict {
  navHome: string;
  navPos: string;
  navServices: string;
  navProducts: string;
  navAbout: string;
  navContact: string;
  navPortal: string;
  demo: string;
  eyebrow: string;
  heroTitle: string;
  heroText: string;
  heroCta: string;
  explore: string;
  proof: string;
  chipSales: string;
  chipSalesSub: string;
  online: string;
  overview: string;
  todaySales: string;
  today: string;
  orders: string;
  avgCheck: string;
  activeTables: string;
  live: string;
  botOnline: string;
  newOrder: string;
  orderDetail: string;
  accepted: string;
  chipBot: string;
  chipBotSub: string;
  trust1: string;
  trust1s: string;
  trust2: string;
  trust2s: string;
  trust3: string;
  trust3s: string;
  trust4: string;
  trust4s: string;
  trust5: string;
  trust5s: string;
  // Dedicated Restaurant Automation (POS) section
  kickerPos: string;
  posTitle: string;
  posIntro: string;
  posM1Title: string;
  posM1Desc: string;
  posM1F1: string;
  posM1F2: string;
  posM1F3: string;
  posM1Badge: string;
  posM2Title: string;
  posM2Desc: string;
  posM2F1: string;
  posM2F2: string;
  posM2F3: string;
  posM2Badge: string;
  posM3Title: string;
  posM3Desc: string;
  posM3F1: string;
  posM3F2: string;
  posM3F3: string;
  posM3Badge: string;
  posM4Title: string;
  posM4Desc: string;
  posM4F1: string;
  posM4F2: string;
  posM4F3: string;
  posM4Badge: string;
  posM5Title: string;
  posM5Desc: string;
  posM5F1: string;
  posM5F2: string;
  posM5F3: string;
  posM5Badge: string;
  posM6Title: string;
  posM6Desc: string;
  posM6F1: string;
  posM6F2: string;
  posM6F3: string;
  posM6Badge: string;
  // Services
  kickerServices: string;
  servicesTitle: string;
  servicesIntro: string;
  s1: string;
  s1p: string;
  s2: string;
  s2p: string;
  s3: string;
  s3p: string;
  s4: string;
  s4p: string;
  s5: string;
  s5p: string;
  s6: string;
  s6p: string;
  learnMore: string;
  kickerProducts: string;
  productsTitle: string;
  productsIntro: string;
  check1: string;
  check2: string;
  check3: string;
  findSolution: string;
  ecoTitle: string;
  pillPos: string;
  pillBot: string;
  pillData: string;
  pillApps: string;
  kickerAbout: string;
  aboutTitle: string;
  aboutText: string;
  talkToUs: string;
  point1: string;
  point1s: string;
  point2: string;
  point2s: string;
  point3: string;
  point3s: string;
  kickerContact: string;
  contactTitle: string;
  contactText: string;
  addressLabel: string;
  websiteLabel: string;
  formNote: string;
  formLabel: string;
  formTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  serviceLabel: string;
  servicePlaceholder: string;
  otherOption: string;
  messageLabel: string;
  messagePlaceholder: string;
  sendRequest: string;
  submitting: string;
  privacy: string;
  footerTag: string;
  rights: string;
  formSuccess: string;
  formError: string;
}

const T: Record<Lang, TranslationDict> = {
  uz: {
    navHome: "Bosh sahifa",
    navPos: "EVIKO POS",
    navServices: "Xizmatlar",
    navProducts: "Dasturlar",
    navAbout: "Biz haqimizda",
    navContact: "Aloqa",
    navPortal: "Kassa / Portal",
    demo: "Demo so‘rash ↗",
    eyebrow: "Biznes uchun aqlli IT yechimlar",
    heroTitle: "Biznesingizni texnologiya bilan yangi bosqichga olib chiqing.",
    heroText: "Restoran avtomatizatsiyasi, Telegram botlar va sizning biznesingizga mos individual dasturlar — barchasi bitta ishonchli hamkorda.",
    heroCta: "Loyihani muhokama qilish",
    explore: "Yechimlarni ko‘rish ↓",
    proof: "Restoranlar va bizneslar uchun amaliy yechimlar",
    chipSales: "Savdo nazorati",
    chipSalesSub: "Jonli ko‘rsatkichlar",
    online: "Tizim faol",
    overview: "UMUMIY KO‘RINISH",
    todaySales: "Bugungi savdo",
    today: "Bugun⌄",
    orders: "Buyurtmalar",
    avgCheck: "O‘rtacha chek",
    activeTables: "Faol stollar",
    live: "Jonli",
    botOnline: "bot faol",
    newOrder: "YANGI BUYURTMA",
    orderDetail: "2 ta taom · 1 ta ichimlik",
    accepted: "Buyurtma qabul qilindi",
    chipBot: "Telegram botlar",
    chipBotSub: "24/7 avtomatlashtirish",
    trust1: "Kassa va POS",
    trust1s: "Savdoni oson boshqarish",
    trust2: "Ombor nazorati",
    trust2s: "Mahsulotlar hisob-kitobi",
    trust3: "Telegram botlar",
    trust3s: "Tezkor xabarnomalar",
    trust4: "Hisobotlar",
    trust4s: "Aniq tahlil va statistika",
    trust5: "Maxsus dasturlar",
    trust5s: "Biznesingizga mos",

    // POS Modules (Restoran Avtomatizatsiyasi)
    kickerPos: "RESTORAN AVTOMATIZATSIYASI",
    posTitle: "Restoraningiz uchun to‘liq boshqaruv",
    posIntro: "Kassa, ombor, menyu, ofitsiantlar va real vaqtdagi moliya — barcha bo‘limlar o‘zaro integratsiyalashgan yagona aqlli tizimda.",
    posM1Title: "Savdo va kassa nazorati",
    posM1Desc: "Tezkor kassir interfeysi, bir tegish bilan chek urish, naqd, Uzcard, Humo, Visa va QR to'lovlar, smenalarni ochish va yopish.",
    posM1F1: "Tezkor chek chiqarish (<0.5 soniya)",
    posM1F2: "Split-bill (hisobni stollarga bo'lish)",
    posM1F3: "Fiskal printerlar va kassa integratsiyasi",
    posM1Badge: "Tezkor savdo",

    posM2Title: "Ombor hisobi va kalkulyatsiya",
    posM2Desc: "Har bir taomning texnologik xaritasi (retsept), ingredientlar avtomatik hisobdan chiqarilishi va qoldiqlar ogohlantirishi.",
    posM2F1: "Avtomatlashtirilgan kalkulyatsiya",
    posM2F2: "Yarim tayyor va qozon (batch) hisobi",
    posM2F3: "Minusga tushishdan himoya",
    posM2Badge: "100% aniq tannarx",

    posM3Title: "Mahsulot va menyu boshqaruvi",
    posM3Desc: "Taomlar va xomashyo kategoriyalari, modifikatorlar (souslar, garnirlar), tezkor stop-list boshqaruvi.",
    posM3F1: "Dinamik narxlar va chegirmalar",
    posM3F2: "Tezkor Stop-list (tugagan taomlar)",
    posM3F3: "Modifikatorlar va taom tarkibi",
    posM3Badge: "1 tugma bilan yangilash",

    posM4Title: "QR-menyu va buyurtmalar",
    posM4Desc: "Mehmonlar stoldagi QR kodni skanerlab elektron fotoli menyudan buyurtma berishadi va ofitsiantni chaqirishadi.",
    posM4F1: "Interaktiv fotoli QR menyu",
    posM4F2: "Oshxona monitori (KDS) bilan sinxron",
    posM4F3: "Ofitsiant mobil ilovasi",
    posM4Badge: "2x tezkor xizmat",

    posM5Title: "Xodimlar nazorati va KPI",
    posM5Desc: "Kassir, ofitsiant, oshpaz va menejerlar uchun rollar (RBAC), PIN-kod orqali kirish, davomat va firibgarlik nazorati.",
    posM5F1: "Ofitsiantlar KPI va foizlari",
    posM5F2: "Shubhali amallar va chek bekor qilish nazorati",
    posM5F3: "Rollar va individual ruxsatnomalar",
    posM5Badge: "To‘liq xavfsizlik",

    posM6Title: "Hisobotlar va biznes tahlili",
    posM6Desc: "Kunlik savdo, P&L (foyda va zarar), ABC tahlil, eng ko'p sotilgan taomlar va soatbay yuklama grafigi.",
    posM6F1: "P&L foyda va zarar hisoboti",
    posM6F2: "ABC tovarlar va taomlar tahlili",
    posM6F3: "Telegram orqali 24/7 jonli bildirishnoma",
    posM6Badge: "Jonli tahlil",

    // General Services
    kickerServices: "NIMALAR QILAMIZ",
    servicesTitle: "Biznesingiz uchun to‘liq ekotizim",
    servicesIntro: "Oddiy vazifalarni avtomatlashtiring, jamoa ishini yengillashtiring va muhim raqamlarni bir joyda boshqaring.",
    s1: "Restoran avtomatizatsiyasi",
    s1p: "Kassa, menyu, stol, oshxona, ombor va savdo hisobotlarini yagona tizimda boshqaring.",
    s2: "Individual dasturlar",
    s2p: "Biznes jarayonlaringizga mos web-ilovalar, boshqaruv panellari va ichki tizimlar.",
    s3: "Telegram botlar",
    s3p: "Buyurtma qabul qilish, mijozlar bilan aloqa, bildirishnomalar va ish jarayonlarini avtomatlashtirish.",
    s4: "Hisobot va analitika",
    s4p: "Savdo, xarajatlar, foyda va samaradorlik ko‘rsatkichlarini tushunarli ko‘rinishda kuzating.",
    s5: "Integratsiya va API",
    s5p: "Mavjud dasturlar, xizmatlar va qurilmalarni o‘zaro bog‘lab, ma’lumot almashinuvini soddalashtiring.",
    s6: "Sayt va web-xizmatlar",
    s6p: "Kompaniya sayti, mahsulot katalogi, buyurtma sahifasi va mijozlar portali.",
    learnMore: "Batafsil ko‘rish ↗",
    kickerProducts: "EVIKO MAHSULOTLARI",
    productsTitle: "Har bir jarayon uchun aqlli vosita",
    productsIntro: "Biz tayyor yechimlarni joriy qilamiz va kerak bo‘lsa, biznesingiz uchun noldan ishlab chiqamiz.",
    check1: "✓ Kundalik ishlarni avtomatlashtirish",
    check2: "✓ Ma’lumotlarni bir joyda boshqarish",
    check3: "✓ O‘sishga mos kengaytiriladigan tizim",
    findSolution: "Menga mos yechim toping ↗",
    ecoTitle: "Barcha jarayonlar — bir joyda",
    pillPos: "Savdo va kassa",
    pillBot: "Mijozlar bilan aloqa",
    pillData: "Hisobotlar",
    pillApps: "Maxsus dasturlar",
    kickerAbout: "NIMA UCHUN EVIKO?",
    aboutTitle: "Texnologiya murakkab emas, foydali bo‘lishi kerak.",
    aboutText: "Bizning yondashuvimiz — biznesingizni tinglash, muammoni tushunish va amalda ishlaydigan yechim yaratish. Har bir loyiha aniq maqsad va tushunarli jarayon bilan boshlanadi.",
    talkToUs: "Jamoamiz bilan gaplashing ↗",
    point1: "Sizga mos yondashuv",
    point1s: "Tayyor yechim yoki individual ishlab chiqish.",
    point2: "Aniq va tushunarli",
    point2s: "Jarayon, muddat va natijani oldindan kelishamiz.",
    point3: "Keyingi bosqichda ham",
    point3s: "Joriy qilish, sozlash va texnik yordam.",
    kickerContact: "LOYIHANI BOSHLAYMIZMI?",
    contactTitle: "G‘oyangiz bormi? Birga amalga oshiramiz.",
    contactText: "Qisqacha ma’lumot qoldiring. Siz bilan bog‘lanib, vazifangizga mos yechimni muhokama qilamiz.",
    addressLabel: "Manzil",
    websiteLabel: "Veb-sayt",
    formNote: "Arizangiz to‘g‘ridan-to‘g‘ri EVIKO mutaxassislariga yetib boradi.",
    formLabel: "YANGI LOYIHA",
    formTitle: "Loyiha haqida gapirib bering",
    nameLabel: "Ismingiz",
    namePlaceholder: "Ism familiya",
    phoneLabel: "Telefon yoki Telegram",
    phonePlaceholder: "+998 90 123 45 67",
    serviceLabel: "Sizga qanday xizmat kerak?",
    servicePlaceholder: "Xizmatni tanlang",
    otherOption: "Boshqa loyiha",
    messageLabel: "Loyiha haqida qisqacha",
    messagePlaceholder: "Nima yaratmoqchisiz?",
    sendRequest: "So‘rov yuborish",
    submitting: "Yuborilmoqda...",
    privacy: "Ma’lumotlaringiz faqat murojaatingizga javob berish uchun ishlatiladi.",
    footerTag: "Biznesingizni texnologiya bilan rivojlantiring.",
    rights: "Barcha huquqlar himoyalangan.",
    formSuccess: "Rahmat! Arizangiz qabul qilindi. Tez orada siz bilan bog'lanamiz.",
    formError: "Iltimos, ism va telefon raqamingizni to'ldiring.",
  },
  ru: {
    navHome: "Главная",
    navPos: "EVIKO POS",
    navServices: "Услуги",
    navProducts: "Продукты",
    navAbout: "О нас",
    navContact: "Контакты",
    navPortal: "Касса / Портал",
    demo: "Запросить демо ↗",
    eyebrow: "Умные IT-решения для бизнеса",
    heroTitle: "Выведите свой бизнес на новый уровень с технологиями.",
    heroText: "Автоматизация ресторанов, Telegram-боты и индивидуальные программы для вашего бизнеса — всё у одного надёжного партнёра.",
    heroCta: "Обсудить проект",
    explore: "Посмотреть решения ↓",
    proof: "Практичные решения для ресторанов и бизнеса",
    chipSales: "Контроль продаж",
    chipSalesSub: "Показатели в реальном времени",
    online: "Система активна",
    overview: "ОБЩИЙ ОБЗОР",
    todaySales: "Продажи за сегодня",
    today: "Сегодня⌄",
    orders: "Заказы",
    avgCheck: "Средний чек",
    activeTables: "Активные столы",
    live: "Онлайн",
    botOnline: "бот активен",
    newOrder: "НОВЫЙ ЗАКАЗ",
    orderDetail: "2 блюда · 1 напиток",
    accepted: "Заказ принят",
    chipBot: "Telegram-боты",
    chipBotSub: "Автоматизация 24/7",
    trust1: "Касса и POS",
    trust1s: "Удобное управление продажами",
    trust2: "Складской учёт",
    trust2s: "Учёт товаров",
    trust3: "Telegram-боты",
    trust3s: "Быстрые уведомления",
    trust4: "Отчёты",
    trust4s: "Аналитика и статистика",
    trust5: "Индивидуальные программы",
    trust5s: "Под ваш бизнес",

    // POS Modules (Restoran Avtomatizatsiyasi)
    kickerPos: "АВТОМАТИЗАЦИЯ РЕСТОРАНОВ",
    posTitle: "Полное управление вашим рестораном",
    posIntro: "Касса, склад, меню, официанты и финансы в реальном времени — все подразделения в единой экосистеме.",
    posM1Title: "Контроль продаж и кассы",
    posM1Desc: "Быстрый интерфейс кассира, приём наличных, Uzcard, Humo, Visa и QR-оплат, открытие и закрытие смен.",
    posM1F1: "Молниеносный чек (<0.5 секунды)",
    posM1F2: "Split-bill (разделение счета по столам)",
    posM1F3: "Фискальные чеки и интеграция оборудования",
    posM1Badge: "Быстрые продажи",

    posM2Title: "Складской учёт и калькуляция",
    posM2Desc: "Технологические карты (рецепты) блюд, автоматическое списание ингредиентов и уведомления об остатках.",
    posM2F1: "Автоматический расчёт себестоимости",
    posM2F2: "Учёт полуфабрикатов и заготовок (казан)",
    posM2F3: "Защита от ухода в минус",
    posM2Badge: "100% точный учёт",

    posM3Title: "Управление меню и блюдами",
    posM3Desc: "Категории блюд и сырья, модификаторы (соусы, гарниры), мгновенный стоп-лист при нехватке продуктов.",
    posM3F1: "Динамические цены и скидки",
    posM3F2: "Быстрый стоп-лист (закончившиеся блюда)",
    posM3F3: "Модификаторы и состав блюд",
    posM3Badge: "Обновление в 1 клик",

    posM4Title: "QR-меню и онлайн заказы",
    posM4Desc: "Гости сканируют QR-код на столе, смотрят электронное меню с фото, делают заказ и вызывают официанта.",
    posM4F1: "Интерактивное электронное QR-меню",
    posM4F2: "Синхронизация с экраном кухни (KDS)",
    posM4F3: "Мобильное приложение официанта",
    posM4Badge: "В 2 раза быстрее",

    posM5Title: "Контроль сотрудников и KPI",
    posM5Desc: "Разграничение прав (RBAC) для кассира, официанта, повара и управляющего, вход по PIN-коду и аудит отмен.",
    posM5F1: "KPI и проценты официантов",
    posM5F2: "Контроль отмен чеков и скидок",
    posM5F3: "Роли и персональные доступы",
    posM5Badge: "Полная безопасность",

    posM6Title: "Отчёты и бизнес-аналитика",
    posM6Desc: "Отчёт о прибылях и убытках (P&L), выручка за день, ABC-анализ блюд и почасовой график загрузки ресторана.",
    posM6F1: "P&L финансовый отчёт о прибыли",
    posM6F2: "ABC-анализ продаж и маржинальности",
    posM6F3: "24/7 уведомления в Telegram",
    posM6Badge: "Онлайн аналитика",

    kickerServices: "ЧТО МЫ ДЕЛАЕМ",
    servicesTitle: "Полная экосистема для вашего бизнеса",
    servicesIntro: "Автоматизируйте рутинные задачи, упростите работу команды и управляйте важными показателями в одном месте.",
    s1: "Автоматизация ресторанов",
    s1p: "Управляйте кассой, меню, столами, кухней, складом и отчётами в единой системе.",
    s2: "Индивидуальные программы",
    s2p: "Веб-приложения, панели управления и внутренние системы под ваши процессы.",
    s3: "Telegram-боты",
    s3p: "Приём заказов, общение с клиентами, уведомления и автоматизация рабочих процессов.",
    s4: "Отчёты и аналитика",
    s4p: "Отслеживайте продажи, расходы, прибыль и эффективность в понятном виде.",
    s5: "Интеграции и API",
    s5p: "Связываем существующие программы, сервисы и устройства для обмена данными.",
    s6: "Сайты и веб-сервисы",
    s6p: "Сайты компаний, каталоги продуктов, страницы заказов и клиентские порталы.",
    learnMore: "Подробнее ↗",
    kickerProducts: "ПРОДУКТЫ EVIKO",
    productsTitle: "Умные инструменты для каждого процесса",
    productsIntro: "Внедряем готовые решения и при необходимости разрабатываем систему с нуля для вашего бизнеса.",
    check1: "✓ Автоматизация ежедневных задач",
    check2: "✓ Управление данными в одном месте",
    check3: "✓ Система, готовая к росту",
    findSolution: "Подобрать решение ↗",
    ecoTitle: "Все процессы — в одном месте",
    pillPos: "Продажи и касса",
    pillBot: "Связь с клиентами",
    pillData: "Отчёты",
    pillApps: "Индивидуальные приложения",
    kickerAbout: "ПОЧЕМУ EVIKO?",
    aboutTitle: "Технологии должны быть не сложными, а полезными.",
    aboutText: "Наш подход — выслушать вас, понять задачу и создать решение, которое работает на практике. Каждый проект начинается с ясной цели и понятного процесса.",
    talkToUs: "Связаться с командой ↗",
    point1: "Индивидуальный подход",
    point1s: "Готовое решение или разработка под заказ.",
    point2: "Прозрачность",
    point2s: "Заранее согласуем процесс, сроки и результат.",
    point3: "Поддержка после запуска",
    point3s: "Внедрение, настройка и техническая поддержка.",
    kickerContact: "НАЧНЁМ ПРОЕКТ?",
    contactTitle: "Есть идея? Давайте воплотим её вместе.",
    contactText: "Оставьте краткую информацию. Мы свяжемся с вами и обсудим подходящее решение.",
    addressLabel: "Адрес",
    websiteLabel: "Сайт",
    formNote: "Ваша заявка поступит напрямую специалистам EVIKO.",
    formLabel: "НОВЫЙ ПРОЕКТ",
    formTitle: "Расскажите о проекте",
    nameLabel: "Ваше имя",
    namePlaceholder: "Имя и фамилия",
    phoneLabel: "Телефон или Telegram",
    phonePlaceholder: "+998 90 123 45 67",
    serviceLabel: "Какая услуга вам нужна?",
    servicePlaceholder: "Выберите услугу",
    otherOption: "Другой проект",
    messageLabel: "Кратко о проекте",
    messagePlaceholder: "Что вы хотите создать?",
    sendRequest: "Отправить запрос",
    submitting: "Отправляется...",
    privacy: "Ваши данные будут использованы только для ответа на обращение.",
    footerTag: "Развивайте бизнес с помощью технологий.",
    rights: "Все права защищены.",
    formSuccess: "Спасибо! Ваша заявка принята. Мы свяжемся с вами в ближайшее время.",
    formError: "Пожалуйста, заполните имя и номер телефона.",
  },
  en: {
    navHome: "Home",
    navPos: "EVIKO POS",
    navServices: "Services",
    navProducts: "Products",
    navAbout: "About",
    navContact: "Contact",
    navPortal: "POS / Portal",
    demo: "Request a demo ↗",
    eyebrow: "Smart IT solutions for business",
    heroTitle: "Take your business to the next level with technology.",
    heroText: "Restaurant automation, Telegram bots and custom software tailored to your business — from one trusted partner.",
    heroCta: "Discuss your project",
    explore: "Explore solutions ↓",
    proof: "Practical solutions for restaurants and businesses",
    chipSales: "Sales monitoring",
    chipSalesSub: "Live performance metrics",
    online: "System online",
    overview: "OVERVIEW",
    todaySales: "Today's sales",
    today: "Today⌄",
    orders: "Orders",
    avgCheck: "Average check",
    activeTables: "Active tables",
    live: "Live",
    botOnline: "bot online",
    newOrder: "NEW ORDER",
    orderDetail: "2 dishes · 1 drink",
    accepted: "Order accepted",
    chipBot: "Telegram bots",
    chipBotSub: "24/7 automation",
    trust1: "POS & checkout",
    trust1s: "Simple sales management",
    trust2: "Inventory",
    trust2s: "Product tracking",
    trust3: "Telegram bots",
    trust3s: "Instant notifications",
    trust4: "Reports",
    trust4s: "Clear analytics",
    trust5: "Custom software",
    trust5s: "Built for your business",

    // POS Modules
    kickerPos: "RESTAURANT AUTOMATION",
    posTitle: "Complete Restaurant Management",
    posIntro: "Cash register, inventory, menus, waiters and real-time financial reporting in a single unified smart ecosystem.",
    posM1Title: "POS & Cash Management",
    posM1Desc: "High-speed cashier UI, one-touch ordering, cash, cards, QR payments, shift opening/closing and fiscal receipts.",
    posM1F1: "Ultra-fast receipt printing (<0.5s)",
    posM1F2: "Split-bill by seat or table",
    posM1F3: "Fiscal & receipt printer integration",
    posM1Badge: "Fast Checkout",

    posM2Title: "Inventory & Recipe Costing",
    posM2Desc: "Digital recipe cards, automated ingredient deduction, low stock alerts, and batch/kitchen production accounting.",
    posM2F1: "Automated dish cost calculation",
    posM2F2: "Semi-finished & batch production",
    posM2F3: "Negative stock protection",
    posM2Badge: "Accurate Costing",

    posM3Title: "Menu & Dish Management",
    posM3Desc: "Dish and raw material categories, modifiers (sides, sauces), instant stop-list management for out-of-stock items.",
    posM3F1: "Dynamic pricing & discounts",
    posM3F2: "Instant Stop-List control",
    posM3F3: "Modifiers and ingredients",
    posM3Badge: "1-Click Update",

    posM4Title: "Digital QR Menu & Orders",
    posM4Desc: "Guests scan QR codes at tables to browse photo menus, place orders, and call waiters without waiting.",
    posM4F1: "Interactive visual QR menu",
    posM4F2: "Kitchen Display System (KDS) sync",
    posM4F3: "Waiter mobile application",
    posM4Badge: "2x Faster Service",

    posM5Title: "Staff Control & KPI",
    posM5Desc: "Role-based access (RBAC) for cashiers, waiters, chefs, and managers, PIN security, attendance, and fraud prevention.",
    posM5F1: "Waiter commission & KPIs",
    posM5F2: "Receipt cancellation & discount audit",
    posM5F3: "Role permissions & access levels",
    posM5Badge: "Total Security",

    posM6Title: "Reports & Business Intelligence",
    posM6Desc: "Daily sales, Profit & Loss (P&L), ABC menu profitability analysis, hourly peak traffic, and instant mobile alerts.",
    posM6F1: "P&L Financial Profit & Loss",
    posM6F2: "ABC dish & inventory analysis",
    posM6F3: "24/7 real-time Telegram alerts",
    posM6Badge: "Live Analytics",

    kickerServices: "WHAT WE DO",
    servicesTitle: "A complete ecosystem for your business",
    servicesIntro: "Automate routine tasks, simplify teamwork and manage key numbers in one place.",
    s1: "Restaurant automation",
    s1p: "Manage checkout, menus, tables, kitchen, inventory and sales reports in one system.",
    s2: "Custom software",
    s2p: "Web apps, management dashboards and internal tools tailored to your workflows.",
    s3: "Telegram bots",
    s3p: "Order intake, customer communication, notifications and workflow automation.",
    s4: "Reports & analytics",
    s4p: "Track sales, costs, profit and performance in a clear format.",
    s5: "Integrations & API",
    s5p: "Connect existing software, services and devices to simplify data exchange.",
    s6: "Websites & web services",
    s6p: "Company websites, product catalogs, order pages and customer portals.",
    learnMore: "Learn more ↗",
    kickerProducts: "EVIKO PRODUCTS",
    productsTitle: "Smart tools for every workflow",
    productsIntro: "We implement ready-made solutions and build custom systems from scratch when needed.",
    check1: "✓ Automate everyday tasks",
    check2: "✓ Manage data in one place",
    check3: "✓ Systems that can scale with you",
    findSolution: "Find my solution ↗",
    ecoTitle: "Every workflow, connected",
    pillPos: "Sales & checkout",
    pillBot: "Customer communication",
    pillData: "Reports",
    pillApps: "Custom apps",
    kickerAbout: "WHY EVIKO?",
    aboutTitle: "Technology should be useful, not complicated.",
    aboutText: "Our approach is to listen, understand the problem and build a solution that works in practice. Every project starts with a clear goal and a transparent process.",
    talkToUs: "Talk to our team ↗",
    point1: "Built around your needs",
    point1s: "A ready-made solution or custom development.",
    point2: "Clear from the start",
    point2s: "We agree on the process, timeline and outcome upfront.",
    point3: "Support beyond launch",
    point3s: "Implementation, configuration and technical support.",
    kickerContact: "READY TO START?",
    contactTitle: "Have an idea? Let's build it together.",
    contactText: "Leave a few details. We'll get in touch to discuss the right solution for your needs.",
    addressLabel: "Location",
    websiteLabel: "Website",
    formNote: "Your application will be sent directly to EVIKO specialists.",
    formLabel: "NEW PROJECT",
    formTitle: "Tell us about your project",
    nameLabel: "Your name",
    namePlaceholder: "Full name",
    phoneLabel: "Phone or Telegram",
    phonePlaceholder: "+998 90 123 45 67",
    serviceLabel: "What service do you need?",
    servicePlaceholder: "Choose a service",
    otherOption: "Other project",
    messageLabel: "Brief project description",
    messagePlaceholder: "What would you like to build?",
    sendRequest: "Send inquiry",
    submitting: "Sending...",
    privacy: "Your details are used only to respond to your inquiry.",
    footerTag: "Grow your business with technology.",
    rights: "All rights reserved.",
    formSuccess: "Thank you! Your request has been received. We will contact you shortly.",
    formError: "Please fill in your name and phone number.",
  },
};

async function sendTelegram(
  data: { name: string; contact: string; service: string; message: string },
  lang: Lang
): Promise<boolean> {
  try {
    const token = process.env.NEXT_PUBLIC_TG_BOT_TOKEN;
    const chatId = process.env.NEXT_PUBLIC_TG_CHAT_ID;
    if (!token || !chatId) {
      console.log("[EVIKO Contact Form] Submitted (Telegram credentials pending):", data);
      return true;
    }
    const text = `<b>🆕 Yangi Ariza — eviko.uz</b>\n\n👤 <b>Ism:</b> ${data.name}\n📞 <b>Aloqa:</b> ${data.contact}\n💼 <b>Xizmat:</b> ${data.service}\n💬 <b>Xabar:</b> ${data.message || "-"}\n🌐 <b>Til:</b> ${lang.toUpperCase()}`;
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
      }),
    });
    return res.ok;
  } catch {
    return true;
  }
}

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [lang, setLang] = useState<Lang>("uz");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    contact: "",
    service: "",
    message: "",
  });
  const [status, setStatus] = useState<{
    type: "idle" | "submitting" | "success" | "error";
    msg?: string;
  }>({ type: "idle" });

  const t = T[lang] || T.uz;

  useEffect(() => {
    setMounted(true);
    const savedLang = localStorage.getItem("eviko-language") as Lang;
    if (savedLang && T[savedLang]) {
      setLang(savedLang);
    }
    const savedTheme = localStorage.getItem("eviko-theme") as "dark" | "light";
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
    } else {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("eviko-theme", next);
  };

  const handleLangChange = (l: Lang) => {
    setLang(l);
    localStorage.setItem("eviko-language", l);
  };

  const selectService = (srv: string) => {
    setFormData((prev) => ({ ...prev, service: srv }));
    const el = document.getElementById("contact");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.contact) {
      setStatus({ type: "error", msg: t.formError });
      return;
    }
    setStatus({ type: "submitting", msg: t.submitting });
    const ok = await sendTelegram(formData, lang);
    if (ok) {
      setStatus({ type: "success", msg: t.formSuccess });
      setFormData({ name: "", contact: "", service: "", message: "" });
    } else {
      setStatus({ type: "error", msg: t.formError });
    }
  };

  return (
    <div className="eviko-page" suppressHydrationWarning>
      <div className="ambient ambient-one"></div>
      <div className="ambient ambient-two"></div>

      {/* HEADER */}
      <header className="site-header">
        <a className="brand" href="#home" aria-label="EVIKO home">
          <span className="brand-mark" aria-hidden="true">
            <i></i>
            <i></i>
            <i></i>
          </span>
          <span className="brand-word">
            EVIKO<small>POS SYSTEM</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={`nav ${menuOpen ? "open" : ""}`} id="nav">
          <a href="#home" onClick={() => setMenuOpen(false)}>
            {t.navHome}
          </a>
          <a href="#pos-system" onClick={() => setMenuOpen(false)}>
            {t.navPos}
          </a>
          <a href="#services" onClick={() => setMenuOpen(false)}>
            {t.navServices}
          </a>
          <a href="#products" onClick={() => setMenuOpen(false)}>
            {t.navProducts}
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            {t.navAbout}
          </a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>
            {t.navContact}
          </a>
          <Link href="/portal" style={{ color: "var(--cyan)", fontWeight: 700 }}>
            {t.navPortal}
          </Link>
        </nav>

        <div className="header-actions">
          <span className="location">
            <span className="pin">⌖</span> Samarqand
          </span>
          <button
            className="theme-toggle"
            type="button"
            aria-label="Switch theme"
            title={theme === "light" ? "Tungi rejim" : "Kunduzgi rejim"}
            onClick={toggleTheme}
          >
            {theme === "light" ? "☾" : "☀"}
          </button>
          <select
            id="language"
            aria-label="Language"
            value={lang}
            onChange={(e) => handleLangChange(e.target.value as Lang)}
          >
            <option value="uz">UZ</option>
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>
          <a className="button button-small button-outline" href="#contact">
            {t.demo}
          </a>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="hero section-wrap" id="home">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="pulse"></span>
              <span>{t.eyebrow}</span>
            </div>
            <h1>
              <span>EVIKO</span>
              <br />
              <em>POS SYSTEM</em>
            </h1>
            <h2>{t.heroTitle}</h2>
            <p>{t.heroText}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#contact">
                {t.heroCta} <span>↗</span>
              </a>
              <a className="button button-ghost" href="#pos-system">
                {t.explore}
              </a>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars">
                <b>E</b>
                <b>V</b>
                <b>+</b>
              </div>
              <span>{t.proof}</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="EVIKO restaurant software preview">
            <div className="visual-orbit orbit-a"></div>
            <div className="visual-orbit orbit-b"></div>

            <div className="floating-chip chip-top">
              <span className="chip-icon">↗</span>
              <span>
                <b>{t.chipSales}</b>
                <small>{t.chipSalesSub}</small>
              </span>
              <strong>+24%</strong>
            </div>

            {/* DASHBOARD CARD */}
            <div className="dashboard">
              <div className="dash-top">
                <div className="mini-brand">
                  <span className="brand-mark tiny">
                    <i></i>
                    <i></i>
                    <i></i>
                  </span>{" "}
                  EVIKO
                </div>
                <span className="online">
                  <i></i> {t.online}
                </span>
                <span className="dots">•••</span>
              </div>
              <div className="dash-body">
                <aside>
                  <span className="side-active">▦</span>
                  <span>▤</span>
                  <span>◷</span>
                  <span>♧</span>
                  <span>⚙</span>
                </aside>
                <div className="dash-main">
                  <div className="dash-heading">
                    <div>
                      <small>{t.overview}</small>
                      <h3>{t.todaySales}</h3>
                    </div>
                    <span className="period">{t.today}</span>
                  </div>
                  <div className="revenue">
                    <strong>
                      12 840 000 <small>UZS</small>
                    </strong>
                    <span>↗ 18.6%</span>
                  </div>
                  <div className="chart">
                    <div className="chart-lines">
                      <i></i>
                      <i></i>
                      <i></i>
                      <i></i>
                    </div>
                    <svg
                      viewBox="0 0 460 120"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Sales trend"
                    >
                      <defs>
                        <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0" stopColor="#168cff" stopOpacity=".38" />
                          <stop offset="1" stopColor="#168cff" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 96 C30 90 40 65 72 76 S116 94 146 54 S195 70 225 46 S270 64 305 35 S352 51 385 20 S425 38 460 8 L460 120 L0 120Z"
                        fill="url(#area)"
                      />
                      <path
                        d="M0 96 C30 90 40 65 72 76 S116 94 146 54 S195 70 225 46 S270 64 305 35 S352 51 385 20 S425 38 460 8"
                        fill="none"
                        stroke="#24b7ff"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div className="dash-stats">
                    <div>
                      <small>{t.orders}</small>
                      <b>248</b>
                      <span>↗ 12.4%</span>
                    </div>
                    <div>
                      <small>{t.avgCheck}</small>
                      <b>51 774</b>
                      <span>↗ 6.8%</span>
                    </div>
                    <div>
                      <small>{t.activeTables}</small>
                      <b>18/24</b>
                      <span className="neutral">{t.live}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* PHONE CARD */}
            <div className="phone-card">
              <div className="phone-speaker"></div>
              <div className="phone-head">
                <span className="telegram">➤</span>
                <div>
                  <b>EVIKO Bot</b>
                  <small>{t.botOnline}</small>
                </div>
                <span>•••</span>
              </div>
              <div className="message">
                <small>{t.newOrder}</small>
                <b>#1048 · Stol 07</b>
                <span>{t.orderDetail}</span>
                <strong>186 000 so‘m</strong>
                <div className="message-ok">✓ {t.accepted}</div>
              </div>
              <div className="phone-bottom">
                <i></i>
                <i></i>
                <i></i>
              </div>
            </div>

            <div className="floating-chip chip-bottom">
              <span className="bot-symbol">✳</span>
              <span>
                <b>{t.chipBot}</b>
                <small>{t.chipBotSub}</small>
              </span>
            </div>
            <div className="glow-base"></div>
          </div>
          <div className="hero-grid-glow"></div>
        </section>

        {/* TRUST STRIP */}
        <section className="trust-strip">
          <div>
            <span className="strip-icon">▣</span>
            <b>{t.trust1}</b>
            <small>{t.trust1s}</small>
          </div>
          <div>
            <span className="strip-icon">▤</span>
            <b>{t.trust2}</b>
            <small>{t.trust2s}</small>
          </div>
          <div>
            <span className="strip-icon">✈</span>
            <b>{t.trust3}</b>
            <small>{t.trust3s}</small>
          </div>
          <div>
            <span className="strip-icon">⌁</span>
            <b>{t.trust4}</b>
            <small>{t.trust4s}</small>
          </div>
          <div>
            <span className="strip-icon">⌘</span>
            <b>{t.trust5}</b>
            <small>{t.trust5s}</small>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            RESTORAN AVTOMATIZATSIYASI — ASOSIY BO'LIMLAR (6 TA MODUL)
            ═══════════════════════════════════════════════════════════ */}
        <section className="pos-section" id="pos-system">
          <div className="section-wrap">
            <div className="pos-heading-block">
              <div className="eyebrow">
                <span className="pulse"></span>
                <span>{t.kickerPos}</span>
              </div>
              <h2>
                EVIKO POS SYSTEM — <em>{t.posTitle}</em>
              </h2>
              <p>{t.posIntro}</p>
            </div>

            <div className="pos-grid">
              {/* MODUL 1: SAVDO VA KASSA NAZORATI */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon">▦</span>
                  <span className="pos-num">01 / KASSA</span>
                </div>
                <h3>{t.posM1Title}</h3>
                <p>{t.posM1Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM1F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM1F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM1F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">⚡ {t.posM1Badge}</span>
                  <Link href="/eviko-pos" className="pos-card-btn">
                    Kassani ochish ↗
                  </Link>
                </div>
              </article>

              {/* MODUL 2: OMBOR HISOBI VA KALKULYATSIYA */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon cyan">▤</span>
                  <span className="pos-num">02 / OMBOR</span>
                </div>
                <h3>{t.posM2Title}</h3>
                <p>{t.posM2Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM2F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM2F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM2F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">📦 {t.posM2Badge}</span>
                  <Link href="/portal" className="pos-card-btn">
                    Ombor moduli ↗
                  </Link>
                </div>
              </article>

              {/* MODUL 3: MAHSULOT VA MENYU BOSHQARUVI */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon amber">🍽️</span>
                  <span className="pos-num">03 / MENYU</span>
                </div>
                <h3>{t.posM3Title}</h3>
                <p>{t.posM3Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM3F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM3F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM3F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">✦ {t.posM3Badge}</span>
                  <Link href="/portal" className="pos-card-btn">
                    Taomlar menyusi ↗
                  </Link>
                </div>
              </article>

              {/* MODUL 4: QR-MENU VA BUYURTMALAR */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon violet">📱</span>
                  <span className="pos-num">04 / QR-MENYU</span>
                </div>
                <h3>{t.posM4Title}</h3>
                <p>{t.posM4Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM4F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM4F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM4F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">⚡ {t.posM4Badge}</span>
                  <Link href="/portal" className="pos-card-btn">
                    QR tizimi ↗
                  </Link>
                </div>
              </article>

              {/* MODUL 5: XODIMLAR NAZORATI VA KPI */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon emerald">👥</span>
                  <span className="pos-num">05 / XODIMLAR</span>
                </div>
                <h3>{t.posM5Title}</h3>
                <p>{t.posM5Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM5F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM5F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM5F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">🛡️ {t.posM5Badge}</span>
                  <Link href="/kds" className="pos-card-btn">
                    Oshxona (KDS) ↗
                  </Link>
                </div>
              </article>

              {/* MODUL 6: HISOBOTLAR VA BIZNES TAHLILI */}
              <article className="pos-card">
                <div className="pos-card-head">
                  <span className="pos-badge-icon rose">📈</span>
                  <span className="pos-num">06 / ANALITIKA</span>
                </div>
                <h3>{t.posM6Title}</h3>
                <p>{t.posM6Desc}</p>
                <ul className="pos-features">
                  <li>
                    <i>✓</i> {t.posM6F1}
                  </li>
                  <li>
                    <i>✓</i> {t.posM6F2}
                  </li>
                  <li>
                    <i>✓</i> {t.posM6F3}
                  </li>
                </ul>
                <div className="pos-footer">
                  <span className="pos-metric">📊 {t.posM6Badge}</span>
                  <Link href="/portal" className="pos-card-btn">
                    Biznes tahlil ↗
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section className="section-wrap section-block" id="services">
          <div className="section-heading">
            <div>
              <span className="section-kicker">{t.kickerServices}</span>
              <h2>{t.servicesTitle}</h2>
            </div>
            <p>{t.servicesIntro}</p>
          </div>
          <div className="service-grid">
            <article className="service-card featured">
              <div className="card-top">
                <span className="service-icon">▦</span>
                <span className="card-number">01 / POS</span>
              </div>
              <h3>{t.s1}</h3>
              <p>{t.s1p}</p>

              <div className="pos-subchips">
                <Link href="/eviko-pos" className="pos-subchip">
                  01. {t.posM1Title} ↗
                </Link>
                <Link href="/portal" className="pos-subchip">
                  02. {t.posM2Title} ↗
                </Link>
                <Link href="/portal" className="pos-subchip">
                  03. {t.posM3Title} ↗
                </Link>
                <Link href="/portal" className="pos-subchip">
                  04. {t.posM4Title} ↗
                </Link>
                <Link href="/kds" className="pos-subchip">
                  05. {t.posM5Title} ↗
                </Link>
                <Link href="/portal" className="pos-subchip">
                  06. {t.posM6Title} ↗
                </Link>
              </div>

              <div style={{ display: "flex", gap: "14px", alignItems: "center", position: "relative", zIndex: 2 }}>
                <a
                  href="#pos-system"
                  className="button button-small button-outline"
                  style={{ padding: "6px 14px", fontSize: "12px", textDecoration: "none" }}
                >
                  {t.explore}
                </a>
                <Link
                  href="/eviko-pos"
                  className="text-link"
                >
                  {t.learnMore} ↗
                </Link>
              </div>
              <div className="card-graphic pos-graphic">
                <div className="graphic-screen">
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
                <div className="graphic-stand"></div>
              </div>
            </article>

            <article className="service-card">
              <div className="card-top">
                <span className="service-icon violet">⌘</span>
                <span className="card-number">02 / DEV</span>
              </div>
              <h3>{t.s2}</h3>
              <p>{t.s2p}</p>
              <Link
                href="/portal"
                className="text-link"
              >
                {t.learnMore} ↗
              </Link>
              <div className="code-graphic">
                <span>01</span>
                <span>
                  const <b>business</b> =
                </span>
                <span>
                  {" "}
                  <em>automated</em>( );
                </span>
                <span className="code-cursor">▌</span>
              </div>
            </article>

            <article className="service-card">
              <div className="card-top">
                <span className="service-icon cyan">➤</span>
                <span className="card-number">03 / BOT</span>
              </div>
              <h3>{t.s3}</h3>
              <p>{t.s3p}</p>
              <Link
                href="/portal"
                className="text-link"
              >
                {t.learnMore} ↗
              </Link>
              <div className="bot-graphic">
                <span>➤</span>
                <i></i>
                <i></i>
                <i></i>
                <b>EVIKO BOT</b>
              </div>
            </article>

            <article className="service-card">
              <div className="card-top">
                <span className="service-icon orange">⌁</span>
                <span className="card-number">04 / DATA</span>
              </div>
              <h3>{t.s4}</h3>
              <p>{t.s4p}</p>
              <Link
                href="/portal"
                className="text-link"
              >
                {t.learnMore} ↗
              </Link>
              <div className="bars-graphic">
                <i style={{ height: "28%" }}></i>
                <i style={{ height: "45%" }}></i>
                <i style={{ height: "38%" }}></i>
                <i style={{ height: "65%" }}></i>
                <i style={{ height: "54%" }}></i>
                <i style={{ height: "83%" }}></i>
                <i style={{ height: "100%" }}></i>
              </div>
            </article>

            <article className="service-card">
              <div className="card-top">
                <span className="service-icon green">⇄</span>
                <span className="card-number">05 / LINK</span>
              </div>
              <h3>{t.s5}</h3>
              <p>{t.s5p}</p>
              <Link
                href="/portal"
                className="text-link"
              >
                {t.learnMore} ↗
              </Link>
              <div className="nodes-graphic">
                <i>POS</i>
                <span>↔</span>
                <i>API</i>
                <span>↔</span>
                <i>CRM</i>
              </div>
            </article>

            <article className="service-card">
              <div className="card-top">
                <span className="service-icon pink">◇</span>
                <span className="card-number">06 / WEB</span>
              </div>
              <h3>{t.s6}</h3>
              <p>{t.s6p}</p>
              <Link
                href="/portal"
                className="text-link"
              >
                {t.learnMore} ↗
              </Link>
              <div className="browser-graphic">
                <div>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
                <span></span>
                <span></span>
                <span></span>
              </div>
            </article>
          </div>
        </section>

        {/* PRODUCTS / ECOSYSTEM */}
        <section className="product-section" id="products">
          <div className="section-wrap product-layout">
            <div className="product-copy">
              <span className="section-kicker">{t.kickerProducts}</span>
              <h2>{t.productsTitle}</h2>
              <p>{t.productsIntro}</p>
              <ul className="check-list">
                <li>{t.check1}</li>
                <li>{t.check2}</li>
                <li>{t.check3}</li>
              </ul>
              <a className="button button-primary" href="#contact">
                {t.findSolution}
              </a>
            </div>
            <div className="ecosystem">
              <div className="eco-card eco-main">
                <span className="eco-logo">
                  <span className="brand-mark tiny">
                    <i></i>
                    <i></i>
                    <i></i>
                  </span>
                </span>
                <small>EVIKO ECOSYSTEM</small>
                <h3>{t.ecoTitle}</h3>
                <div className="eco-ring ring-one"></div>
                <div className="eco-ring ring-two"></div>
                <div className="eco-core">E</div>
              </div>
              <div className="eco-pill pill-pos">
                <span>▦</span>
                <b>POS System</b>
                <small>{t.pillPos}</small>
              </div>
              <div className="eco-pill pill-bot">
                <span>➤</span>
                <b>Telegram Bot</b>
                <small>{t.pillBot}</small>
              </div>
              <div className="eco-pill pill-data">
                <span>⌁</span>
                <b>Analytics</b>
                <small>{t.pillData}</small>
              </div>
              <div className="eco-pill pill-web">
                <span>⌘</span>
                <b>Custom Apps</b>
                <small>{t.pillApps}</small>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="section-wrap section-block about-section" id="about">
          <div className="about-panel">
            <div className="about-orb"></div>
            <div className="about-copy">
              <span className="section-kicker">{t.kickerAbout}</span>
              <h2>{t.aboutTitle}</h2>
              <p>{t.aboutText}</p>
              <a href="#contact" className="text-link">
                {t.talkToUs}
              </a>
            </div>
            <div className="about-points">
              <div>
                <span>01</span>
                <b>{t.point1}</b>
                <small>{t.point1s}</small>
              </div>
              <div>
                <span>02</span>
                <b>{t.point2}</b>
                <small>{t.point2s}</small>
              </div>
              <div>
                <span>03</span>
                <b>{t.point3}</b>
                <small>{t.point3s}</small>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section className="contact-section" id="contact">
          <div className="section-wrap contact-layout">
            <div className="contact-copy">
              <span className="section-kicker">{t.kickerContact}</span>
              <h2>{t.contactTitle}</h2>
              <p>{t.contactText}</p>
              <div className="contact-detail">
                <span className="detail-icon">⌖</span>
                <div>
                  <small>{t.addressLabel}</small>
                  <b>Samarqand, O‘zbekiston</b>
                </div>
              </div>
              <div className="contact-detail">
                <span className="detail-icon">◎</span>
                <div>
                  <small>{t.websiteLabel}</small>
                  <b>
                    <a href="https://eviko.uz" target="_blank" rel="noopener noreferrer">
                      eviko.uz
                    </a>
                  </b>
                </div>
              </div>
              <div className="contact-detail">
                <span className="detail-icon">◎</span>
                <div>
                  <small>Instagram</small>
                  <b>
                    <a
                      href="https://instagram.com/evikopos.uz"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      @evikopos.uz
                    </a>
                  </b>
                </div>
              </div>
              <div className="contact-detail">
                <span className="detail-icon">📞</span>
                <div>
                  <small>Telefon</small>
                  <b>
                    <a href="tel:+998772931014">+998 77 293 10 14</a>
                  </b>
                </div>
              </div>
              <div className="contact-detail">
                <span className="detail-icon">✈</span>
                <div>
                  <small>Telegram</small>
                  <b>
                    <a href="https://t.me/evikopos" target="_blank" rel="noopener noreferrer">
                      @evikopos
                    </a>
                  </b>
                </div>
              </div>
              <p className="contact-note">{t.formNote}</p>
            </div>

            <form className="contact-form" id="contactForm" onSubmit={handleSubmit}>
              <div className="form-head">
                <div>
                  <span className="form-dot"></span>
                  <span>{t.formLabel}</span>
                </div>
                <span className="form-step">01 — 03</span>
              </div>
              <h3>{t.formTitle}</h3>
              <label>
                <span>{t.nameLabel}</span>
                <input
                  name="name"
                  required
                  autoComplete="name"
                  placeholder={t.namePlaceholder}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </label>
              <label>
                <span>{t.phoneLabel}</span>
                <input
                  name="contact"
                  required
                  autoComplete="tel"
                  placeholder={t.phonePlaceholder}
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                />
              </label>
              <label>
                <span>{t.serviceLabel}</span>
                <select
                  name="service"
                  required
                  id="serviceSelect"
                  value={formData.service}
                  onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                >
                  <option value="">{t.servicePlaceholder}</option>
                  <option>Savdo va kassa nazorati</option>
                  <option>Ombor hisobi va kalkulyatsiya</option>
                  <option>Mahsulot va menyu boshqaruvi</option>
                  <option>QR-menyu va buyurtmalar</option>
                  <option>Xodimlar nazorati va KPI</option>
                  <option>Hisobotlar va biznes tahlili</option>
                  <option>Telegram bot</option>
                  <option>Individual dastur</option>
                  <option>Sayt va web-xizmatlar</option>
                  <option>Integratsiya va API</option>
                  <option>{t.otherOption}</option>
                </select>
              </label>
              <label>
                <span>{t.messageLabel}</span>
                <textarea
                  name="message"
                  rows={3}
                  placeholder={t.messagePlaceholder}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                />
              </label>
              <button
                className="button button-primary submit-button"
                type="submit"
                disabled={status.type === "submitting"}
              >
                <span>{status.type === "submitting" ? t.submitting : t.sendRequest}</span>
                <span>↗</span>
              </button>
              {status.msg && (
                <p
                  className="form-status"
                  role="status"
                  style={{
                    color: status.type === "error" ? "#ff6b6b" : "#4ee4ad",
                    fontWeight: 600,
                  }}
                >
                  {status.msg}
                </p>
              )}
              <small className="privacy">{t.privacy}</small>
            </form>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="section-wrap footer-top">
          <a className="brand" href="#home">
            <span className="brand-mark">
              <i></i>
              <i></i>
              <i></i>
            </span>
            <span className="brand-word">
              EVIKO<small>POS SYSTEM</small>
            </span>
          </a>
          <p>{t.footerTag}</p>
          <div className="footer-links">
            <a href="#pos-system">{t.navPos}</a>
            <a href="#services">{t.navServices}</a>
            <a href="#products">{t.navProducts}</a>
            <a href="#contact">{t.navContact}</a>
            <Link href="/portal">{t.navPortal}</Link>
          </div>
        </div>
        <div className="section-wrap footer-bottom">
          <span>
            © {new Date().getFullYear()} EVIKO POS SYSTEM. {t.rights}
          </span>
          <span>
            Samarqand ·{" "}
            <a href="https://eviko.uz" target="_blank" rel="noopener noreferrer">
              eviko.uz
            </a>{" "}
            · Instagram:{" "}
            <a
              href="https://instagram.com/evikopos.uz"
              target="_blank"
              rel="noopener noreferrer"
            >
              @evikopos.uz
            </a>
          </span>
          <a
            href="#home"
            className="back-top"
            aria-label="Back to top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
