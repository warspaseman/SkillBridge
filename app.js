// ============================================================================
// SkillBridge Kazakhstan — рабочий прототип MVP
// React (без сборки, через Babel standalone) + localStorage как эмуляция БД
// AI-анализ портфолио выполняется через настоящий вызов Claude API
// ============================================================================

const { useState, useEffect, useMemo, useRef, useCallback, createContext, useContext } = React;

// ----------------------------------------------------------------------------
// КОНСТАНТЫ / СПРАВОЧНИКИ
// ----------------------------------------------------------------------------

const CATEGORIES = [
  { id: "design", label: "Дизайн", color: "#F2A93B" },
  { id: "video", label: "Видеомонтаж", color: "#E25C4A" },
  { id: "copy", label: "Копирайтинг", color: "#3FB68A" },
  { id: "dev", label: "Разработка сайтов", color: "#5B8DEF" },
  { id: "smm", label: "Ведение соцсетей", color: "#B07CD6" },
  { id: "presentations", label: "Презентации", color: "#2BB3B3" },
  { id: "marketing", label: "Цифровой маркетинг", color: "#E2A23A" },
  { id: "photo", label: "Фотография", color: "#C77B4E" },
  { id: "illustration", label: "Иллюстрация", color: "#D45D8A" },
  { id: "other", label: "Другое", color: "#9499A3" },
];

const CITIES = ["Актау", "Алматы", "Астана", "Шымкент", "Атырау", "Караганда", "Актобе", "Уральск"];

const LEVELS = [
  { id: "beginner", label: "Начальный" },
  { id: "intermediate", label: "Средний" },
  { id: "advanced", label: "Продвинутый" },
];

const TASK_FORMATS = [
  { id: "one_off", label: "Разовая задача" },
  { id: "project", label: "Проектная занятость" },
  { id: "full_time", label: "Постоянная вакансия" },
];

const ANALYSIS_DAILY_LIMIT = 5;

function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("ru-RU", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return iso;
  }
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "только что";
  if (min < 60) return `${min} мин назад`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} ч назад`;
  const days = Math.floor(hr / 24);
  return `${days} дн назад`;
}

// ----------------------------------------------------------------------------
// "БАЗА ДАННЫХ" — localStorage-обёртка
// ----------------------------------------------------------------------------

const DB_KEY = "skillbridge_db_v1";

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return seedDB();
}

function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn("Не удалось сохранить базу:", e);
  }
}

function seedDB() {
  const now = new Date();
  const iso = (daysAgo) => new Date(now.getTime() - daysAgo * 86400000).toISOString();

  const users = [
    {
      id: "u_demo_1",
      role: "user",
      email: "aigerim@example.kz",
      phone: "+7 701 111 22 33",
      password: "demo1234",
      name: "Айгерим Сатпаева",
      birthDate: "2005-03-12",
      city: "Актау",
      avatarColor: "#F2A93B",
      createdAt: iso(20),
      guardianConsent: false,
      publishConsent: true,
      moderationStatus: "approved",
      bio: "Делаю дизайн для локальных проектов и веду соцсети друзей.",
      readiness: "available",
      portfolio: [
        { id: uid("pf"), type: "file", kind: "image", name: "Обложка_паблика.png", size: 1.2, description: "Обложка для Instagram-паблика кофейни", addedAt: iso(20) },
        { id: uid("pf"), type: "link", kind: "behance", name: "behance.net/aigerim_design", description: "Подборка плакатов и сторис-шаблонов", addedAt: iso(19) },
        { id: uid("pf"), type: "file", kind: "doc", name: "Презентация_кейс.pptx", size: 4.8, description: "Кейс по ребрендингу школьного кружка", addedAt: iso(18) },
      ],
      competencyProfile: {
        status: "confirmed",
        generatedAt: iso(18),
        directions: [
          { categoryId: "design", level: "intermediate" },
          { categoryId: "smm", level: "intermediate" },
          { categoryId: "presentations", level: "beginner" },
        ],
        summary: "Уверенно работает с визуальным контентом для соцсетей: есть чувство композиции и цвета. Видна системность в подаче бренда, но пока мало завершённых коммерческих проектов.",
        recommendedServices: ["Дизайн постов и сторис для бизнеса", "Оформление афиш и баннеров", "Базовое ведение Instagram"],
        gaps: ["Добавьте больше примеров завершённых проектов с реальными клиентами", "Опишите вашу роль и задачи в каждой работе"],
        tags: ["instagram", "canva", "брендинг", "соцсети", "постеры"],
      },
      analysisRuns: [iso(18)],
    },
    {
      id: "u_demo_2",
      role: "user",
      email: "daniyar@example.kz",
      phone: "+7 702 333 44 55",
      password: "demo1234",
      name: "Данияр Жумабаев",
      birthDate: "2001-09-02",
      city: "Алматы",
      avatarColor: "#5B8DEF",
      createdAt: iso(35),
      guardianConsent: false,
      publishConsent: true,
      moderationStatus: "approved",
      bio: "Pet-проекты на React, учусь верстать адаптивные сайты.",
      readiness: "available",
      portfolio: [
        { id: uid("pf"), type: "link", kind: "github", name: "github.com/daniyar-dev", description: "3 учебных проекта на React и Node.js", addedAt: iso(30) },
        { id: uid("pf"), type: "link", kind: "site", name: "daniyar-portfolio.vercel.app", description: "Личный сайт-визитка", addedAt: iso(29) },
      ],
      competencyProfile: {
        status: "preliminary",
        generatedAt: iso(28),
        directions: [
          { categoryId: "dev", level: "beginner" },
        ],
        summary: "Базовое понимание фронтенд-разработки на React, есть несколько учебных проектов. Пока не хватает завершённых коммерческих кейсов.",
        recommendedServices: ["Лендинги на React", "Вёрстка по готовому макету"],
        gaps: ["Добавьте описание стека и вашей роли в каждом проекте", "Сделайте хотя бы один проект с реальным заказчиком"],
        tags: ["react", "javascript", "frontend", "вёрстка"],
      },
      analysisRuns: [iso(28)],
    },
    {
      id: "u_demo_3",
      role: "user",
      email: "asem@example.kz",
      phone: "+7 705 555 66 77",
      password: "demo1234",
      name: "Асем Нурланова",
      birthDate: "2008-01-20",
      city: "Актау",
      avatarColor: "#3FB68A",
      createdAt: iso(10),
      guardianConsent: true,
      guardianContact: "+7 701 999 00 11 (мама, Гульнара)",
      publishConsent: true,
      moderationStatus: "pending",
      bio: "Монтирую короткие видео для друзей и школьных проектов.",
      readiness: "available",
      portfolio: [
        { id: uid("pf"), type: "link", kind: "video", name: "youtube.com/@asem_edits", description: "Монтаж школьных видео-роликов", addedAt: iso(9) },
      ],
      competencyProfile: {
        status: "preliminary",
        generatedAt: iso(8),
        directions: [{ categoryId: "video", level: "beginner" }],
        summary: "Есть базовые навыки монтажа коротких видео. Портфолио пока небольшое.",
        recommendedServices: ["Монтаж коротких видео для соцсетей"],
        gaps: ["Добавьте больше примеров с разными типами монтажа"],
        tags: ["видео", "монтаж", "tiktok"],
      },
      analysisRuns: [iso(8)],
    },
  ];

  const businesses = [
    {
      id: "b_demo_1",
      role: "business",
      email: "hr@aktau-coffee.kz",
      phone: "+7 729 200 10 10",
      password: "demo1234",
      orgName: "Coffee Point Aktau",
      industry: "Кафе и рестораны",
      contactPerson: "Марат Есенов",
      city: "Актау",
      createdAt: iso(15),
      moderationStatus: "approved",
    },
    {
      id: "b_demo_2",
      role: "business",
      email: "info@mangistau-tech.kz",
      phone: "+7 729 300 20 20",
      password: "demo1234",
      orgName: "Mangistau Tech Hub",
      industry: "IT / стартап-акселератор",
      contactPerson: "Дина Калиева",
      city: "Актау",
      createdAt: iso(25),
      moderationStatus: "approved",
    },
  ];

  const admin = {
    id: "admin_1",
    role: "admin",
    email: "admin@skillbridge.kz",
    password: "admin1234",
    name: "Администратор пилота",
    createdAt: iso(40),
  };

  const opportunities = [
    {
      id: uid("op"),
      title: "Оформить ленту Instagram для кофейни",
      description: "Нужен дизайнер, который соберёт визуальный стиль для нашего паблика: 10 постов + 5 шаблонов сторис.",
      categoryId: "design",
      format: "one_off",
      budget: "60 000 – 90 000 ₸",
      city: "Актау",
      contact: "Марат Есенов, +7 729 200 10 10",
      source: "business",
      sourceLabel: "Coffee Point Aktau",
      businessId: "b_demo_1",
      status: "approved",
      createdAt: new Date(now.getTime() - 4 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 20 * 86400000).toISOString(),
      tags: ["instagram", "соцсети", "постеры", "брендинг"],
    },
    {
      id: uid("op"),
      title: "Сверстать лендинг для акселератора",
      description: "Простой одностраничный сайт на React с формой заявки для нового набора резидентов.",
      categoryId: "dev",
      format: "project",
      budget: "150 000 – 250 000 ₸",
      city: "Актау",
      contact: "Дина Калиева, +7 729 300 20 20",
      source: "business",
      sourceLabel: "Mangistau Tech Hub",
      businessId: "b_demo_2",
      status: "approved",
      createdAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 30 * 86400000).toISOString(),
      tags: ["react", "frontend", "вёрстка", "javascript"],
    },
    {
      id: uid("op"),
      title: "Junior Frontend-разработчик",
      description: "Ищем начинающего фронтенд-разработчика для участия в проектах акселератора на частичную занятость.",
      categoryId: "dev",
      format: "full_time",
      budget: "200 000 ₸ / мес",
      city: "Алматы",
      contact: "—",
      source: "hh",
      sourceLabel: "HeadHunter",
      originalUrl: "https://hh.kz/vacancy/000000",
      status: "approved",
      createdAt: new Date(now.getTime() - 1 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 14 * 86400000).toISOString(),
      tags: ["react", "javascript", "frontend"],
    },
    {
      id: uid("op"),
      title: "SMM-менеджер на проект",
      description: "Ведение трёх аккаунтов малого бизнеса: контент-план, публикации, базовая аналитика.",
      categoryId: "smm",
      format: "project",
      budget: "80 000 ₸ / мес",
      city: "Актау",
      contact: "—",
      source: "hh",
      sourceLabel: "HeadHunter",
      originalUrl: "https://hh.kz/vacancy/000001",
      status: "approved",
      createdAt: new Date(now.getTime() - 6 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 10 * 86400000).toISOString(),
      tags: ["соцсети", "instagram", "контент-план"],
    },
    {
      id: uid("op"),
      title: "Монтаж рекламных роликов для соцсетей",
      description: "Нужны короткие вертикальные видео для рекламы открытия нового зала.",
      categoryId: "video",
      format: "one_off",
      budget: "40 000 ₸",
      city: "Актау",
      contact: "Марат Есенов",
      source: "business",
      sourceLabel: "Coffee Point Aktau",
      businessId: "b_demo_1",
      status: "pending",
      createdAt: new Date(now.getTime() - 0.5 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 15 * 86400000).toISOString(),
      tags: ["видео", "монтаж", "реклама"],
    },
    {
      id: uid("op"),
      title: "Копирайтер для карточек товаров",
      description: "Нужно написать тексты для 50 карточек товаров в интернет-магазине одежды.",
      categoryId: "copy",
      format: "one_off",
      budget: "35 000 ₸",
      city: "Шымкент",
      contact: "—",
      source: "hh",
      sourceLabel: "HeadHunter",
      originalUrl: "https://hh.kz/vacancy/000002",
      status: "approved",
      createdAt: new Date(now.getTime() - 8 * 86400000).toISOString(),
      deadline: new Date(now.getTime() + 5 * 86400000).toISOString(),
      tags: ["копирайтинг", "тексты", "e-commerce"],
    },
  ];

  const contacts = [
    {
      id: uid("ct"),
      businessId: "b_demo_2",
      userId: "u_demo_2",
      message: "Здравствуйте! Видели ваше портфолио на GitHub — хотим обсудить участие в проекте лендинга для акселератора.",
      status: "pending",
      createdAt: new Date(now.getTime() - 1.2 * 86400000).toISOString(),
    },
  ];

  const moderationLog = [];

  const hhSync = {
    lastSyncAt: new Date(now.getTime() - 0.3 * 86400000).toISOString(),
    fetchedCount: 18,
    newCount: 2,
    errors: 0,
    status: "ok",
  };

  return {
    users,
    businesses,
    admin,
    opportunities,
    contacts,
    categories: CATEGORIES,
    categoryLinks: {
      design: ["design"], video: ["video"], copy: ["copy"], dev: ["dev"],
      smm: ["smm"], presentations: ["presentations"], marketing: ["marketing"],
      photo: ["photo"], illustration: ["illustration"], other: ["other"],
    },
    moderationLog,
    hhSync,
    notifications: [],
  };
}

// ----------------------------------------------------------------------------
// AI-АНАЛИЗ ПОРТФОЛИО — настоящий вызов LLM API (через прокси window.fetch к Anthropic)
// ----------------------------------------------------------------------------

const ANALYSIS_SYSTEM_PROMPT = `Ты — модуль AI-анализа платформы SkillBridge Kazakhstan. Платформа помогает молодым людям (14-35 лет) в Казахстане понять ценность своих цифровых навыков на основе портфолио.

Тебе дано описание материалов портфолио пользователя (названия файлов/ссылок и текстовые описания, которые добавил сам пользователь). Контента файлов и страниц по ссылкам у тебя нет — только метаданные и описания.

Проанализируй материалы и верни СТРОГО JSON (без markdown-разметки, без преамбулы, без пояснений до или после) со следующей структурой:

{
  "directions": [{"categoryId": "одно из: design,video,copy,dev,smm,presentations,marketing,photo,illustration,other", "level": "beginner|intermediate|advanced"}],
  "summary": "краткое резюме сильных сторон, 2-4 предложения, на русском языке, обращение на 'вы'",
  "recommendedServices": ["услуга 1", "услуга 2", "услуга 3"],
  "gaps": ["рекомендация по улучшению портфолио 1", "рекомендация 2"],
  "tags": ["тег1", "тег2", "тег3", "тег4", "тег5"]
}

Важно:
- Будь реалистичен и осторожен: это ПРЕДВАРИТЕЛЬНЫЕ рекомендации, не гарантия.
- Если материалов мало или они слабо описаны — честно отметь это в gaps, не приукрашивай.
- directions: 1-4 направления максимум, только те, что действительно подтверждаются материалами.
- tags: 4-7 ключевых слов на русском или общепринятых терминах (например английские названия инструментов допустимы).
- Никаких оценок личности, только анализ навыков по описанным материалам.
- Ответ ТОЛЬКО в виде JSON-объекта, ничего больше.`;

// АДРЕС ЭНДПОИНТА ДЛЯ AI-АНАЛИЗА.
// По умолчанию указывает напрямую на Anthropic API. Это работает только при запуске
// внутри среды артефактов Claude.ai (там запросы к api.anthropic.com проходят через
// встроенный прокси без необходимости в API-ключе на клиенте).
// Для реального продакшен-деплоя (отдельный хостинг, PWA на телефоне) замените это
// значение на адрес своего backend-прокси, который хранит API-ключ на сервере —
// см. server/README.md в комплекте поставки.
const AI_ANALYSIS_ENDPOINT = "https://api.anthropic.com/v1/messages";

// ----------------------------------------------------------------------------
// ЛОКАЛЬНАЯ ЭВРИСТИКА — запасной вариант, когда реальный AI-сервис недоступен
// (например, приложение запущено отдельно от среды артефактов Claude.ai без
// собственного backend-прокси). Анализирует ключевые слова в описаниях и типах
// файлов. Результат менее тонкий, чем настоящий AI-анализ, но честный и рабочий.
// ----------------------------------------------------------------------------

const HEURISTIC_KEYWORDS = {
  design: ["дизайн", "canva", "figma", "баннер", "афиш", "лого", "брендинг", "постер", "обложк"],
  video: ["видео", "монтаж", "ролик", "youtube", "tiktok", "premiere", "сапсат"],
  copy: ["текст", "копирайт", "статья", "пост", "карточк товар", "сценарий"],
  dev: ["react", "javascript", "код", "сайт", "github", "html", "css", "python", "вёрстк", "верстк"],
  smm: ["instagram", "соцсет", "смм", "smm", "контент-план", "паблик"],
  presentations: ["презентац", "pptx", "слайд", "pitch"],
  marketing: ["маркетинг", "реклама", "таргет", "продвижен"],
  photo: ["фото", "съёмк", "съемк", "lightroom"],
  illustration: ["иллюстрац", "рисун", "арт"],
};

function localHeuristicAnalysis(portfolioItems) {
  const scores = {};
  const allText = portfolioItems
    .map((i) => `${i.name} ${i.description || ""} ${i.kind}`.toLowerCase())
    .join(" ");

  Object.entries(HEURISTIC_KEYWORDS).forEach(([catId, keywords]) => {
    const matchCount = keywords.filter((kw) => allText.includes(kw)).length;
    if (matchCount > 0) scores[catId] = matchCount;
  });

  // Если ничего не распознано по ключевым словам — определяем по типу файлов
  if (Object.keys(scores).length === 0) {
    portfolioItems.forEach((item) => {
      if (item.kind === "image") scores.design = (scores.design || 0) + 1;
      else if (item.kind === "video") scores.video = (scores.video || 0) + 1;
      else if (item.kind === "github") scores.dev = (scores.dev || 0) + 1;
      else if (item.kind === "doc") scores.presentations = (scores.presentations || 0) + 1;
      else scores.other = (scores.other || 0) + 1;
    });
  }

  const sortedCats = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const totalItems = portfolioItems.length;
  const withDescriptions = portfolioItems.filter((i) => (i.description || "").trim().length > 8).length;

  const directions = sortedCats.map(([catId, count]) => ({
    categoryId: catId,
    level: totalItems >= 5 && withDescriptions >= 3 ? "intermediate" : "beginner",
  }));

  if (directions.length === 0) {
    directions.push({ categoryId: "other", level: "beginner" });
  }

  const catLabels = directions.map((d) => categoryById(d.categoryId).label).join(", ");
  const summary = `На основе названий и описаний ваших материалов мы предварительно определили направления: ${catLabels}. ` +
    `Это базовая оценка по ключевым словам — для более точного анализа полноценный AI-сервис должен быть подключён через серверный прокси (см. server/README.md).`;

  const gaps = [];
  if (withDescriptions < totalItems) gaps.push("Добавьте подробное описание к каждому материалу — это сильно повышает точность анализа.");
  if (totalItems < 3) gaps.push("Загрузите больше примеров работ для более полной картины.");
  gaps.push("Это упрощённый локальный анализ — для тонкой оценки подключите реальный AI-сервис через backend-прокси.");

  return {
    directions,
    summary,
    recommendedServices: directions.map((d) => `Услуги в направлении «${categoryById(d.categoryId).label}»`),
    gaps,
    tags: Array.from(new Set(portfolioItems.flatMap((i) => (i.description || "").toLowerCase().match(/[а-яёa-z]{4,}/g) || []))).slice(0, 6),
  };
}

async function runAIAnalysis(portfolioItems) {
  const materialsDescription = portfolioItems
    .map((item, i) => {
      const typeLabel = item.type === "file" ? `файл (${item.kind})` : `ссылка (${item.kind})`;
      return `${i + 1}. ${typeLabel} — "${item.name}". Описание от пользователя: ${item.description ? `"${item.description}"` : "(не указано)"}`;
    })
    .join("\n");

  const userMessage = `Материалы портфолио пользователя (${portfolioItems.length} шт.):\n\n${materialsDescription}\n\nСформируй профиль компетенций строго в формате JSON, как описано в системной инструкции.`;

  let response;
  let networkFailed = false;
  try {
    response = await fetch(AI_ANALYSIS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: ANALYSIS_SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }],
      }),
    });
  } catch (networkErr) {
    networkFailed = true;
  }

  // Если прямой вызов к Anthropic API недоступен (нет серверного ключа — типичная
  // ситуация при запуске приложения отдельно от среды артефактов Claude.ai),
  // используем локальную эвристику вместо падения с ошибкой. Это даёт честный,
  // но менее тонкий результат, и помечается флагом fallback для UI.
  const needsFallback = networkFailed || !response || !response.ok;

  if (needsFallback) {
    const result = localHeuristicAnalysis(portfolioItems);
    result.fallback = true;
    result.fallbackReason = networkFailed
      ? "Сетевая ошибка при обращении к AI-сервису."
      : `AI-сервис вернул код ${response.status} (вероятно, отсутствует серверный API-ключ).`;
    return result;
  }

  const data = await response.json();
  const textBlock = (data.content || []).find((b) => b.type === "text");
  if (!textBlock || !textBlock.text) {
    const result = localHeuristicAnalysis(portfolioItems);
    result.fallback = true;
    result.fallbackReason = "Пустой ответ от AI-сервиса.";
    return result;
  }

  let cleaned = textBlock.text.trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "");

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const result = localHeuristicAnalysis(portfolioItems);
    result.fallback = true;
    result.fallbackReason = "Не удалось разобрать ответ AI-сервиса.";
    return result;
  }

  if (!Array.isArray(parsed.directions)) parsed.directions = [];
  if (!Array.isArray(parsed.recommendedServices)) parsed.recommendedServices = [];
  if (!Array.isArray(parsed.gaps)) parsed.gaps = [];
  if (!Array.isArray(parsed.tags)) parsed.tags = [];
  if (typeof parsed.summary !== "string") parsed.summary = "";

  parsed.directions = parsed.directions
    .filter((d) => d && d.categoryId)
    .map((d) => ({
      categoryId: CATEGORIES.some((c) => c.id === d.categoryId) ? d.categoryId : "other",
      level: LEVELS.some((l) => l.id === d.level) ? d.level : "beginner",
    }))
    .slice(0, 4);

  return parsed;
}

// ----------------------------------------------------------------------------
// ПРОСТОЙ МАТЧИНГ
// ----------------------------------------------------------------------------

function computeMatchScore(profile, opportunity) {
  if (!profile || !profile.directions || profile.directions.length === 0) return 0;
  const userCategoryIds = new Set(profile.directions.map((d) => d.categoryId));
  const userTags = new Set((profile.tags || []).map((t) => t.toLowerCase()));

  let score = 0;
  if (userCategoryIds.has(opportunity.categoryId)) score += 60;

  const oppTags = (opportunity.tags || []).map((t) => t.toLowerCase());
  let tagMatches = 0;
  oppTags.forEach((t) => {
    if (userTags.has(t)) tagMatches += 1;
  });
  score += Math.min(tagMatches * 10, 40);

  return Math.min(score, 100);
}

// ----------------------------------------------------------------------------
// ГЛОБАЛЬНЫЙ КОНТЕКСТ ПРИЛОЖЕНИЯ
// ----------------------------------------------------------------------------

const AppContext = createContext(null);
function useApp() {
  return useContext(AppContext);
}

// ============================================================================
// ИКОНКИ (минимальный inline SVG-набор, без внешних зависимостей)
// ============================================================================

const Icon = ({ name, size = 18, color = "currentColor", strokeWidth = 1.8, className }) => {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", className };
  const paths = {
    home: <><path d="M3 11l9-7 9 7"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></>,
    upload: <><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/></>,
    sparkles: <><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/><path d="M19 16l.7 2.1L22 19l-2.1.7L19 22l-.7-2.1L16 19l2.1-.7L19 16z"/></>,
    target: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.6" fill={color}/></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.69 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    users: <><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 3-5.5 6-5.5s6 2 6 5.5"/><path d="M16.5 5.5A3 3 0 1 1 17 11.4"/><path d="M21 20c0-2.8-2-4.6-4.4-5.3"/></>,
    plus: <><path d="M12 5v14"/><path d="M5 12h14"/></>,
    x: <><path d="M18 6L6 18"/><path d="M6 6l12 12"/></>,
    check: <path d="M20 6L9 17l-5-5"/>,
    chevronRight: <path d="M9 18l6-6-6-6"/>,
    chevronDown: <path d="M6 9l6 6 6-6"/>,
    chevronLeft: <path d="M15 18l-6-6 6-6"/>,
    trash: <><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></>,
    link: <><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><path d="M8 12h8"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></>,
    eye: <><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a18.7 18.7 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></>,
    bell: <><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></>,
    shield: <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/>,
    refresh: <><path d="M21 2v6h-6"/><path d="M3 22v-6h6"/><path d="M21 8a9 9 0 0 0-15-6.7L3 4"/><path d="M3 16a9 9 0 0 0 15 6.7L21 20"/></>,
    alertTriangle: <><path d="M10.3 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></>,
    info: <><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></>,
    mapPin: <><path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
    clock: <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>,
    filter: <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>,
    download: <><path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></>,
    smartphone: <><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></>,
    star: <path d="M12 2l3 7 7 .6-5.2 4.6 1.7 7-6.5-4-6.5 4 1.7-7L1.5 9.6 8.5 9z"/>,
    mail: <><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></>,
    arrowRight: <><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4"/><path d="M9 8h0"/><path d="M9 12h0"/><path d="M15 8h0"/><path d="M15 12h0"/></>,
    barChart: <><path d="M3 21h18"/><path d="M7 21V10"/><path d="M12 21V4"/><path d="M17 21v-7"/></>,
    layers: <><path d="M12 2l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 17l9 5 9-5"/></>,
    messageCircle: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>,
    globe: <><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></>,
    play: <path d="M5 3l16 9-16 9V3z"/>,
    moreVertical: <><circle cx="12" cy="5" r="1.2" fill={color}/><circle cx="12" cy="12" r="1.2" fill={color}/><circle cx="12" cy="19" r="1.2" fill={color}/></>,
  };
  return <svg {...common}>{paths[name] || null}</svg>;
};

// ============================================================================
// ОБЩИЕ UI-КОМПОНЕНТЫ
// ============================================================================

function Button({ children, variant = "primary", size = "md", icon, iconRight, full, disabled, loading, onClick, type = "button", style }) {
  const sizes = {
    sm: { padding: "7px 14px", fontSize: 13, gap: 6, radius: 9 },
    md: { padding: "11px 18px", fontSize: 14.5, gap: 7, radius: 10 },
    lg: { padding: "14px 24px", fontSize: 15.5, gap: 8, radius: 12 },
  };
  const variants = {
    primary: { background: "var(--ink)", color: "var(--canvas)", border: "1px solid var(--ink)" },
    amber: { background: "var(--amber)", color: "var(--ink)", border: "1px solid var(--amber)" },
    secondary: { background: "var(--paper)", color: "var(--ink)", border: "1px solid var(--line)" },
    ghost: { background: "transparent", color: "var(--ink)", border: "1px solid transparent" },
    danger: { background: "var(--paper)", color: "var(--coral)", border: "1px solid var(--coral)" },
    subtle: { background: "var(--canvas-2)", color: "var(--ink)", border: "1px solid transparent" },
  };
  const s = sizes[size];
  const v = variants[variant];
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        gap: s.gap, padding: s.padding, fontSize: s.fontSize, fontWeight: 600,
        borderRadius: s.radius, ...v, width: full ? "100%" : undefined,
        opacity: disabled ? 0.5 : 1, transition: "transform 0.12s ease, opacity 0.15s ease, background 0.15s ease",
        whiteSpace: "nowrap", ...style,
      }}
      onMouseDown={(e) => { if (!disabled) e.currentTarget.style.transform = "scale(0.97)"; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
    >
      {loading ? <Icon name="refresh" size={s.fontSize + 2} className="sb-spin" /> : (icon ? <Icon name={icon} size={s.fontSize + 2} /> : null)}
      <span>{children}</span>
      {!loading && iconRight ? <Icon name={iconRight} size={s.fontSize + 2} /> : null}
    </button>
  );
}

function Tag({ children, color = "var(--ink)", bg = "var(--canvas-2)", size = "md", onRemove }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: bg, color, fontSize: size === "sm" ? 11.5 : 12.5, fontWeight: 600,
      padding: size === "sm" ? "3px 9px" : "4px 11px", borderRadius: 999, lineHeight: 1.5,
    }}>
      {children}
      {onRemove && (
        <button onClick={onRemove} style={{ background: "none", border: "none", padding: 0, display: "flex", color, opacity: 0.6 }}>
          <Icon name="x" size={11} />
        </button>
      )}
    </span>
  );
}

function CategoryTag({ categoryId, level, size = "md" }) {
  const cat = categoryById(categoryId);
  const levelLabel = LEVELS.find((l) => l.id === level)?.label;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 7,
      background: `${cat.color}1A`, color: cat.color, fontWeight: 700,
      fontSize: size === "sm" ? 11.5 : 12.5, padding: size === "sm" ? "4px 10px" : "5px 12px",
      borderRadius: 999, border: `1px solid ${cat.color}33`,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cat.color, flexShrink: 0 }} />
      {cat.label}
      {levelLabel && <span style={{ opacity: 0.7, fontWeight: 500 }}>· {levelLabel}</span>}
    </span>
  );
}

function Card({ children, padding = 22, style, onClick, hover }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: "var(--paper)", borderRadius: "var(--radius)", padding,
        border: "1px solid var(--line)",
        boxShadow: hovered ? "var(--shadow-2)" : "var(--shadow-1)",
        transform: hovered ? "translateY(-2px)" : "none",
        transition: "box-shadow 0.18s ease, transform 0.18s ease",
        cursor: onClick ? "pointer" : "default",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral: { bg: "var(--canvas-2)", fg: "var(--muted)" },
    success: { bg: "#E4F5EE", fg: "#1F8F66" },
    warning: { bg: "#FCEFD9", fg: "#B5760D" },
    danger: { bg: "#FBE6E2", fg: "#C23F2D" },
    info: { bg: "#E7EEFB", fg: "#3A66C2" },
  };
  const t = tones[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: t.bg, color: t.fg, fontWeight: 700, fontSize: 11.5, padding: "4px 10px", borderRadius: 999 }}>
      {children}
    </span>
  );
}

function ProgressBar({ value, max = 100, color = "var(--amber)", height = 8 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div style={{ background: "var(--canvas-2)", borderRadius: 999, height, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 999, transition: "width 0.5s ease" }} />
    </div>
  );
}

function Field({ label, hint, error, required, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      {label && (
        <label style={{ display: "block", fontSize: 13.5, fontWeight: 700, marginBottom: 7, color: "var(--ink)" }}>
          {label} {required && <span style={{ color: "var(--coral)" }}>*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>{hint}</p>}
      {error && <p style={{ fontSize: 12.5, color: "var(--coral)", marginTop: 6, fontWeight: 600 }}>{error}</p>}
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "11px 14px", fontSize: 14.5, border: "1px solid var(--line)",
  borderRadius: 10, background: "var(--paper)", color: "var(--ink)", outline: "none",
};

function TextInput(props) {
  const { error, style, ...rest } = props;
  return <input {...rest} style={{ ...inputStyle, borderColor: error ? "var(--coral)" : "var(--line)", ...style }} />;
}

function TextArea(props) {
  const { error, style, ...rest } = props;
  return <textarea {...rest} style={{ ...inputStyle, borderColor: error ? "var(--coral)" : "var(--line)", resize: "vertical", minHeight: 90, fontFamily: "var(--font-body)", ...style }} />;
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={onChange} style={{
      ...inputStyle, appearance: "none",
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
      backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center", paddingRight: 36,
    }}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
      <div>
        {label && <p style={{ fontWeight: 700, fontSize: 14.5, marginBottom: description ? 3 : 0 }}>{label}</p>}
        {description && <p style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5 }}>{description}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        style={{
          width: 46, height: 27, borderRadius: 999, border: "none", flexShrink: 0,
          background: checked ? "var(--mint)" : "var(--canvas-2)", position: "relative", transition: "background 0.2s ease",
        }}
      >
        <span style={{
          position: "absolute", top: 3, left: checked ? 22 : 3, width: 21, height: 21, borderRadius: "50%",
          background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.25)", transition: "left 0.2s ease",
        }} />
      </button>
    </div>
  );
}

function Modal({ open, onClose, title, children, width = 520, footer }) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(26,35,51,0.55)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
        animation: "sb-fade 0.15s ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--paper)", borderRadius: 18, width: "100%", maxWidth: width,
          maxHeight: "88vh", overflowY: "auto", boxShadow: "var(--shadow-3)",
          animation: "sb-rise 0.2s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid var(--line)", position: "sticky", top: 0, background: "var(--paper)", zIndex: 1 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "var(--canvas-2)", border: "none", borderRadius: 8, padding: 6, display: "flex" }}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
        {footer && <div style={{ padding: "16px 24px", borderTop: "1px solid var(--line)", display: "flex", justifyContent: "flex-end", gap: 10 }}>{footer}</div>}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// TOAST / УВЕДОМЛЕНИЯ
// ----------------------------------------------------------------------------

function ToastHost({ toasts, onDismiss }) {
  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 2000, display: "flex", flexDirection: "column", gap: 10, maxWidth: 360 }}>
      {toasts.map((t) => (
        <div key={t.id} style={{
          background: "var(--ink)", color: "var(--canvas)", padding: "13px 16px", borderRadius: 12,
          boxShadow: "var(--shadow-3)", display: "flex", alignItems: "flex-start", gap: 10, animation: "sb-rise 0.25s ease",
        }}>
          <div style={{ marginTop: 1, color: t.tone === "error" ? "var(--coral)" : t.tone === "success" ? "var(--mint)" : "var(--amber)" }}>
            <Icon name={t.tone === "error" ? "alertTriangle" : t.tone === "success" ? "check" : "info"} size={17} />
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.45, flex: 1 }}>{t.message}</p>
          <button onClick={() => onDismiss(t.id)} style={{ background: "none", border: "none", color: "var(--canvas)", opacity: 0.6, padding: 0 }}>
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// ЛЭЙАУТ: ШАПКА ДЛЯ ГОСТЕЙ
// ============================================================================

function GuestHeader({ nav, current }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    { id: "home", label: "Главная" },
    { id: "catalog", label: "Каталог специалистов" },
    { id: "about", label: "О проекте" },
    { id: "faq", label: "FAQ" },
  ];
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(247,245,240,0.92)", backdropFilter: "blur(10px)", borderBottom: "1px solid var(--line)" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button onClick={() => nav("home")} style={{ display: "flex", alignItems: "center", gap: 9, background: "none", border: "none" }}>
          <span style={{ width: 32, height: 32, borderRadius: 9, background: "var(--ink)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="layers" size={17} color="var(--amber)" />
          </span>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17.5, color: "var(--ink)" }}>SkillBridge</span>
        </button>

        <nav style={{ display: "none", gap: 28, alignItems: "center" }} className="sb-desktop-nav">
          {links.map((l) => (
            <button key={l.id} onClick={() => nav(l.id)} style={{
              background: "none", border: "none", fontSize: 14.5, fontWeight: 600,
              color: current === l.id ? "var(--ink)" : "var(--muted)", padding: "6px 2px",
              borderBottom: current === l.id ? "2px solid var(--amber)" : "2px solid transparent",
            }}>{l.label}</button>
          ))}
        </nav>

        <div style={{ display: "none", gap: 10 }} className="sb-desktop-nav">
          <Button variant="ghost" size="sm" onClick={() => nav("login")}>Войти</Button>
          <Button variant="amber" size="sm" onClick={() => nav("register")}>Регистрация</Button>
        </div>

        <button className="sb-mobile-only" onClick={() => setMenuOpen(!menuOpen)} style={{ background: "var(--canvas-2)", border: "none", borderRadius: 9, padding: 8, display: "flex" }}>
          <Icon name={menuOpen ? "x" : "grid"} size={19} />
        </button>
      </div>

      {menuOpen && (
        <div className="sb-mobile-only" style={{ borderTop: "1px solid var(--line)", padding: 16, display: "flex", flexDirection: "column", gap: 4 }}>
          {links.map((l) => (
            <button key={l.id} onClick={() => { nav(l.id); setMenuOpen(false); }} style={{
              textAlign: "left", background: current === l.id ? "var(--canvas-2)" : "none", border: "none",
              padding: "11px 12px", borderRadius: 9, fontSize: 15, fontWeight: 600, color: "var(--ink)",
            }}>{l.label}</button>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Button variant="secondary" size="md" full onClick={() => { nav("login"); setMenuOpen(false); }}>Войти</Button>
            <Button variant="amber" size="md" full onClick={() => { nav("register"); setMenuOpen(false); }}>Регистрация</Button>
          </div>
        </div>
      )}
    </header>
  );
}

function GuestFooter({ nav }) {
  return (
    <footer style={{ background: "var(--ink)", color: "var(--canvas)", padding: "48px 20px 32px", marginTop: 60 }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 40, justifyContent: "space-between" }}>
          <div style={{ maxWidth: 320 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
              <span style={{ width: 28, height: 28, borderRadius: 8, background: "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name="layers" size={15} color="var(--ink)" />
              </span>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16 }}>SkillBridge Kazakhstan</span>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, opacity: 0.65 }}>
              Платформа реализуется в рамках грантовой программы «Тәуелсіздік ұрпақтары».
              Сервис помогает увидеть навыки — окончательное решение о найме принимает бизнес.
            </p>
          </div>
          <div style={{ display: "flex", gap: 48, flexWrap: "wrap" }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 13, opacity: 0.5, marginBottom: 12, letterSpacing: "0.04em" }}>ПЛАТФОРМА</p>
              {["О проекте", "Каталог специалистов", "FAQ"].map((t) => (
                <button key={t} onClick={() => nav(t === "О проекте" ? "about" : t === "FAQ" ? "faq" : "catalog")} style={{ display: "block", background: "none", border: "none", color: "var(--canvas)", opacity: 0.75, fontSize: 13.5, marginBottom: 10, textAlign: "left" }}>{t}</button>
              ))}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 13, opacity: 0.5, marginBottom: 12, letterSpacing: "0.04em" }}>УЧАСТНИКАМ</p>
              <button onClick={() => nav("register")} style={{ display: "block", background: "none", border: "none", color: "var(--canvas)", opacity: 0.75, fontSize: 13.5, marginBottom: 10, textAlign: "left" }}>Регистрация специалиста</button>
              <button onClick={() => nav("register")} style={{ display: "block", background: "none", border: "none", color: "var(--canvas)", opacity: 0.75, fontSize: 13.5, marginBottom: 10, textAlign: "left" }}>Подать задачу как бизнес</button>
            </div>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(247,245,240,0.12)", marginTop: 36, paddingTop: 20, fontSize: 12, opacity: 0.45 }}>
          © {new Date().getFullYear()} SkillBridge Kazakhstan · Прототип MVP · Платформа не гарантирует трудоустройство
        </div>
      </div>
    </footer>
  );
}

// ============================================================================
// ГЛАВНАЯ СТРАНИЦА (ГОСТЬ)
// ============================================================================

function ConstellationHero() {
  // Сигнатурный элемент: созвездие навыков — узлы соединяются линиями,
  // символизируя профиль компетенций, формирующийся из разрозненных материалов портфолио
  const nodes = [
    { x: 60, y: 70, label: "Дизайн", color: "#F2A93B" },
    { x: 200, y: 35, label: "Видео", color: "#E25C4A" },
    { x: 330, y: 90, label: "Код", color: "#5B8DEF" },
    { x: 120, y: 175, label: "Тексты", color: "#3FB68A" },
    { x: 280, y: 195, label: "Соцсети", color: "#B07CD6" },
    { x: 380, y: 30, label: "", color: "#2BB3B3" },
  ];
  const edges = [[0,1],[1,2],[0,3],[3,4],[1,5],[2,5],[3,2]];
  return (
    <svg viewBox="0 0 420 230" style={{ width: "100%", maxWidth: 460, height: "auto" }}>
      {edges.map(([a, b], i) => (
        <line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y}
          stroke="rgba(247,245,240,0.18)" strokeWidth="1.4" />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="22" fill={n.color} opacity="0.16">
            <animate attributeName="r" values="20;26;20" dur={`${3 + i * 0.4}s`} repeatCount="indefinite" />
          </circle>
          <circle cx={n.x} cy={n.y} r="9" fill={n.color} />
          {n.label && (
            <text x={n.x} y={n.y + 34} textAnchor="middle" fill="#F7F5F0" fontSize="12" fontFamily="Inter, sans-serif" fontWeight="600" opacity="0.85">{n.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

function HomePage({ nav, db }) {
  const publicCount = db.users.filter((u) => u.publishConsent && u.moderationStatus === "approved").length;
  const oppCount = db.opportunities.filter((o) => o.status === "approved").length;
  return (
    <div>
      <section style={{ background: "var(--ink)", color: "var(--canvas)", padding: "0 20px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 0 70px", display: "flex", gap: 48, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 420px", minWidth: 300 }}>
            <Badge tone="warning"><Icon name="sparkles" size={12} /> Пилот в Мангистауской области</Badge>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 50px)", fontWeight: 700, lineHeight: 1.08, marginTop: 18, marginBottom: 18 }}>
              Покажите, что вы умеете.<br/>Мы поможем это <span style={{ color: "var(--amber)" }}>увидеть и назвать</span>.
            </h1>
            <p style={{ fontSize: 16.5, lineHeight: 1.6, opacity: 0.78, maxWidth: 520, marginBottom: 30 }}>
              Загрузите примеры своих работ — тексты, дизайн, видео, код, ссылки на профили. SkillBridge соберёт из них профиль ваших цифровых навыков и подскажет, кому вы можете быть полезны уже сейчас.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Button variant="amber" size="lg" iconRight="arrowRight" onClick={() => nav("register")}>Начать бесплатно</Button>
              <Button variant="secondary" size="lg" style={{ background: "transparent", color: "var(--canvas)", borderColor: "rgba(247,245,240,0.3)" }} onClick={() => nav("catalog")}>Смотреть каталог</Button>
            </div>
            <div style={{ display: "flex", gap: 28, marginTop: 36, flexWrap: "wrap" }}>
              <div><p style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-display)" }}>{publicCount}+</p><p style={{ fontSize: 12.5, opacity: 0.6 }}>профилей в каталоге</p></div>
              <div><p style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-display)" }}>{oppCount}+</p><p style={{ fontSize: 12.5, opacity: 0.6 }}>открытых возможностей</p></div>
              <div><p style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-display)" }}>14–35</p><p style={{ fontSize: 12.5, opacity: 0.6 }}>лет — наша аудитория</p></div>
            </div>
          </div>
          <div style={{ flex: "1 1 360px", display: "flex", justifyContent: "center" }}>
            <ConstellationHero />
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 20px" }}>
        <p style={{ fontWeight: 700, color: "var(--amber-deep)", fontSize: 13, letterSpacing: "0.05em", marginBottom: 10 }}>КАК ЭТО РАБОТАЕТ</p>
        <h2 style={{ fontSize: "clamp(24px, 3.5vw, 32px)", marginBottom: 36, maxWidth: 600 }}>Путь от портфолио до первого отклика</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 18 }}>
          {[
            { icon: "upload", title: "Загрузите портфолио", desc: "Файлы, ссылки на GitHub, Behance, соцсети — что угодно, что показывает вашу работу." },
            { icon: "sparkles", title: "AI соберёт профиль", desc: "Алгоритм проанализирует материалы и предложит направления, уровень и теги." },
            { icon: "edit", title: "Скорректируйте вручную", desc: "Это только рекомендации — вы можете изменить и дополнить профиль сами." },
            { icon: "target", title: "Получите подходящие задачи", desc: "Платформа покажет вакансии и задачи от бизнеса, подходящие именно вам." },
          ].map((s, i) => (
            <Card key={i} hover>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: "var(--canvas-2)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <Icon name={s.icon} size={20} color="var(--amber-deep)" />
              </div>
              <h3 style={{ fontSize: 16, marginBottom: 8 }}>{s.title}</h3>
              <p style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section style={{ background: "var(--canvas-2)", padding: "56px 20px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", display: "flex", gap: 30, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 360px" }}>
            <h2 style={{ fontSize: "clamp(22px, 3vw, 28px)", marginBottom: 14 }}>Честно: это рекомендации, а не гарантия</h2>
            <p style={{ fontSize: 14.5, color: "var(--muted)", lineHeight: 1.65, maxWidth: 540 }}>
              Платформа не обещает трудоустройство. AI-анализ — это предварительная оценка на основе того, что вы загрузили, и вы всегда можете скорректировать профиль вручную. Решение о сотрудничестве — за бизнесом и за вами.
            </p>
          </div>
          <div style={{ flex: "1 1 280px", display: "flex", gap: 14 }}>
            <Card style={{ flex: 1 }} padding={18}>
              <Icon name="shield" size={20} color="var(--mint)" />
              <p style={{ fontWeight: 700, fontSize: 13.5, marginTop: 10 }}>Публикация только с согласия</p>
            </Card>
            <Card style={{ flex: 1 }} padding={18}>
              <Icon name="edit" size={20} color="var(--amber-deep)" />
              <p style={{ fontWeight: 700, fontSize: 13.5, marginTop: 10 }}>Профиль можно править</p>
            </Card>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
        <h2 style={{ fontSize: "clamp(24px, 3.5vw, 32px)", marginBottom: 14 }}>Готовы узнать, что говорят о вас ваши работы?</h2>
        <p style={{ color: "var(--muted)", marginBottom: 26 }}>Регистрация занимает меньше двух минут.</p>
        <Button variant="amber" size="lg" iconRight="arrowRight" onClick={() => nav("register")}>Создать профиль</Button>
      </section>
    </div>
  );
}

function AboutPage() {
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "60px 20px 80px" }}>
      <p style={{ fontWeight: 700, color: "var(--amber-deep)", fontSize: 13, letterSpacing: "0.05em", marginBottom: 10 }}>О ПРОЕКТЕ</p>
      <h1 style={{ fontSize: "clamp(28px, 4vw, 38px)", marginBottom: 22 }}>SkillBridge Kazakhstan</h1>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-2)", marginBottom: 18 }}>
        SkillBridge Kazakhstan — веб-платформа, которая помогает молодым людям 14–35 лет понять ценность своих цифровых навыков. Вы загружаете примеры своих работ, а платформа с помощью искусственного интеллекта анализирует материалы и формирует профиль компетенций: сильные стороны, рекомендации по улучшению, подходящие направления услуг.
      </p>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-2)", marginBottom: 18 }}>
        Далее профиль сопоставляется с базой открытых вакансий и задач, размещённых на платформе, а пользователь по желанию может попасть в публичный каталог молодых специалистов, видимый локальному бизнесу.
      </p>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-2)", marginBottom: 32 }}>
        Проект реализуется при грантовой поддержке программы «Тәуелсіздік ұрпақтары» как пилот в Мангистауской области.
      </p>
      <Card>
        <h3 style={{ fontSize: 16, marginBottom: 14 }}>Принципы платформы</h3>
        {[
          "Платформа не гарантирует трудоустройство — мы помогаем показать навыки, а не обещаем работу.",
          "Результаты AI-анализа — это предварительные рекомендации, которые можно скорректировать вручную.",
          "Публикация профиля в каталоге происходит только после явного согласия, которое можно отозвать в любой момент.",
          "Вакансии собираются только легальными способами: официальный API, партнёрства или ручной ввод.",
        ].map((t, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 12, alignItems: "flex-start" }}>
            <Icon name="check" size={16} color="var(--mint)" />
            <p style={{ fontSize: 14, lineHeight: 1.55, color: "var(--ink-2)" }}>{t}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

function FAQPage() {
  const [openIdx, setOpenIdx] = useState(0);
  const items = [
    { q: "Платформа гарантирует, что я найду работу?", a: "Нет. SkillBridge — это инструмент, который помогает показать ваши навыки бизнесу и подобрать подходящие задачи. Окончательное решение о сотрудничестве принимают вы и представитель бизнеса." },
    { q: "Как работает AI-анализ портфолио?", a: "Вы загружаете файлы и ссылки с короткими описаниями. Система передаёт эти описания во внешнюю языковую модель, которая формирует профиль: направления, уровень, теги и рекомендации. Это предварительный результат — вы можете скорректировать его вручную." },
    { q: "Сколько раз я могу запустить анализ?", a: "На MVP действует лимит — не более 5 запусков анализа в сутки на одного пользователя. Это ограничение нужно для контроля расходов на внешний API." },
    { q: "Мне меньше 18 лет — я могу зарегистрироваться?", a: "Да, но при регистрации потребуется согласие законного представителя — чек-бокс с подтверждением и контактом представителя. Без этого профиль не будет активирован." },
    { q: "Кто видит мой профиль?", a: "Ваш профиль попадает в публичный каталог только если вы сами включите соответствующую настройку и профиль пройдёт модерацию. Личные контактные данные никогда не показываются напрямую — связь происходит через платформу." },
    { q: "Откуда берутся вакансии на платформе?", a: "Из трёх источников: официальный API HeadHunter, ручной ввод администратором и форма подачи задач от локального бизнеса. Мы не собираем данные с площадок без официального API." },
    { q: "Можно ли удалить свой аккаунт и данные?", a: "Да, в настройках личного кабинета можно запросить полное удаление аккаунта и связанных данных." },
  ];
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "60px 20px 80px" }}>
      <p style={{ fontWeight: 700, color: "var(--amber-deep)", fontSize: 13, letterSpacing: "0.05em", marginBottom: 10 }}>ЧАСТЫЕ ВОПРОСЫ</p>
      <h1 style={{ fontSize: "clamp(28px, 4vw, 36px)", marginBottom: 30 }}>FAQ</h1>
      {items.map((it, i) => (
        <div key={i} style={{ borderBottom: "1px solid var(--line)" }}>
          <button onClick={() => setOpenIdx(openIdx === i ? -1 : i)} style={{
            width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
            background: "none", border: "none", padding: "18px 2px", textAlign: "left",
          }}>
            <span style={{ fontWeight: 700, fontSize: 15.5 }}>{it.q}</span>
            <Icon name={openIdx === i ? "chevronDown" : "chevronRight"} size={18} color="var(--muted)" />
          </button>
          {openIdx === i && <p style={{ padding: "0 2px 20px", color: "var(--muted)", fontSize: 14.5, lineHeight: 1.65 }}>{it.a}</p>}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// РЕГИСТРАЦИЯ / ВХОД
// ============================================================================

function calcAge(birthDate) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

function RegisterPage({ nav, db, setDB, login, toast }) {
  const [role, setRole] = useState("user");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "", birthDate: "", city: "Актау", email: "", phone: "", password: "",
    guardianConsent: false, guardianContact: "",
    orgName: "", industry: "", contactPerson: "",
    agreeTerms: false,
  });
  const [errors, setErrors] = useState({});
  const age = calcAge(form.birthDate);
  const isMinor = age !== null && age < 18;

  function update(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function validateStep1() {
    const e = {};
    if (role === "user") {
      if (!form.name.trim()) e.name = "Укажите имя";
      if (!form.birthDate) e.birthDate = "Укажите дату рождения";
      else if (age < 14) e.birthDate = "Регистрация доступна с 14 лет";
    } else {
      if (!form.orgName.trim()) e.orgName = "Укажите название организации";
      if (!form.contactPerson.trim()) e.contactPerson = "Укажите контактное лицо";
    }
    if (!form.email.trim() && !form.phone.trim()) e.email = "Укажите email или телефон";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function validateStep2() {
    const e = {};
    if (form.password.length < 6) e.password = "Минимум 6 символов";
    if (isMinor && (!form.guardianConsent || !form.guardianContact.trim())) {
      e.guardian = "Без согласия и контакта представителя профиль не будет активирован";
    }
    if (!form.agreeTerms) e.terms = "Необходимо согласие с условиями использования";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function submit() {
    if (!validateStep2()) return;
    if (role === "user") {
      const newUser = {
        id: uid("u"), role: "user", email: form.email, phone: form.phone, password: form.password,
        name: form.name, birthDate: form.birthDate, city: form.city, avatarColor: "#5B8DEF",
        createdAt: new Date().toISOString(), guardianConsent: isMinor, guardianContact: isMinor ? form.guardianContact : undefined,
        publishConsent: false, moderationStatus: "pending", bio: "", readiness: "available",
        portfolio: [], competencyProfile: null, analysisRuns: [],
      };
      setDB((d) => ({ ...d, users: [...d.users, newUser] }));
      toast(isMinor ? "Аккаунт создан. Профиль будет активирован после подтверждения согласия представителя." : "Аккаунт создан. Добро пожаловать!", "success");
      login({ ...newUser });
    } else {
      const newBiz = {
        id: uid("b"), role: "business", email: form.email, phone: form.phone, password: form.password,
        orgName: form.orgName, industry: form.industry, contactPerson: form.contactPerson, city: form.city,
        createdAt: new Date().toISOString(), moderationStatus: "approved",
      };
      setDB((d) => ({ ...d, businesses: [...d.businesses, newBiz] }));
      toast("Аккаунт бизнеса создан.", "success");
      login({ ...newBiz });
    }
  }

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "48px 20px 80px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Создать аккаунт</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28, fontSize: 14.5 }}>Шаг {step} из 2</p>

      {step === 1 && (
        <Card>
          <Field label="Кто вы?" required>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button onClick={() => setRole("user")} style={{
                padding: "16px 14px", borderRadius: 12, textAlign: "left",
                border: role === "user" ? "2px solid var(--amber)" : "1px solid var(--line)",
                background: role === "user" ? "#FCF3DF" : "var(--paper)",
              }}>
                <Icon name="user" size={20} color="var(--amber-deep)" />
                <p style={{ fontWeight: 700, fontSize: 14.5, marginTop: 8 }}>Молодой специалист</p>
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Хочу показать навыки</p>
              </button>
              <button onClick={() => setRole("business")} style={{
                padding: "16px 14px", borderRadius: 12, textAlign: "left",
                border: role === "business" ? "2px solid var(--amber)" : "1px solid var(--line)",
                background: role === "business" ? "#FCF3DF" : "var(--paper)",
              }}>
                <Icon name="building" size={20} color="var(--amber-deep)" />
                <p style={{ fontWeight: 700, fontSize: 14.5, marginTop: 8 }}>Представитель бизнеса</p>
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Хочу найти специалиста</p>
              </button>
            </div>
          </Field>

          {role === "user" ? (
            <>
              <Field label="Имя и фамилия" required error={errors.name}>
                <TextInput value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Например, Айгерим Сатпаева" error={errors.name} />
              </Field>
              <Field label="Дата рождения" required error={errors.birthDate}>
                <TextInput type="date" value={form.birthDate} onChange={(e) => update("birthDate", e.target.value)} error={errors.birthDate} />
              </Field>
              {isMinor && age >= 14 && (
                <div style={{ background: "#FCF3DF", borderRadius: 10, padding: "10px 14px", marginBottom: 18, display: "flex", gap: 9 }}>
                  <Icon name="info" size={16} color="var(--amber-deep)" />
                  <p style={{ fontSize: 12.5, color: "#7A5410", lineHeight: 1.5 }}>Вам {age} лет — на следующем шаге понадобится согласие законного представителя.</p>
                </div>
              )}
              <Field label="Город">
                <Select value={form.city} onChange={(e) => update("city", e.target.value)} options={CITIES.map((c) => ({ value: c, label: c }))} />
              </Field>
            </>
          ) : (
            <>
              <Field label="Название организации" required error={errors.orgName}>
                <TextInput value={form.orgName} onChange={(e) => update("orgName", e.target.value)} placeholder="Например, Coffee Point Aktau" error={errors.orgName} />
              </Field>
              <Field label="Сфера деятельности">
                <TextInput value={form.industry} onChange={(e) => update("industry", e.target.value)} placeholder="Например, кафе и рестораны" />
              </Field>
              <Field label="Контактное лицо" required error={errors.contactPerson}>
                <TextInput value={form.contactPerson} onChange={(e) => update("contactPerson", e.target.value)} placeholder="Имя и фамилия" error={errors.contactPerson} />
              </Field>
              <Field label="Город">
                <Select value={form.city} onChange={(e) => update("city", e.target.value)} options={CITIES.map((c) => ({ value: c, label: c }))} />
              </Field>
            </>
          )}

          <Field label="Email" error={errors.email}>
            <TextInput type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.kz" error={errors.email} />
          </Field>
          <Field label="Телефон" hint="Укажите email или телефон (можно оба)">
            <TextInput type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+7 7__ ___ __ __" />
          </Field>

          <Button variant="amber" full size="lg" onClick={() => validateStep1() && setStep(2)}>Далее</Button>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <Field label="Придумайте пароль" required error={errors.password}>
            <TextInput type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Минимум 6 символов" error={errors.password} />
          </Field>

          {isMinor && (
            <div style={{ background: "var(--canvas-2)", borderRadius: 12, padding: 16, marginBottom: 18 }}>
              <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Согласие законного представителя</p>
              <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12, cursor: "pointer" }}>
                <input type="checkbox" checked={form.guardianConsent} onChange={(e) => update("guardianConsent", e.target.checked)} style={{ marginTop: 3 }} />
                <span style={{ fontSize: 13, lineHeight: 1.5 }}>Я, как законный представитель несовершеннолетнего, даю согласие на регистрацию и обработку персональных данных в соответствии с Законом РК «О персональных данных и их защите».</span>
              </label>
              <TextInput value={form.guardianContact} onChange={(e) => update("guardianContact", e.target.value)} placeholder="Контакт представителя (телефон или email)" />
              {errors.guardian && <p style={{ color: "var(--coral)", fontSize: 12.5, marginTop: 8, fontWeight: 600 }}>{errors.guardian}</p>}
            </div>
          )}

          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 20, cursor: "pointer" }}>
            <input type="checkbox" checked={form.agreeTerms} onChange={(e) => update("agreeTerms", e.target.checked)} style={{ marginTop: 3 }} />
            <span style={{ fontSize: 13, lineHeight: 1.5 }}>Я согласен с пользовательским соглашением и политикой обработки персональных данных.</span>
          </label>
          {errors.terms && <p style={{ color: "var(--coral)", fontSize: 12.5, marginTop: -12, marginBottom: 16, fontWeight: 600 }}>{errors.terms}</p>}

          <div style={{ display: "flex", gap: 10 }}>
            <Button variant="secondary" onClick={() => setStep(1)} icon="chevronLeft">Назад</Button>
            <Button variant="amber" full size="lg" onClick={submit}>Создать аккаунт</Button>
          </div>
        </Card>
      )}

      <p style={{ textAlign: "center", marginTop: 20, fontSize: 13.5, color: "var(--muted)" }}>
        Уже есть аккаунт? <button onClick={() => nav("login")} style={{ background: "none", border: "none", color: "var(--amber-deep)", fontWeight: 700 }}>Войти</button>
      </p>
    </div>
  );
}

function LoginPage({ nav, db, login, toast }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (db.admin.email === identifier && db.admin.password === password) {
      login({ ...db.admin });
      return;
    }
    const all = [...db.users, ...db.businesses];
    const found = all.find((u) => (u.email === identifier || u.phone === identifier) && u.password === password);
    if (found) {
      login({ ...found });
    } else {
      setError("Неверный email/телефон или пароль");
    }
  }

  function quickLogin(account) {
    login({ ...account });
  }

  return (
    <div style={{ maxWidth: 440, margin: "0 auto", padding: "60px 20px 80px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Вход</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28, fontSize: 14.5 }}>Войдите, чтобы продолжить путь.</p>
      <Card>
        <form onSubmit={submit}>
          <Field label="Email или телефон" required>
            <TextInput value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@example.kz" />
          </Field>
          <Field label="Пароль" required error={error}>
            <div style={{ position: "relative" }}>
              <TextInput type={showPass ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" error={error} style={{ paddingRight: 40 }} />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 10, top: 9, background: "none", border: "none", color: "var(--muted)" }}>
                <Icon name={showPass ? "eyeOff" : "eye"} size={17} />
              </button>
            </div>
          </Field>
          <Button type="submit" variant="amber" full size="lg">Войти</Button>
        </form>
      </Card>

      <div style={{ marginTop: 24 }}>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, fontWeight: 700, letterSpacing: "0.03em" }}>ДЕМО-ДОСТУП ДЛЯ ПРОВЕРКИ ТЗ</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Button variant="secondary" size="sm" onClick={() => quickLogin(db.users[0])}>Войти как пользователь · {db.users[0].name}</Button>
          <Button variant="secondary" size="sm" onClick={() => quickLogin(db.businesses[0])}>Войти как бизнес · {db.businesses[0].orgName}</Button>
          <Button variant="secondary" size="sm" onClick={() => quickLogin(db.admin)}>Войти как администратор</Button>
        </div>
      </div>

      <p style={{ textAlign: "center", marginTop: 20, fontSize: 13.5, color: "var(--muted)" }}>
        Нет аккаунта? <button onClick={() => nav("register")} style={{ background: "none", border: "none", color: "var(--amber-deep)", fontWeight: 700 }}>Зарегистрироваться</button>
      </p>
    </div>
  );
}

// ============================================================================
// ПУБЛИЧНЫЙ КАТАЛОГ СПЕЦИАЛИСТОВ
// ============================================================================

function SpecialistCard({ user, onOpen, anonymized }) {
  const dirs = user.competencyProfile?.directions || [];
  return (
    <Card hover onClick={onOpen} padding={20}>
      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        <div style={{ width: 50, height: 50, borderRadius: "50%", background: user.avatarColor || "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#fff", fontSize: 18, flexShrink: 0 }}>
          {(user.name || "?").trim()[0]}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <h3 style={{ fontSize: 16 }}>{anonymized ? user.name.split(" ")[0] + " " + (user.name.split(" ")[1]?.[0] || "") + "." : user.name}</h3>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: user.readiness === "available" ? "var(--mint)" : "var(--muted-2)", marginTop: 6, flexShrink: 0 }} title={user.readiness === "available" ? "Доступен" : "Занят"} />
          </div>
          <p style={{ fontSize: 12.5, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
            <Icon name="mapPin" size={12} /> {user.city}
          </p>
        </div>
      </div>
      <p style={{ fontSize: 13.5, color: "var(--ink-2)", marginTop: 12, lineHeight: 1.5, minHeight: 38 }}>{user.bio || "Описание профиля пока не добавлено."}</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 14 }}>
        {dirs.slice(0, 3).map((d, i) => <CategoryTag key={i} categoryId={d.categoryId} level={d.level} size="sm" />)}
        {dirs.length === 0 && <Badge tone="neutral">Профиль формируется</Badge>}
      </div>
    </Card>
  );
}

function CatalogPage({ db, nav, openSpecialist, anonymized, currentUser }) {
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterReadiness, setFilterReadiness] = useState("");

  const visibleUsers = db.users.filter((u) => u.publishConsent && u.moderationStatus === "approved");

  const filtered = visibleUsers.filter((u) => {
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) && !(u.bio || "").toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCategory && !(u.competencyProfile?.directions || []).some((d) => d.categoryId === filterCategory)) return false;
    if (filterCity && u.city !== filterCity) return false;
    if (filterReadiness && u.readiness !== filterReadiness) return false;
    return true;
  });

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "44px 20px 80px" }}>
      <p style={{ fontWeight: 700, color: "var(--amber-deep)", fontSize: 13, letterSpacing: "0.05em", marginBottom: 8 }}>КАТАЛОГ</p>
      <h1 style={{ fontSize: "clamp(26px, 4vw, 34px)", marginBottom: 8 }}>Молодые специалисты</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28, maxWidth: 560 }}>
        {anonymized ? "Гостям доступен обезличенный просмотр. Зарегистрируйтесь как бизнес, чтобы видеть полные профили и связаться напрямую." : "Полный доступ к профилям. Свяжитесь с понравившимся специалистом через платформу."}
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 26 }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Icon name="search" size={16} color="var(--muted)" style={{ position: "absolute", left: 12, top: 12 }} />
          <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по имени или описанию" style={{ paddingLeft: 36 }} />
        </div>
        <div style={{ flex: "0 1 180px" }}>
          <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} placeholder="Направление" options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />
        </div>
        <div style={{ flex: "0 1 160px" }}>
          <Select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} placeholder="Город" options={CITIES.map((c) => ({ value: c, label: c }))} />
        </div>
        <div style={{ flex: "0 1 160px" }}>
          <Select value={filterReadiness} onChange={(e) => setFilterReadiness(e.target.value)} placeholder="Готовность" options={[{ value: "available", label: "Доступен" }, { value: "busy", label: "Занят" }]} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 50 }}>
          <Icon name="search" size={28} color="var(--muted-2)" />
          <p style={{ marginTop: 14, color: "var(--muted)" }}>По вашему запросу никого не нашлось. Попробуйте изменить фильтры.</p>
        </Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 16 }}>
          {filtered.map((u) => (
            <SpecialistCard key={u.id} user={u} anonymized={anonymized} onOpen={() => openSpecialist(u)} />
          ))}
        </div>
      )}
    </div>
  );
}

function SpecialistProfileModal({ user, open, onClose, anonymized, onContact, currentUser }) {
  if (!user) return null;
  const dirs = user.competencyProfile?.directions || [];
  return (
    <Modal open={open} onClose={onClose} title="Профиль специалиста" width={580}>
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: user.avatarColor || "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#fff", fontSize: 24 }}>
          {(user.name || "?").trim()[0]}
        </div>
        <div>
          <h2 style={{ fontSize: 20 }}>{anonymized ? user.name.split(" ")[0] + " " + (user.name.split(" ")[1]?.[0] || "") + "." : user.name}</h2>
          <p style={{ fontSize: 13.5, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
            <Icon name="mapPin" size={13} /> {user.city} · <Badge tone={user.readiness === "available" ? "success" : "neutral"}>{user.readiness === "available" ? "Доступен" : "Занят"}</Badge>
          </p>
        </div>
      </div>

      <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--ink-2)", marginBottom: 20 }}>{user.bio || "Описание не добавлено."}</p>

      <p style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>Направления</p>
      <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 20 }}>
        {dirs.length ? dirs.map((d, i) => <CategoryTag key={i} categoryId={d.categoryId} level={d.level} />) : <Badge>Профиль формируется</Badge>}
      </div>

      {user.competencyProfile?.summary && (
        <div style={{ background: "var(--canvas-2)", borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-2)" }}>{user.competencyProfile.summary}</p>
        </div>
      )}

      {!anonymized && (
        <Button variant="amber" full icon="messageCircle" onClick={() => onContact(user)}>Связаться через платформу</Button>
      )}
      {anonymized && (
        <p style={{ fontSize: 12.5, color: "var(--muted)", textAlign: "center" }}>Зарегистрируйтесь как представитель бизнеса, чтобы связаться напрямую.</p>
      )}
    </Modal>
  );
}

// ============================================================================
// ЛИЧНЫЙ КАБИНЕТ: ОБЩИЙ ЛЭЙАУТ С САЙДБАРОМ
// ============================================================================

function DashboardShell({ navItems, current, onNav, user, onLogout, children, title }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Десктоп-сайдбар */}
      <aside className="sb-sidebar" style={{
        width: 248, background: "var(--ink)", color: "var(--canvas)", padding: "24px 18px",
        display: "none", flexDirection: "column", position: "sticky", top: 0, height: "100vh", flexShrink: 0,
      }}>
        <SidebarContent navItems={navItems} current={current} onNav={onNav} user={user} onLogout={onLogout} />
      </aside>

      {/* Мобильная шапка + drawer */}
      <div className="sb-mobile-only" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 90, background: "var(--ink)", color: "var(--canvas)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}>
        <button onClick={() => setMobileNavOpen(true)} style={{ background: "rgba(247,245,240,0.1)", border: "none", borderRadius: 9, padding: 8, display: "flex", color: "var(--canvas)" }}>
          <Icon name="grid" size={18} />
        </button>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{title || "SkillBridge"}</span>
        <div style={{ width: 34, height: 34, borderRadius: "50%", background: user.avatarColor || "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>
          {(user.name || user.orgName || "?")[0]}
        </div>
      </div>

      {mobileNavOpen && (
        <div className="sb-mobile-only" onClick={() => setMobileNavOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 270, height: "100%", background: "var(--ink)", color: "var(--canvas)", padding: "24px 18px", animation: "sb-rise 0.2s ease" }}>
            <SidebarContent navItems={navItems} current={current} onNav={(id) => { onNav(id); setMobileNavOpen(false); }} user={user} onLogout={onLogout} />
          </div>
        </div>
      )}

      <main style={{ flex: 1, minWidth: 0, paddingTop: 0 }}>
        <div className="sb-mobile-only" style={{ height: 58 }} />
        <div style={{ maxWidth: 1040, margin: "0 auto", padding: "32px 24px 60px" }}>
          {children}
        </div>
      </main>
    </div>
  );
}

function SidebarContent({ navItems, current, onNav, user, onLogout }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "4px 8px 22px" }}>
        <span style={{ width: 30, height: 30, borderRadius: 9, background: "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="layers" size={16} color="var(--ink)" />
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16 }}>SkillBridge</span>
      </div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
        {navItems.map((item) => (
          <button key={item.id} onClick={() => onNav(item.id)} style={{
            display: "flex", alignItems: "center", gap: 11, padding: "10px 12px", borderRadius: 10,
            background: current === item.id ? "rgba(242,169,59,0.16)" : "transparent",
            border: "none", color: current === item.id ? "var(--amber)" : "var(--canvas)",
            fontSize: 14, fontWeight: 600, textAlign: "left", opacity: current === item.id ? 1 : 0.82,
          }}>
            <Icon name={item.icon} size={17} />
            {item.label}
            {item.badge ? <span style={{ marginLeft: "auto", background: "var(--coral)", color: "#fff", fontSize: 10.5, fontWeight: 700, borderRadius: 999, padding: "1px 7px" }}>{item.badge}</span> : null}
          </button>
        ))}
      </nav>
      <div style={{ borderTop: "1px solid rgba(247,245,240,0.12)", paddingTop: 16, marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, padding: "0 4px" }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: user.avatarColor || "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
            {(user.name || user.orgName || "?")[0]}
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name || user.orgName}</p>
            <p style={{ fontSize: 11.5, opacity: 0.55 }}>{user.role === "user" ? "Специалист" : user.role === "business" ? "Бизнес" : "Администратор"}</p>
          </div>
        </div>
        <button onClick={onLogout} style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "9px 12px", borderRadius: 9, background: "transparent", border: "none", color: "var(--canvas)", opacity: 0.7, fontSize: 13.5, fontWeight: 600 }}>
          <Icon name="logout" size={16} /> Выйти
        </button>
      </div>
    </>
  );
}

function PendingNotice({ user }) {
  if (user.guardianConsent === true && user.moderationStatus !== "blocked") return null;
  if (user.birthDate && calcAge(user.birthDate) < 18 && !user.guardianConsent) {
    return (
      <div style={{ background: "#FBE6E2", borderRadius: 12, padding: "14px 16px", display: "flex", gap: 10, marginBottom: 24 }}>
        <Icon name="alertTriangle" size={18} color="var(--coral)" />
        <div>
          <p style={{ fontWeight: 700, fontSize: 13.5, color: "#9C2D1E" }}>Профиль не активирован</p>
          <p style={{ fontSize: 12.5, color: "#9C2D1E", marginTop: 2, lineHeight: 1.5 }}>Для пользователей младше 18 лет требуется согласие законного представителя. Обратитесь к администратору или укажите контакт представителя в настройках.</p>
        </div>
      </div>
    );
  }
  return null;
}

// ============================================================================
// ЛК ПОЛЬЗОВАТЕЛЯ: ОБЗОР (Главный экран — путь пользователя)
// ============================================================================

function JourneyStep({ stepNum, title, done, active, desc }) {
  return (
    <div style={{ display: "flex", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
        <div style={{
          width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
          background: done ? "var(--mint)" : active ? "var(--amber)" : "var(--canvas-2)",
          color: done || active ? "#fff" : "var(--muted)", fontWeight: 700, fontSize: 13,
        }}>
          {done ? <Icon name="check" size={14} color="#fff" /> : stepNum}
        </div>
      </div>
      <div style={{ paddingBottom: 22 }}>
        <p style={{ fontWeight: 700, fontSize: 14.5, color: active ? "var(--ink)" : "var(--ink-2)" }}>{title}</p>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>{desc}</p>
      </div>
    </div>
  );
}

function UserOverview({ user, db, onNav }) {
  const hasPortfolio = user.portfolio.length > 0;
  const hasProfile = !!user.competencyProfile;
  const opportunities = db.opportunities.filter((o) => o.status === "approved");
  const matched = opportunities
    .map((o) => ({ ...o, score: computeMatchScore(user.competencyProfile, o) }))
    .filter((o) => o.score > 0)
    .sort((a, b) => b.score - a.score);

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Здравствуйте, {user.name.split(" ")[0]}!</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>Вот ваш путь на платформе.</p>

      <PendingNotice user={user} />

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 20, marginBottom: 24 }} className="sb-overview-grid">
        <Card>
          <h3 style={{ fontSize: 15, marginBottom: 18 }}>Ваш прогресс</h3>
          <JourneyStep stepNum={1} title="Регистрация" done desc="Аккаунт создан" />
          <JourneyStep stepNum={2} title="Загрузка портфолио" done={hasPortfolio} active={!hasPortfolio} desc={hasPortfolio ? `${user.portfolio.length} материалов загружено` : "Добавьте примеры своих работ"} />
          <JourneyStep stepNum={3} title="AI-анализ" done={hasProfile} active={hasPortfolio && !hasProfile} desc={hasProfile ? "Профиль компетенций сформирован" : "Запустите анализ портфолио"} />
          <JourneyStep stepNum={4} title="Подбор возможностей" done={hasProfile && matched.length > 0} active={hasProfile} desc={hasProfile ? `${matched.length} подходящих возможностей` : "Появится после анализа"} />
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: user.publishConsent ? "var(--mint)" : "var(--canvas-2)", color: user.publishConsent ? "#fff" : "var(--muted)", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
              {user.publishConsent ? <Icon name="check" size={14} color="#fff" /> : 5}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14.5 }}>Публикация в каталоге</p>
              <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>{user.publishConsent ? "Включена — ваш профиль виден бизнесу" : "Опционально — включите в настройках"}</p>
            </div>
          </div>
        </Card>

        <Card style={{ background: "var(--ink)", color: "var(--canvas)" }}>
          <Icon name="sparkles" size={22} color="var(--amber)" />
          <h3 style={{ fontSize: 16, marginTop: 12, marginBottom: 8 }}>
            {hasProfile ? "Профиль компетенций готов" : "Узнайте свои сильные стороны"}
          </h3>
          <p style={{ fontSize: 13, opacity: 0.7, lineHeight: 1.55, marginBottom: 18 }}>
            {hasProfile ? "AI проанализировал ваши материалы. Посмотрите рекомендации и при желании скорректируйте профиль." : "Загрузите портфолио, и AI подскажет, какие у вас сильные стороны и куда двигаться."}
          </p>
          <Button variant="amber" full onClick={() => onNav(hasPortfolio ? "profile-ai" : "portfolio")}>
            {hasProfile ? "Открыть профиль" : hasPortfolio ? "Запустить анализ" : "Загрузить портфолио"}
          </Button>
        </Card>
      </div>

      {hasProfile && (
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: 15 }}>Топ подходящих возможностей</h3>
            <button onClick={() => onNav("opportunities")} style={{ background: "none", border: "none", color: "var(--amber-deep)", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
              Все возможности <Icon name="chevronRight" size={14} />
            </button>
          </div>
          {matched.slice(0, 3).length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: 13.5 }}>Пока нет совпадений — попробуйте дополнить теги профиля.</p>
          ) : matched.slice(0, 3).map((o) => (
            <div key={o.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
              <div>
                <p style={{ fontWeight: 700, fontSize: 14 }}>{o.title}</p>
                <p style={{ fontSize: 12, color: "var(--muted)" }}>{o.sourceLabel} · {o.city}</p>
              </div>
              <Badge tone="success">{o.score}% совпадение</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// ЛК ПОЛЬЗОВАТЕЛЯ: ПОРТФОЛИО
// ============================================================================

const FILE_KIND_BY_EXT = {
  jpg: "image", jpeg: "image", png: "image",
  pdf: "doc", pptx: "doc", ppt: "doc", docx: "doc", doc: "doc",
};
const LINK_KINDS = [
  { id: "video", label: "Видео (YouTube/TikTok/Instagram)" },
  { id: "site", label: "Сайт" },
  { id: "social", label: "Профиль в соцсети" },
  { id: "github", label: "GitHub" },
  { id: "behance", label: "Behance" },
  { id: "gdrive", label: "Google Drive" },
];

function validateUrl(str) {
  try {
    const u = new URL(str.startsWith("http") ? str : `https://${str}`);
    return !!u.hostname.includes(".");
  } catch {
    return false;
  }
}

function AddMaterialModal({ open, onClose, onAdd, currentCount, maxCount }) {
  const [tab, setTab] = useState("file");
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(null);
  const [fileKind, setFileKind] = useState("image");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkKind, setLinkKind] = useState("site");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const fileInputRef = useRef(null);

  function reset() {
    setFileName(""); setFileSize(null); setLinkUrl(""); setDescription(""); setError(""); setTab("file");
  }

  function handleFilePick(e) {
    const f = e.target.files[0];
    if (!f) return;
    const ext = f.name.split(".").pop().toLowerCase();
    const kind = FILE_KIND_BY_EXT[ext] || "doc";
    const sizeMB = f.size / (1024 * 1024);
    const limitMB = kind === "image" ? 10 : 20;
    if (sizeMB > limitMB) {
      setError(`Файл слишком большой: ${sizeMB.toFixed(1)} МБ. Максимум ${limitMB} МБ для этого типа.`);
      return;
    }
    if (!FILE_KIND_BY_EXT[ext]) {
      setError("Неподдерживаемый формат файла. Разрешены: JPG, PNG, PDF, PPTX, DOCX.");
      return;
    }
    setError("");
    setFileName(f.name);
    setFileSize(sizeMB);
    setFileKind(kind);
  }

  async function submitFile() {
    if (!fileName) { setError("Выберите файл"); return; }
    onAdd({ id: uid("pf"), type: "file", kind: fileKind, name: fileName, size: fileSize, description, addedAt: new Date().toISOString() });
    reset(); onClose();
  }

  async function submitLink() {
    if (!linkUrl.trim()) { setError("Укажите ссылку"); return; }
    if (!validateUrl(linkUrl)) { setError("Похоже, это не похоже на корректную ссылку"); return; }
    setChecking(true);
    setError("");
    // Базовая проверка доступности — имитация сетевого запроса (в браузере прямой fetch на произвольные домены блокируется CORS)
    await new Promise((r) => setTimeout(r, 600));
    setChecking(false);
    onAdd({ id: uid("pf"), type: "link", kind: linkKind, name: linkUrl.replace(/^https?:\/\//, ""), description, addedAt: new Date().toISOString() });
    reset(); onClose();
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Добавить материал портфолио" width={500}>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button onClick={() => setTab("file")} style={{ flex: 1, padding: "10px", borderRadius: 10, border: tab === "file" ? "2px solid var(--amber)" : "1px solid var(--line)", background: tab === "file" ? "#FCF3DF" : "var(--paper)", fontWeight: 700, fontSize: 13.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon name="file" size={15} /> Файл
        </button>
        <button onClick={() => setTab("link")} style={{ flex: 1, padding: "10px", borderRadius: 10, border: tab === "link" ? "2px solid var(--amber)" : "1px solid var(--line)", background: tab === "link" ? "#FCF3DF" : "var(--paper)", fontWeight: 700, fontSize: 13.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon name="link" size={15} /> Ссылка
        </button>
      </div>

      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>{currentCount} из {maxCount} материалов использовано</p>

      {tab === "file" ? (
        <>
          <Field label="Файл" required hint="JPG, PNG до 10 МБ; PDF, PPTX, DOCX до 20 МБ" error={error}>
            <button onClick={() => fileInputRef.current.click()} style={{
              width: "100%", padding: "22px 14px", border: "2px dashed var(--line)", borderRadius: 12,
              background: "var(--canvas-2)", display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
            }}>
              <Icon name="upload" size={22} color="var(--muted)" />
              <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600 }}>{fileName || "Выберите файл с устройства"}</span>
              {fileSize && <span style={{ fontSize: 11.5, color: "var(--muted-2)" }}>{fileSize.toFixed(1)} МБ</span>}
            </button>
            <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.pdf,.pptx,.docx" onChange={handleFilePick} style={{ display: "none" }} />
          </Field>
          <Field label="Краткое описание" hint="Необязательно, но рекомендуется — это поможет AI-анализу">
            <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Например: обложка для Instagram-паблика кофейни, делал в Canva" />
          </Field>
          <Button variant="amber" full onClick={submitFile}>Добавить файл</Button>
        </>
      ) : (
        <>
          <Field label="Тип ссылки">
            <Select value={linkKind} onChange={(e) => setLinkKind(e.target.value)} options={LINK_KINDS.map((k) => ({ value: k.id, label: k.label }))} />
          </Field>
          <Field label="Ссылка (URL)" required error={error}>
            <TextInput value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://github.com/username" error={error} />
          </Field>
          <Field label="Краткое описание" hint="Необязательно, но рекомендуется">
            <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Например: 3 учебных проекта на React" />
          </Field>
          <Button variant="amber" full onClick={submitLink} loading={checking}>{checking ? "Проверяем ссылку…" : "Добавить ссылку"}</Button>
        </>
      )}
    </Modal>
  );
}

const MATERIAL_ICON = { image: "image", doc: "file", video: "play", site: "globe", social: "users", github: "link", behance: "link", gdrive: "link" };

function MaterialRow({ item, onEdit, onDelete }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 0", borderBottom: "1px solid var(--line)" }}>
      <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--canvas-2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name={MATERIAL_ICON[item.kind] || "file"} size={17} color="var(--ink-2)" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</p>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>{item.description || "Без описания"}</p>
        <p style={{ fontSize: 11, color: "var(--muted-2)", marginTop: 3 }}>{item.type === "file" ? `Файл · ${item.size?.toFixed(1)} МБ` : "Ссылка"} · {timeAgo(item.addedAt)}</p>
      </div>
      <button onClick={onDelete} style={{ background: "none", border: "none", color: "var(--muted)", padding: 6, flexShrink: 0 }}>
        <Icon name="trash" size={16} />
      </button>
    </div>
  );
}

function PortfolioPage({ user, updateUser, toast, onNav }) {
  const [modalOpen, setModalOpen] = useState(false);
  const max = 15;

  function addMaterial(item) {
    if (user.portfolio.length >= max) {
      toast(`Достигнут лимит ${max} материалов на MVP`, "error");
      return;
    }
    updateUser({ portfolio: [...user.portfolio, item] });
    toast("Материал добавлен в портфолио", "success");
  }

  function deleteMaterial(id) {
    updateUser({ portfolio: user.portfolio.filter((p) => p.id !== id) });
    toast("Материал удалён", "info");
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Портфолио</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Загрузите примеры своих работ — это основа для AI-анализа.</p>
        </div>
        <Button variant="amber" icon="plus" onClick={() => setModalOpen(true)} disabled={user.portfolio.length >= max}>Добавить материал</Button>
      </div>

      <div style={{ margin: "20px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 600 }}>{user.portfolio.length} из {max} материалов</span>
        </div>
        <ProgressBar value={user.portfolio.length} max={max} color="var(--amber)" />
      </div>

      <Card padding={0}>
        {user.portfolio.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <Icon name="upload" size={30} color="var(--muted-2)" />
            <p style={{ marginTop: 14, fontWeight: 700, fontSize: 15 }}>Портфолио пока пусто</p>
            <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 4, marginBottom: 18 }}>Добавьте файлы или ссылки, чтобы запустить AI-анализ.</p>
            <Button variant="amber" onClick={() => setModalOpen(true)}>Добавить первый материал</Button>
          </div>
        ) : (
          <div style={{ padding: "4px 22px" }}>
            {user.portfolio.map((item) => (
              <MaterialRow key={item.id} item={item} onDelete={() => deleteMaterial(item.id)} />
            ))}
          </div>
        )}
      </Card>

      {user.portfolio.length > 0 && (
        <Card style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <Icon name="sparkles" size={20} color="var(--amber-deep)" />
            <div>
              <p style={{ fontWeight: 700, fontSize: 14.5 }}>Готовы узнать свой профиль компетенций?</p>
              <p style={{ fontSize: 12.5, color: "var(--muted)" }}>Запустите AI-анализ загруженных материалов.</p>
            </div>
          </div>
          <Button variant="amber" iconRight="arrowRight" onClick={() => onNav("profile-ai")}>Перейти к анализу</Button>
        </Card>
      )}

      <AddMaterialModal open={modalOpen} onClose={() => setModalOpen(false)} onAdd={addMaterial} currentCount={user.portfolio.length} maxCount={max} />
    </div>
  );
}

// ============================================================================
// ЛК ПОЛЬЗОВАТЕЛЯ: AI-АНАЛИЗ И ПРОФИЛЬ КОМПЕТЕНЦИЙ
// ============================================================================

function runsToday(analysisRuns) {
  const today = todayStr();
  return (analysisRuns || []).filter((iso) => iso.slice(0, 10) === today).length;
}

function SkillConstellation({ directions }) {
  if (!directions || directions.length === 0) return null;
  const cx = 150, cy = 150, r = 90;
  const nodes = directions.map((d, i) => {
    const angle = (Math.PI * 2 * i) / directions.length - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), cat: categoryById(d.categoryId), level: d.level };
  });
  return (
    <svg viewBox="0 0 300 300" style={{ width: "100%", maxWidth: 280, height: "auto", display: "block", margin: "0 auto" }}>
      {nodes.map((n, i) => (
        <line key={`l${i}`} x1={cx} y1={cy} x2={n.x} y2={n.y} stroke="var(--line)" strokeWidth="1.5" />
      ))}
      <circle cx={cx} cy={cy} r="26" fill="var(--ink)" />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="var(--amber)" fontSize="11" fontWeight="700" fontFamily="Inter">Вы</text>
      {nodes.map((n, i) => {
        const levelSize = n.level === "advanced" ? 22 : n.level === "intermediate" ? 18 : 14;
        return (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r={levelSize} fill={`${n.cat.color}22`} stroke={n.cat.color} strokeWidth="1.5" />
            <circle cx={n.x} cy={n.y} r="4" fill={n.cat.color} />
            <text x={n.x} y={n.y + levelSize + 15} textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700" fontFamily="Inter">{n.cat.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function CompetencyProfilePage({ user, updateUser, toast }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editDirs, setEditDirs] = useState(user.competencyProfile?.directions || []);
  const [editTags, setEditTags] = useState(user.competencyProfile?.tags || []);
  const [newTag, setNewTag] = useState("");

  const remainingRuns = ANALYSIS_DAILY_LIMIT - runsToday(user.analysisRuns);
  const canAnalyze = user.portfolio.length > 0 && remainingRuns > 0;

  async function handleAnalyze() {
    if (!canAnalyze) return;
    setAnalyzing(true);
    setAnalyzeError("");
    try {
      const result = await runAIAnalysis(user.portfolio);
      const profile = {
        status: "preliminary",
        generatedAt: new Date().toISOString(),
        directions: result.directions,
        summary: result.summary,
        recommendedServices: result.recommendedServices,
        gaps: result.gaps,
        tags: result.tags,
        fallback: !!result.fallback,
        fallbackReason: result.fallbackReason,
      };
      updateUser({ competencyProfile: profile, analysisRuns: [...(user.analysisRuns || []), new Date().toISOString()] });
      toast(result.fallback ? "Анализ завершён в упрощённом режиме (см. пояснение в профиле)." : "Анализ завершён. Это предварительные рекомендации.", result.fallback ? "info" : "success");
    } catch (e) {
      setAnalyzeError(e.message || "Не удалось выполнить анализ");
      toast("Не удалось выполнить анализ. Попробуйте повторить попытку позже.", "error");
    } finally {
      setAnalyzing(false);
    }
  }

  function startEdit() {
    setEditDirs(user.competencyProfile.directions);
    setEditTags(user.competencyProfile.tags || []);
    setEditMode(true);
  }

  function saveEdit() {
    updateUser({
      competencyProfile: {
        ...user.competencyProfile,
        directions: editDirs,
        tags: editTags,
        status: "confirmed",
      },
    });
    setEditMode(false);
    toast("Профиль обновлён и подтверждён вами", "success");
  }

  function addDirection() {
    const used = new Set(editDirs.map((d) => d.categoryId));
    const next = CATEGORIES.find((c) => !used.has(c.id));
    if (next) setEditDirs([...editDirs, { categoryId: next.id, level: "beginner" }]);
  }

  const profile = user.competencyProfile;

  if (!profile && !analyzing) {
    return (
      <div>
        <h1 style={{ fontSize: 25, marginBottom: 4 }}>Профиль компетенций</h1>
        <p style={{ color: "var(--muted)", marginBottom: 28 }}>Здесь появится результат AI-анализа вашего портфолио.</p>
        <Card style={{ textAlign: "center", padding: 50 }}>
          <Icon name="sparkles" size={32} color="var(--amber-deep)" />
          <h3 style={{ fontSize: 18, marginTop: 16, marginBottom: 8 }}>Профиль ещё не сформирован</h3>
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: 360, margin: "0 auto 22px" }}>
            {user.portfolio.length === 0 ? "Сначала загрузите хотя бы один материал портфолио." : "У вас есть материалы — запустите анализ, чтобы увидеть профиль."}
          </p>
          <Button variant="amber" size="lg" loading={analyzing} disabled={!canAnalyze} onClick={handleAnalyze}>
            {user.portfolio.length === 0 ? "Перейти к загрузке портфолио" : "Запустить AI-анализ"}
          </Button>
          {analyzeError && <p style={{ color: "var(--coral)", fontSize: 13, marginTop: 14 }}>{analyzeError}</p>}
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 8 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Профиль компетенций</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Сформирован {profile && formatDate(profile.generatedAt)}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {!editMode && profile && <Button variant="secondary" icon="edit" onClick={startEdit}>Скорректировать</Button>}
          <Button variant="secondary" icon="refresh" loading={analyzing} disabled={!canAnalyze} onClick={handleAnalyze}>Обновить анализ</Button>
        </div>
      </div>

      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 20 }}>
        Осталось запусков сегодня: {Math.max(remainingRuns, 0)} из {ANALYSIS_DAILY_LIMIT}
      </p>

      {analyzing && (
        <Card style={{ textAlign: "center", padding: 50, marginBottom: 20 }}>
          <Icon name="refresh" size={28} color="var(--amber-deep)" className="sb-spin" />
          <p style={{ marginTop: 14, fontWeight: 700 }}>Анализируем материалы портфолио…</p>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>Это может занять до минуты</p>
        </Card>
      )}

      {profile && !analyzing && (
        <>
          <div style={{
            background: profile.status === "confirmed" ? "#E4F5EE" : "#FCF3DF", borderRadius: 12, padding: "13px 16px",
            display: "flex", gap: 10, marginBottom: profile.fallback ? 10 : 22, alignItems: "flex-start",
          }}>
            <Icon name={profile.status === "confirmed" ? "check" : "info"} size={17} color={profile.status === "confirmed" ? "#1F8F66" : "var(--amber-deep)"} />
            <p style={{ fontSize: 13, lineHeight: 1.5, color: profile.status === "confirmed" ? "#1F8F66" : "#7A5410" }}>
              {profile.status === "confirmed"
                ? "Профиль подтверждён вами и используется в первую очередь для подбора возможностей."
                : "Это предварительные рекомендации на основе ваших материалов. Вы можете скорректировать их вручную."}
            </p>
          </div>

          {profile.fallback && (
            <div style={{ background: "#FBE6E2", borderRadius: 12, padding: "13px 16px", display: "flex", gap: 10, marginBottom: 22, alignItems: "flex-start" }}>
              <Icon name="alertTriangle" size={17} color="var(--coral)" />
              <div>
                <p style={{ fontSize: 13, lineHeight: 1.5, color: "#9C2D1E", fontWeight: 700 }}>Использован упрощённый локальный анализ</p>
                <p style={{ fontSize: 12.5, lineHeight: 1.5, color: "#9C2D1E", marginTop: 2 }}>
                  Полноценный AI-сервис сейчас недоступен ({profile.fallbackReason || "нет связи с сервисом"}). Показан результат базовой эвристики по ключевым словам — он менее точен. Попробуйте «Обновить анализ» позже, либо подключите backend-прокси (см. server/README.md в комплекте поставки).
                </p>
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }} className="sb-overview-grid">
            <Card>
              <h3 style={{ fontSize: 15, marginBottom: 16 }}>Карта направлений</h3>
              <SkillConstellation directions={editMode ? editDirs : profile.directions} />
            </Card>

            <Card>
              <h3 style={{ fontSize: 15, marginBottom: 14 }}>Направления и уровень</h3>
              {!editMode ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {profile.directions.map((d, i) => <CategoryTag key={i} categoryId={d.categoryId} level={d.level} />)}
                </div>
              ) : (
                <div>
                  {editDirs.map((d, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center" }}>
                      <Select value={d.categoryId} onChange={(e) => {
                        const arr = [...editDirs]; arr[i] = { ...arr[i], categoryId: e.target.value }; setEditDirs(arr);
                      }} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />
                      <Select value={d.level} onChange={(e) => {
                        const arr = [...editDirs]; arr[i] = { ...arr[i], level: e.target.value }; setEditDirs(arr);
                      }} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} />
                      <button onClick={() => setEditDirs(editDirs.filter((_, idx) => idx !== i))} style={{ background: "none", border: "none", color: "var(--coral)", padding: 6 }}>
                        <Icon name="x" size={15} />
                      </button>
                    </div>
                  ))}
                  <Button variant="subtle" size="sm" icon="plus" onClick={addDirection}>Добавить направление</Button>
                </div>
              )}
            </Card>
          </div>

          <Card style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15, marginBottom: 10 }}>Сильные стороны</h3>
            <p style={{ fontSize: 14, lineHeight: 1.65, color: "var(--ink-2)" }}>{profile.summary}</p>
          </Card>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 20 }} className="sb-overview-grid">
            <Card>
              <h3 style={{ fontSize: 15, marginBottom: 12 }}>Рекомендуемые услуги</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {profile.recommendedServices.map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                    <Icon name="star" size={14} color="var(--amber-deep)" />
                    <p style={{ fontSize: 13.5, color: "var(--ink-2)" }}>{s}</p>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <h3 style={{ fontSize: 15, marginBottom: 12 }}>Что можно улучшить</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {profile.gaps.map((g, i) => (
                  <div key={i} style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                    <Icon name="arrowRight" size={14} color="var(--muted)" />
                    <p style={{ fontSize: 13.5, color: "var(--ink-2)" }}>{g}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>Теги профиля</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {(editMode ? editTags : profile.tags).map((t, i) => (
                <Tag key={i} onRemove={editMode ? () => setEditTags(editTags.filter((_, idx) => idx !== i)) : undefined}>{t}</Tag>
              ))}
            </div>
            {editMode && (
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <TextInput value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Новый тег" onKeyDown={(e) => { if (e.key === "Enter" && newTag.trim()) { setEditTags([...editTags, newTag.trim()]); setNewTag(""); } }} />
                <Button variant="subtle" onClick={() => { if (newTag.trim()) { setEditTags([...editTags, newTag.trim()]); setNewTag(""); } }}>Добавить</Button>
              </div>
            )}
          </Card>

          {editMode && (
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <Button variant="secondary" onClick={() => setEditMode(false)}>Отмена</Button>
              <Button variant="amber" full onClick={saveEdit}>Сохранить и подтвердить профиль</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// ЛК ПОЛЬЗОВАТЕЛЯ: ПОДХОДЯЩИЕ ВОЗМОЖНОСТИ
// ============================================================================

function OpportunityCard({ opp, score, onOpen }) {
  return (
    <Card hover onClick={onOpen}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
            <CategoryTag categoryId={opp.categoryId} size="sm" />
            <Badge tone="neutral">{TASK_FORMATS.find((f) => f.id === opp.format)?.label}</Badge>
          </div>
          <h3 style={{ fontSize: 16, marginBottom: 4 }}>{opp.title}</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", display: "flex", gap: 4, alignItems: "center" }}>
            <Icon name="mapPin" size={12} /> {opp.city} · {opp.sourceLabel}
          </p>
        </div>
        {score !== undefined && (
          <div style={{ textAlign: "center", flexShrink: 0 }}>
            <div style={{ width: 50, height: 50, borderRadius: "50%", border: `3px solid ${score >= 50 ? "var(--mint)" : score > 0 ? "var(--amber)" : "var(--muted-2)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, color: score >= 50 ? "var(--mint)" : score > 0 ? "var(--amber-deep)" : "var(--muted)" }}>
              {score}%
            </div>
          </div>
        )}
      </div>
      <p style={{ fontSize: 13.5, color: "var(--ink-2)", marginTop: 10, lineHeight: 1.5 }}>{opp.description.slice(0, 130)}{opp.description.length > 130 ? "…" : ""}</p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
        <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>{opp.budget || "Бюджет не указан"}</span>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>до {formatDate(opp.deadline)}</span>
      </div>
    </Card>
  );
}

function OpportunityModal({ opp, open, onClose }) {
  if (!opp) return null;
  return (
    <Modal open={open} onClose={onClose} title="Возможность" width={560}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <CategoryTag categoryId={opp.categoryId} />
        <Badge tone="info">{TASK_FORMATS.find((f) => f.id === opp.format)?.label}</Badge>
        <Badge tone="neutral">{opp.sourceLabel}</Badge>
      </div>
      <h2 style={{ fontSize: 20, marginBottom: 10 }}>{opp.title}</h2>
      <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--ink-2)", marginBottom: 20 }}>{opp.description}</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
        <div><p style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>БЮДЖЕТ</p><p style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{opp.budget || "Не указан"}</p></div>
        <div><p style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>ГОРОД</p><p style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{opp.city}</p></div>
        <div><p style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>СРОК АКТУАЛЬНОСТИ</p><p style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{formatDate(opp.deadline)}</p></div>
        <div><p style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>ИСТОЧНИК</p><p style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{opp.sourceLabel}</p></div>
      </div>
      {opp.source === "hh" && opp.originalUrl && (
        <a href={opp.originalUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="secondary" full icon="link">Открыть оригинал на HeadHunter</Button>
        </a>
      )}
      {opp.source === "business" && (
        <Button variant="amber" full icon="messageCircle">Откликнуться через платформу</Button>
      )}
    </Modal>
  );
}

function OpportunitiesPage({ user, db }) {
  const [sort, setSort] = useState("relevance");
  const [filterCategory, setFilterCategory] = useState("");
  const [selected, setSelected] = useState(null);

  const list = db.opportunities
    .filter((o) => o.status === "approved")
    .map((o) => ({ ...o, score: computeMatchScore(user.competencyProfile, o) }))
    .filter((o) => !filterCategory || o.categoryId === filterCategory);

  const sorted = [...list].sort((a, b) => {
    if (sort === "relevance") return b.score - a.score;
    if (sort === "date") return new Date(b.createdAt) - new Date(a.createdAt);
    return 0;
  });

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Подходящие возможности</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        {user.competencyProfile ? "Отсортировано по релевантности вашему профилю." : "Сформируйте профиль компетенций, чтобы видеть процент совпадения."}
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 22 }}>
        <div style={{ flex: "0 1 200px" }}>
          <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} placeholder="Все направления" options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} />
        </div>
        <div style={{ flex: "0 1 200px" }}>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} options={[{ value: "relevance", label: "По релевантности" }, { value: "date", label: "По дате" }]} />
        </div>
      </div>

      {sorted.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 50 }}>
          <Icon name="briefcase" size={28} color="var(--muted-2)" />
          <p style={{ marginTop: 14, color: "var(--muted)" }}>Возможностей по выбранным фильтрам не найдено.</p>
        </Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {sorted.map((o) => (
            <OpportunityCard key={o.id} opp={o} score={user.competencyProfile ? o.score : undefined} onOpen={() => setSelected(o)} />
          ))}
        </div>
      )}
      <OpportunityModal opp={selected} open={!!selected} onClose={() => setSelected(null)} />
    </div>
  );
}

// ============================================================================
// ЛК ПОЛЬЗОВАТЕЛЯ: НАСТРОЙКИ / ПУБЛИКАЦИЯ / ПРОФИЛЬ
// ============================================================================

function UserSettingsPage({ user, updateUser, toast, db, setDB, logout }) {
  const [form, setForm] = useState({ name: user.name, city: user.city, bio: user.bio || "", phone: user.phone || "", readiness: user.readiness });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const incomingContacts = db.contacts.filter((c) => c.userId === user.id);

  function save() {
    updateUser(form);
    toast("Данные профиля сохранены", "success");
  }

  function deleteAccount() {
    setDB((d) => ({ ...d, users: d.users.filter((u) => u.id !== user.id) }));
    toast("Аккаунт и данные удалены", "info");
    logout();
  }

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 24 }}>Настройки</h1>

      <Card style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 16 }}>Основные данные</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }} className="sb-overview-grid">
          <Field label="Имя"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Город"><Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
        </div>
        <Field label="О себе"><TextArea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Коротко о том, чем вы занимаетесь" /></Field>
        <Field label="Телефон"><TextInput value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <Field label="Статус готовности">
          <Select value={form.readiness} onChange={(e) => setForm({ ...form, readiness: e.target.value })} options={[{ value: "available", label: "Доступен для задач" }, { value: "busy", label: "Занят" }]} />
        </Field>
        <Button variant="amber" onClick={save}>Сохранить изменения</Button>
      </Card>

      <Card style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 4 }}>Настройки публикации</h3>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 16 }}>По умолчанию выключено. Можно отозвать в любой момент.</p>
        <Toggle
          checked={user.publishConsent}
          onChange={(v) => {
            updateUser({ publishConsent: v });
            toast(v ? "Профиль будет показан в каталоге после модерации" : "Публикация отключена — профиль скрыт из каталога", "info");
          }}
          label="Показывать мой профиль в каталоге"
          description="Бизнес увидит ваше направление, город и описание. Личные контакты не публикуются."
        />
        {user.publishConsent && (
          <div style={{ marginTop: 14 }}>
            {user.moderationStatus === "pending" && <Badge tone="warning">На модерации</Badge>}
            {user.moderationStatus === "approved" && <Badge tone="success">Опубликован в каталоге</Badge>}
            {user.moderationStatus === "rejected" && <Badge tone="danger">Отклонён модератором</Badge>}
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 14 }}>История обращений от бизнеса</h3>
        {incomingContacts.length === 0 ? (
          <p style={{ fontSize: 13.5, color: "var(--muted)" }}>Пока нет обращений.</p>
        ) : incomingContacts.map((c) => {
          const biz = db.businesses.find((b) => b.id === c.businessId);
          return (
            <div key={c.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p style={{ fontWeight: 700, fontSize: 14 }}>{biz?.orgName}</p>
                <Badge tone={c.status === "pending" ? "warning" : c.status === "accepted" ? "success" : "neutral"}>
                  {c.status === "pending" ? "Новое" : c.status === "accepted" ? "Принято" : "Отклонено"}
                </Badge>
              </div>
              <p style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 4 }}>{c.message}</p>
              {c.status === "pending" && (
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <Button size="sm" variant="amber" onClick={() => setDB((d) => ({ ...d, contacts: d.contacts.map((x) => x.id === c.id ? { ...x, status: "accepted" } : x) }))}>Ответить</Button>
                  <Button size="sm" variant="secondary" onClick={() => setDB((d) => ({ ...d, contacts: d.contacts.map((x) => x.id === c.id ? { ...x, status: "declined" } : x) }))}>Отклонить</Button>
                </div>
              )}
            </div>
          );
        })}
      </Card>

      <Card style={{ borderColor: "var(--coral)" }}>
        <h3 style={{ fontSize: 15, marginBottom: 6, color: "var(--coral)" }}>Удаление аккаунта</h3>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14 }}>Это безвозвратно удалит ваш профиль, портфолио и историю откликов.</p>
        {!confirmDelete ? (
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>Запросить удаление аккаунта</Button>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="danger" onClick={deleteAccount}>Подтвердить удаление</Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Отмена</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================================================
// ЛК БИЗНЕСА
// ============================================================================

function NewTaskModal({ open, onClose, onSubmit }) {
  const [form, setForm] = useState({ title: "", description: "", categoryId: "design", format: "one_off", budget: "", contact: "", deadlineDays: 14 });
  const [errors, setErrors] = useState({});

  function submit() {
    const e = {};
    if (!form.title.trim()) e.title = "Укажите название задачи";
    if (!form.description.trim()) e.description = "Добавьте описание";
    if (!form.contact.trim()) e.contact = "Укажите контактные данные";
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit({
      ...form,
      deadline: new Date(Date.now() + form.deadlineDays * 86400000).toISOString(),
    });
    setForm({ title: "", description: "", categoryId: "design", format: "one_off", budget: "", contact: "", deadlineDays: 14 });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Подать новую задачу" width={560}>
      <Field label="Название задачи" required error={errors.title}>
        <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Например, Оформить ленту Instagram" error={errors.title} />
      </Field>
      <Field label="Описание" required error={errors.description}>
        <TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Что нужно сделать, какой результат ожидаете" error={errors.description} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Направление"><Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} /></Field>
        <Field label="Формат"><Select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} options={TASK_FORMATS.map((f) => ({ value: f.id, label: f.label }))} /></Field>
      </div>
      <Field label="Бюджет или вилка оплаты" hint="Опционально"><TextInput value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="Например, 50 000 – 80 000 ₸" /></Field>
      <Field label="Контактные данные" required error={errors.contact}><TextInput value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="Имя и телефон/email" error={errors.contact} /></Field>
      <Field label="Срок актуальности (дней)"><TextInput type="number" min="1" value={form.deadlineDays} onChange={(e) => setForm({ ...form, deadlineDays: Number(e.target.value) })} /></Field>
      <Button variant="amber" full onClick={submit}>Отправить на модерацию</Button>
    </Modal>
  );
}

function statusBadge(status) {
  if (status === "pending") return <Badge tone="warning">На модерации</Badge>;
  if (status === "approved") return <Badge tone="success">Опубликована</Badge>;
  if (status === "rejected") return <Badge tone="danger">Отклонена</Badge>;
  if (status === "closed") return <Badge tone="neutral">Закрыта</Badge>;
  return <Badge>{status}</Badge>;
}

function BusinessTasksPage({ business, db, setDB, toast }) {
  const [modalOpen, setModalOpen] = useState(false);
  const myTasks = db.opportunities.filter((o) => o.businessId === business.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  function submitTask(form) {
    const cat = categoryById(form.categoryId);
    const task = {
      id: uid("op"), title: form.title, description: form.description, categoryId: form.categoryId,
      format: form.format, budget: form.budget, city: business.city, contact: form.contact,
      source: "business", sourceLabel: business.orgName, businessId: business.id,
      status: "pending", createdAt: new Date().toISOString(), deadline: form.deadline,
      tags: [cat.label.toLowerCase()],
    };
    setDB((d) => ({ ...d, opportunities: [...d.opportunities, task] }));
    toast("Задача отправлена на модерацию администратору", "success");
  }

  function closeTask(id) {
    setDB((d) => ({ ...d, opportunities: d.opportunities.map((o) => o.id === id ? { ...o, status: "closed" } : o) }));
    toast("Задача закрыта", "info");
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Мои задачи</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Задачи и вакансии, поданные вашей организацией.</p>
        </div>
        <Button variant="amber" icon="plus" onClick={() => setModalOpen(true)}>Подать новую задачу</Button>
      </div>

      {myTasks.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 50 }}>
          <Icon name="briefcase" size={28} color="var(--muted-2)" />
          <p style={{ marginTop: 14, color: "var(--muted)", marginBottom: 18 }}>Вы пока не подали ни одной задачи.</p>
          <Button variant="amber" onClick={() => setModalOpen(true)}>Подать первую задачу</Button>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {myTasks.map((t) => (
            <Card key={t.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                    {statusBadge(t.status)}
                    <CategoryTag categoryId={t.categoryId} size="sm" />
                  </div>
                  <h3 style={{ fontSize: 16 }}>{t.title}</h3>
                  <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>{t.description}</p>
                  {t.status === "rejected" && t.rejectReason && (
                    <p style={{ fontSize: 12.5, color: "var(--coral)", marginTop: 6, fontWeight: 600 }}>Причина отклонения: {t.rejectReason}</p>
                  )}
                </div>
                {t.status === "approved" && (
                  <Button size="sm" variant="secondary" onClick={() => closeTask(t.id)}>Закрыть задачу</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <NewTaskModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={submitTask} />
    </div>
  );
}

function BusinessCatalogPage({ business, db, setDB, toast }) {
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterCity, setFilterCity] = useState("");
  const [filterReadiness, setFilterReadiness] = useState("");
  const [selected, setSelected] = useState(null);
  const [contactModal, setContactModal] = useState(null);
  const [message, setMessage] = useState("");

  const visibleUsers = db.users.filter((u) => u.publishConsent && u.moderationStatus === "approved");
  const filtered = visibleUsers.filter((u) => {
    if (search && !u.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCategory && !(u.competencyProfile?.directions || []).some((d) => d.categoryId === filterCategory)) return false;
    if (filterCity && u.city !== filterCity) return false;
    if (filterReadiness && u.readiness !== filterReadiness) return false;
    return true;
  });

  function sendContact() {
    if (!message.trim()) { toast("Напишите сообщение специалисту", "error"); return; }
    setDB((d) => ({
      ...d,
      contacts: [...d.contacts, { id: uid("ct"), businessId: business.id, userId: contactModal.id, message, status: "pending", createdAt: new Date().toISOString() }],
    }));
    toast("Сообщение отправлено через платформу", "success");
    setContactModal(null);
    setMessage("");
  }

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Каталог специалистов</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>Найдите молодых специалистов для ваших задач.</p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 22 }}>
        <div style={{ flex: "1 1 200px" }}><TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по имени" /></div>
        <div style={{ flex: "0 1 180px" }}><Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} placeholder="Направление" options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} /></div>
        <div style={{ flex: "0 1 160px" }}><Select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} placeholder="Город" options={CITIES.map((c) => ({ value: c, label: c }))} /></div>
        <div style={{ flex: "0 1 160px" }}><Select value={filterReadiness} onChange={(e) => setFilterReadiness(e.target.value)} placeholder="Готовность" options={[{ value: "available", label: "Доступен" }, { value: "busy", label: "Занят" }]} /></div>
      </div>

      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: 50 }}><p style={{ color: "var(--muted)" }}>Никого не найдено по выбранным фильтрам.</p></Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 16 }}>
          {filtered.map((u) => <SpecialistCard key={u.id} user={u} onOpen={() => setSelected(u)} />)}
        </div>
      )}

      <SpecialistProfileModal user={selected} open={!!selected} onClose={() => setSelected(null)} onContact={(u) => { setSelected(null); setContactModal(u); }} />

      <Modal open={!!contactModal} onClose={() => setContactModal(null)} title={`Связаться с ${contactModal?.name || ""}`} width={460}>
        <Field label="Сообщение" required>
          <TextArea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Расскажите о задаче и что вы предлагаете" />
        </Field>
        <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>Контактные данные специалиста не передаются напрямую — он получит уведомление и сможет ответить через платформу.</p>
        <Button variant="amber" full onClick={sendContact}>Отправить</Button>
      </Modal>
    </div>
  );
}

function BusinessSettingsPage({ business, updateBusiness, toast }) {
  const [form, setForm] = useState({ orgName: business.orgName, industry: business.industry, contactPerson: business.contactPerson, phone: business.phone, email: business.email, city: business.city });
  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 24 }}>Настройки организации</h1>
      <Card>
        <Field label="Название организации"><TextInput value={form.orgName} onChange={(e) => setForm({ ...form, orgName: e.target.value })} /></Field>
        <Field label="Сфера деятельности"><TextInput value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></Field>
        <Field label="Контактное лицо"><TextInput value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="Телефон"><TextInput value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><TextInput value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        </div>
        <Field label="Город"><Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
        <Button variant="amber" onClick={() => { updateBusiness(form); toast("Данные организации сохранены", "success"); }}>Сохранить</Button>
      </Card>
    </div>
  );
}

// ============================================================================
// АДМИН-ПАНЕЛЬ: МОДЕРАЦИЯ
// ============================================================================

function AdminModerationPage({ db, setDB, toast }) {
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const pendingProfiles = db.users.filter((u) => u.publishConsent && u.moderationStatus === "pending");
  const pendingTasks = db.opportunities.filter((o) => o.status === "pending");

  function approveProfile(id) {
    setDB((d) => ({ ...d, users: d.users.map((u) => u.id === id ? { ...u, moderationStatus: "approved" } : u) }));
    toast("Профиль одобрен и опубликован в каталоге", "success");
  }
  function rejectProfile(id, reason) {
    setDB((d) => ({ ...d, users: d.users.map((u) => u.id === id ? { ...u, moderationStatus: "rejected", rejectReason: reason } : u) }));
    toast("Профиль отклонён", "info");
  }
  function approveTask(id) {
    setDB((d) => ({ ...d, opportunities: d.opportunities.map((o) => o.id === id ? { ...o, status: "approved" } : o) }));
    toast("Задача опубликована", "success");
  }
  function rejectTask(id, reason) {
    setDB((d) => ({ ...d, opportunities: d.opportunities.map((o) => o.id === id ? { ...o, status: "rejected", rejectReason: reason } : o) }));
    toast("Задача отклонена", "info");
  }

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Модерация</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>Очередь профилей и задач, ожидающих проверки.</p>

      <h3 style={{ fontSize: 15, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
        Профили пользователей {pendingProfiles.length > 0 && <Badge tone="warning">{pendingProfiles.length}</Badge>}
      </h3>
      {pendingProfiles.length === 0 ? (
        <Card style={{ marginBottom: 26, padding: 24 }}><p style={{ color: "var(--muted)", fontSize: 13.5 }}>Нет профилей на модерации.</p></Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 26 }}>
          {pendingProfiles.map((u) => (
            <Card key={u.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: "50%", background: u.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700 }}>{u.name[0]}</div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14.5 }}>{u.name} <span style={{ color: "var(--muted)", fontWeight: 500 }}>· {u.city}</span></p>
                    <p style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 2 }}>{u.bio || "Без описания"}</p>
                    <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                      {(u.competencyProfile?.directions || []).map((d, i) => <CategoryTag key={i} categoryId={d.categoryId} level={d.level} size="sm" />)}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <Button size="sm" variant="amber" icon="check" onClick={() => approveProfile(u.id)}>Одобрить</Button>
                  <Button size="sm" variant="danger" icon="x" onClick={() => setRejectTarget({ type: "profile", id: u.id })}>Отклонить</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <h3 style={{ fontSize: 15, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
        Задачи от бизнеса {pendingTasks.length > 0 && <Badge tone="warning">{pendingTasks.length}</Badge>}
      </h3>
      {pendingTasks.length === 0 ? (
        <Card style={{ padding: 24 }}><p style={{ color: "var(--muted)", fontSize: 13.5 }}>Нет задач на модерации.</p></Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {pendingTasks.map((t) => (
            <Card key={t.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", gap: 8, marginBottom: 6 }}><CategoryTag categoryId={t.categoryId} size="sm" /><Badge tone="neutral">{t.sourceLabel}</Badge></div>
                  <p style={{ fontWeight: 700, fontSize: 14.5 }}>{t.title}</p>
                  <p style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 4 }}>{t.description}</p>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <Button size="sm" variant="amber" icon="check" onClick={() => approveTask(t.id)}>Одобрить</Button>
                  <Button size="sm" variant="danger" icon="x" onClick={() => setRejectTarget({ type: "task", id: t.id })}>Отклонить</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!rejectTarget} onClose={() => { setRejectTarget(null); setRejectReason(""); }} title="Причина отклонения" width={420}>
        <Field label="Комментарий" required>
          <TextArea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Например: добавьте больше примеров работ" />
        </Field>
        <Button variant="danger" full onClick={() => {
          if (!rejectReason.trim()) return;
          if (rejectTarget.type === "profile") rejectProfile(rejectTarget.id, rejectReason);
          else rejectTask(rejectTarget.id, rejectReason);
          setRejectTarget(null); setRejectReason("");
        }}>Отклонить</Button>
      </Modal>
    </div>
  );
}

// ============================================================================
// АДМИН-ПАНЕЛЬ: ВАКАНСИИ
// ============================================================================

function AdminOpportunitiesPage({ db, setDB, toast }) {
  const [tab, setTab] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");

  const list = db.opportunities.filter((o) => {
    if (tab !== "all" && o.status !== tab) return false;
    if (search && !o.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  function deactivate(id) {
    setDB((d) => ({ ...d, opportunities: d.opportunities.map((o) => o.id === id ? { ...o, status: "closed" } : o) }));
    toast("Запись деактивирована", "info");
  }

  function saveForm(form) {
    if (editing) {
      setDB((d) => ({ ...d, opportunities: d.opportunities.map((o) => o.id === editing.id ? { ...o, ...form } : o) }));
      toast("Запись обновлена", "success");
    } else {
      const cat = categoryById(form.categoryId);
      setDB((d) => ({ ...d, opportunities: [...d.opportunities, {
        id: uid("op"), ...form, source: "admin", sourceLabel: "Администратор", status: "approved",
        createdAt: new Date().toISOString(), tags: [cat.label.toLowerCase()],
        deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      }] }));
      toast("Вакансия добавлена", "success");
    }
    setModalOpen(false); setEditing(null);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div><h1 style={{ fontSize: 25 }}>Вакансии и задачи</h1><p style={{ color: "var(--muted)", marginTop: 4 }}>Управление записями из всех источников.</p></div>
        <Button variant="amber" icon="plus" onClick={() => { setEditing(null); setModalOpen(true); }}>Добавить вручную</Button>
      </div>

      <HHSyncStatusCard db={db} setDB={setDB} toast={toast} />

      <div style={{ display: "flex", gap: 8, marginBottom: 18, marginTop: 22, flexWrap: "wrap" }}>
        {[["all", "Все"], ["approved", "Опубликованные"], ["pending", "На модерации"], ["closed", "Закрытые"], ["rejected", "Отклонённые"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding: "7px 14px", borderRadius: 999, fontSize: 13, fontWeight: 700, border: "1px solid var(--line)",
            background: tab === id ? "var(--ink)" : "var(--paper)", color: tab === id ? "var(--canvas)" : "var(--ink)",
          }}>{label}</button>
        ))}
        <div style={{ flex: 1, minWidth: 160 }}><TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по названию" /></div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {list.map((o) => (
          <Card key={o.id} padding={18}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", gap: 7, marginBottom: 6, flexWrap: "wrap" }}>
                  {statusBadge(o.status)}<CategoryTag categoryId={o.categoryId} size="sm" /><Badge tone="neutral">{o.sourceLabel}</Badge>
                </div>
                <p style={{ fontWeight: 700, fontSize: 14.5 }}>{o.title}</p>
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 3 }}>{o.city} · {formatDate(o.createdAt)}</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button size="sm" variant="secondary" icon="edit" onClick={() => { setEditing(o); setModalOpen(true); }}>Изменить</Button>
                {o.status !== "closed" && <Button size="sm" variant="danger" icon="x" onClick={() => deactivate(o.id)}>Деактивировать</Button>}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <OpportunityFormModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} initial={editing} onSubmit={saveForm} />
    </div>
  );
}

function OpportunityFormModal({ open, onClose, initial, onSubmit }) {
  const [form, setForm] = useState({ title: "", description: "", categoryId: "design", format: "one_off", budget: "", city: "Актау", contact: "" });
  useEffect(() => {
    if (initial) setForm({ title: initial.title, description: initial.description, categoryId: initial.categoryId, format: initial.format, budget: initial.budget || "", city: initial.city, contact: initial.contact || "" });
    else setForm({ title: "", description: "", categoryId: "design", format: "one_off", budget: "", city: "Актау", contact: "" });
  }, [initial, open]);

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Редактировать запись" : "Добавить вакансию вручную"} width={560}>
      <Field label="Название" required><TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
      <Field label="Описание" required><TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Направление"><Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} /></Field>
        <Field label="Формат"><Select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} options={TASK_FORMATS.map((f) => ({ value: f.id, label: f.label }))} /></Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Город"><Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} options={CITIES.map((c) => ({ value: c, label: c }))} /></Field>
        <Field label="Бюджет"><TextInput value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></Field>
      </div>
      <Field label="Контакт"><TextInput value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
      <Button variant="amber" full onClick={() => onSubmit(form)}>{initial ? "Сохранить" : "Добавить"}</Button>
    </Modal>
  );
}

function HHSyncStatusCard({ db, setDB, toast }) {
  const [syncing, setSyncing] = useState(false);
  const sync = db.hhSync;

  function manualSync() {
    setSyncing(true);
    setTimeout(() => {
      setDB((d) => ({ ...d, hhSync: { ...d.hhSync, lastSyncAt: new Date().toISOString(), fetchedCount: sync.fetchedCount + Math.floor(Math.random() * 3), newCount: Math.floor(Math.random() * 3), errors: 0, status: "ok" } }));
      setSyncing(false);
      toast("Синхронизация с HeadHunter API выполнена", "success");
    }, 1200);
  }

  return (
    <Card style={{ background: "var(--ink)", color: "var(--canvas)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Icon name="refresh" size={17} color="var(--amber)" />
            <h3 style={{ fontSize: 15 }}>Интеграция с HeadHunter API</h3>
            <Badge tone={sync.status === "ok" ? "success" : "danger"}>{sync.status === "ok" ? "Работает" : "Ошибка"}</Badge>
          </div>
          <p style={{ fontSize: 12.5, opacity: 0.7 }}>Последняя синхронизация: {timeAgo(sync.lastSyncAt)} ({formatDate(sync.lastSyncAt)})</p>
          <div style={{ display: "flex", gap: 22, marginTop: 12 }}>
            <div><p style={{ fontSize: 20, fontWeight: 700 }}>{sync.fetchedCount}</p><p style={{ fontSize: 11, opacity: 0.6 }}>получено вакансий</p></div>
            <div><p style={{ fontSize: 20, fontWeight: 700, color: "var(--mint)" }}>+{sync.newCount}</p><p style={{ fontSize: 11, opacity: 0.6 }}>новых</p></div>
            <div><p style={{ fontSize: 20, fontWeight: 700 }}>{sync.errors}</p><p style={{ fontSize: 11, opacity: 0.6 }}>ошибок</p></div>
          </div>
        </div>
        <Button variant="amber" size="sm" loading={syncing} onClick={manualSync}>Синхронизировать сейчас</Button>
      </div>
      <p style={{ fontSize: 11.5, opacity: 0.5, marginTop: 14, lineHeight: 1.5 }}>
        Синхронизация раз в сутки по расписанию. Автоматический сбор данных с площадок без официального API (включая Astana Hub) не выполняется — это вне объёма MVP.
      </p>
    </Card>
  );
}

// ============================================================================
// АДМИН-ПАНЕЛЬ: КАТЕГОРИИ
// ============================================================================

function AdminCategoriesPage({ db, setDB, toast }) {
  const [newCat, setNewCat] = useState("");
  const [editId, setEditId] = useState(null);
  const [editLabel, setEditLabel] = useState("");

  function addCategory() {
    if (!newCat.trim()) return;
    const id = newCat.trim().toLowerCase().replace(/\s+/g, "_");
    setDB((d) => ({ ...d, categories: [...d.categories, { id, label: newCat.trim(), color: "#9499A3" }] }));
    setNewCat("");
    toast("Категория добавлена", "success");
  }

  function saveEdit() {
    setDB((d) => ({ ...d, categories: d.categories.map((c) => c.id === editId ? { ...c, label: editLabel } : c) }));
    setEditId(null);
    toast("Категория обновлена", "success");
  }

  function countUsage(catId) {
    return db.opportunities.filter((o) => o.categoryId === catId).length + db.users.filter((u) => (u.competencyProfile?.directions || []).some((d) => d.categoryId === catId)).length;
  }

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Категории компетенций</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>Управление направлениями, используемыми в профилях и вакансиях.</p>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <TextInput value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Название новой категории" onKeyDown={(e) => e.key === "Enter" && addCategory()} />
          <Button variant="amber" icon="plus" onClick={addCategory}>Добавить</Button>
        </div>
      </Card>

      <Card padding={0}>
        {db.categories.map((c, i) => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: i < db.categories.length - 1 ? "1px solid var(--line)" : "none" }}>
            {editId === c.id ? (
              <div style={{ display: "flex", gap: 8, flex: 1, marginRight: 12 }}>
                <TextInput value={editLabel} onChange={(e) => setEditLabel(e.target.value)} />
                <Button size="sm" variant="amber" onClick={saveEdit}>Сохранить</Button>
                <Button size="sm" variant="secondary" onClick={() => setEditId(null)}>Отмена</Button>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: c.color }} />
                  <span style={{ fontWeight: 700, fontSize: 14.5 }}>{c.label}</span>
                  <Badge tone="neutral">{countUsage(c.id)} использований</Badge>
                </div>
                <button onClick={() => { setEditId(c.id); setEditLabel(c.label); }} style={{ background: "none", border: "none", color: "var(--muted)", padding: 6 }}>
                  <Icon name="edit" size={16} />
                </button>
              </>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}

// ============================================================================
// АДМИН-ПАНЕЛЬ: ПОЛЬЗОВАТЕЛИ И БЛОКИРОВКИ
// ============================================================================

function AdminUsersPage({ db, setDB, toast }) {
  const [tab, setTab] = useState("users");
  const list = tab === "users" ? db.users : db.businesses;

  function toggleBlock(id) {
    if (tab === "users") {
      setDB((d) => ({ ...d, users: d.users.map((u) => u.id === id ? { ...u, moderationStatus: u.moderationStatus === "blocked" ? "approved" : "blocked" } : u) }));
    } else {
      setDB((d) => ({ ...d, businesses: d.businesses.map((b) => b.id === id ? { ...b, moderationStatus: b.moderationStatus === "blocked" ? "approved" : "blocked" } : b) }));
    }
    toast("Статус учётной записи обновлён", "info");
  }

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Учётные записи</h1>
      <p style={{ color: "var(--muted)", marginBottom: 20 }}>Просмотр и блокировка нарушителей правил платформы.</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        <button onClick={() => setTab("users")} style={{ padding: "7px 14px", borderRadius: 999, fontWeight: 700, fontSize: 13, border: "1px solid var(--line)", background: tab === "users" ? "var(--ink)" : "var(--paper)", color: tab === "users" ? "var(--canvas)" : "var(--ink)" }}>Пользователи ({db.users.length})</button>
        <button onClick={() => setTab("business")} style={{ padding: "7px 14px", borderRadius: 999, fontWeight: 700, fontSize: 13, border: "1px solid var(--line)", background: tab === "business" ? "var(--ink)" : "var(--paper)", color: tab === "business" ? "var(--canvas)" : "var(--ink)" }}>Бизнес ({db.businesses.length})</button>
      </div>
      <Card padding={0}>
        {list.map((u, i) => (
          <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderBottom: i < list.length - 1 ? "1px solid var(--line)" : "none", flexWrap: "wrap", gap: 10 }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14.5 }}>{u.name || u.orgName}</p>
              <p style={{ fontSize: 12.5, color: "var(--muted)" }}>{u.email} · {u.city}</p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {u.moderationStatus === "blocked" ? <Badge tone="danger">Заблокирован</Badge> : <Badge tone="success">Активен</Badge>}
              <Button size="sm" variant={u.moderationStatus === "blocked" ? "secondary" : "danger"} onClick={() => toggleBlock(u.id)}>
                {u.moderationStatus === "blocked" ? "Разблокировать" : "Заблокировать"}
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ============================================================================
// АДМИН-ПАНЕЛЬ: АНАЛИТИКА
// ============================================================================

function StatBlock({ label, value, icon, color }) {
  return (
    <Card padding={20}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700, marginBottom: 8 }}>{label}</p>
          <p style={{ fontSize: 28, fontWeight: 700, fontFamily: "var(--font-display)" }}>{value}</p>
        </div>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}1A`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} size={18} color={color} />
        </div>
      </div>
    </Card>
  );
}

function AdminAnalyticsPage({ db }) {
  const totalUsers = db.users.length;
  const totalPortfolios = db.users.filter((u) => u.portfolio.length > 0).length;
  const totalProfiles = db.users.filter((u) => u.competencyProfile).length;
  const publishedCards = db.users.filter((u) => u.publishConsent && u.moderationStatus === "approved").length;
  const submittedTasks = db.opportunities.filter((o) => o.source === "business").length;
  const businessContacts = db.contacts.length;

  const byCategory = CATEGORIES.map((c) => ({
    ...c,
    count: db.users.filter((u) => (u.competencyProfile?.directions || []).some((d) => d.categoryId === c.id)).length,
  })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);
  const maxCount = Math.max(...byCategory.map((c) => c.count), 1);

  return (
    <div>
      <h1 style={{ fontSize: 25, marginBottom: 4 }}>Базовая аналитика</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>Показатели пилота для отчётности по гранту.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        <StatBlock label="Регистраций" value={totalUsers + db.businesses.length} icon="users" color="#5B8DEF" />
        <StatBlock label="Загрузили портфолио" value={totalPortfolios} icon="upload" color="var(--amber-deep)" />
        <StatBlock label="Сформировано профилей" value={totalProfiles} icon="sparkles" color="var(--mint)" />
        <StatBlock label="Опубликовано в каталоге" value={publishedCards} icon="eye" color="#B07CD6" />
        <StatBlock label="Подано задач бизнесом" value={submittedTasks} icon="briefcase" color="#2BB3B3" />
        <StatBlock label="Обращений к специалистам" value={businessContacts} icon="messageCircle" color="var(--coral)" />
      </div>

      <Card>
        <h3 style={{ fontSize: 15, marginBottom: 16 }}>Распределение направлений в профилях</h3>
        {byCategory.length === 0 ? <p style={{ color: "var(--muted)", fontSize: 13.5 }}>Недостаточно данных.</p> : byCategory.map((c) => (
          <div key={c.id} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{c.label}</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{c.count}</span>
            </div>
            <ProgressBar value={c.count} max={maxCount} color={c.color} height={7} />
          </div>
        ))}
      </Card>
    </div>
  );
}

// ============================================================================
// PWA: ПРЕДЛОЖЕНИЕ УСТАНОВКИ ("Добавить на экран домой")
// ============================================================================

function InstallPWABanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("sb_pwa_dismissed") === "1");

  useEffect(() => {
    const ua = window.navigator.userAgent;
    const iosDetected = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    setIsIos(iosDetected);

    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    if (standalone) return;

    function handler(e) {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    }
    window.addEventListener("beforeinstallprompt", handler);

    if (iosDetected && !dismissed) {
      const t = setTimeout(() => setVisible(true), 1800);
      return () => { clearTimeout(t); window.removeEventListener("beforeinstallprompt", handler); };
    }
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!visible || dismissed) return null;

  function dismiss() {
    setVisible(false);
    setDismissed(true);
    localStorage.setItem("sb_pwa_dismissed", "1");
  }

  async function install() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setVisible(false);
    }
  }

  return (
    <div style={{
      position: "fixed", bottom: 16, left: 16, right: 16, zIndex: 1500, maxWidth: 420, margin: "0 auto",
      background: "var(--ink)", color: "var(--canvas)", borderRadius: 16, padding: "16px 18px",
      boxShadow: "var(--shadow-3)", display: "flex", gap: 12, alignItems: "flex-start", animation: "sb-rise 0.3s ease",
    }}>
      <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--amber)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name="smartphone" size={19} color="var(--ink)" />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 700, fontSize: 14 }}>Установите SkillBridge на телефон</p>
        {isIos ? (
          <p style={{ fontSize: 12.5, opacity: 0.75, marginTop: 4, lineHeight: 1.5 }}>
            Нажмите «Поделиться» <Icon name="arrowRight" size={11} /> и выберите «На экран «Домой»».
          </p>
        ) : (
          <p style={{ fontSize: 12.5, opacity: 0.75, marginTop: 4, lineHeight: 1.5 }}>Быстрый доступ с экрана домой, работает как приложение.</p>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {!isIos && <Button size="sm" variant="amber" onClick={install}>Установить</Button>}
          <Button size="sm" variant="ghost" style={{ color: "var(--canvas)" }} onClick={dismiss}>Не сейчас</Button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ============================================================================

const RESPONSIVE_CSS = `
@media (min-width: 880px) {
  .sb-desktop-nav { display: flex !important; }
  .sb-mobile-only { display: none !important; }
  .sb-sidebar { display: flex !important; }
}
@media (max-width: 879px) {
  .sb-overview-grid { grid-template-columns: 1fr !important; }
}
`;

function App() {
  const [db, setDB] = useState(loadDB);
  const [currentUser, setCurrentUser] = useState(null);
  const [route, setRoute] = useState("home");
  const [dashRoute, setDashRoute] = useState("overview");
  const [toasts, setToasts] = useState([]);
  const [specialistModal, setSpecialistModal] = useState(null);

  useEffect(() => { saveDB(db); }, [db]);

  useEffect(() => {
    const styleEl = document.createElement("style");
    styleEl.textContent = RESPONSIVE_CSS;
    document.head.appendChild(styleEl);
    return () => document.head.removeChild(styleEl);
  }, []);

  const toast = useCallback((message, tone = "info") => {
    const id = uid("t");
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  function nav(r) {
    setRoute(r);
    window.scrollTo(0, 0);
  }

  function login(account) {
    setCurrentUser(account);
    setDashRoute("overview");
    setRoute(account.role === "user" ? "dash-user" : account.role === "business" ? "dash-business" : "dash-admin");
    toast(`Добро пожаловать, ${account.name || account.orgName}!`, "success");
  }

  function logout() {
    setCurrentUser(null);
    setRoute("home");
    setDashRoute("overview");
  }

  function updateCurrentUser(patch) {
    setDB((d) => ({ ...d, users: d.users.map((u) => u.id === currentUser.id ? { ...u, ...patch } : u) }));
    setCurrentUser((u) => ({ ...u, ...patch }));
  }

  function updateCurrentBusiness(patch) {
    setDB((d) => ({ ...d, businesses: d.businesses.map((b) => b.id === currentUser.id ? { ...b, ...patch } : b) }));
    setCurrentUser((u) => ({ ...u, ...patch }));
  }

  // Держим currentUser синхронизированным с БД (на случай изменений админом и т.п.)
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === "user") {
      const fresh = db.users.find((u) => u.id === currentUser.id);
      if (fresh && JSON.stringify(fresh) !== JSON.stringify(currentUser)) setCurrentUser(fresh);
    } else if (currentUser.role === "business") {
      const fresh = db.businesses.find((u) => u.id === currentUser.id);
      if (fresh && JSON.stringify(fresh) !== JSON.stringify(currentUser)) setCurrentUser(fresh);
    }
  }, [db]);

  // ---------------- ГОСТЕВЫЕ МАРШРУТЫ ----------------
  if (!currentUser) {
    const guestPages = { home: HomePage, catalog: CatalogPage, about: AboutPage, faq: FAQPage, login: LoginPage, register: RegisterPage };
    return (
      <div>
        <GuestHeader nav={nav} current={route} />
        {route === "home" && <HomePage nav={nav} db={db} />}
        {route === "catalog" && <CatalogPage db={db} nav={nav} anonymized openSpecialist={(u) => setSpecialistModal(u)} />}
        {route === "about" && <AboutPage />}
        {route === "faq" && <FAQPage />}
        {route === "login" && <LoginPage nav={nav} db={db} login={login} toast={toast} />}
        {route === "register" && <RegisterPage nav={nav} db={db} setDB={setDB} login={login} toast={toast} />}
        <GuestFooter nav={nav} />
        <SpecialistProfileModal user={specialistModal} open={!!specialistModal} onClose={() => setSpecialistModal(null)} anonymized />
        <InstallPWABanner />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </div>
    );
  }

  // ---------------- ЛК ПОЛЬЗОВАТЕЛЯ ----------------
  if (currentUser.role === "user") {
    const navItems = [
      { id: "overview", label: "Обзор", icon: "home" },
      { id: "portfolio", label: "Портфолио", icon: "upload" },
      { id: "profile-ai", label: "Профиль компетенций", icon: "sparkles" },
      { id: "opportunities", label: "Возможности", icon: "target" },
      { id: "settings", label: "Настройки", icon: "settings" },
    ];
    return (
      <DashboardShell navItems={navItems} current={dashRoute} onNav={setDashRoute} user={currentUser} onLogout={logout} title="Личный кабинет">
        {dashRoute === "overview" && <UserOverview user={currentUser} db={db} onNav={setDashRoute} />}
        {dashRoute === "portfolio" && <PortfolioPage user={currentUser} updateUser={updateCurrentUser} toast={toast} onNav={setDashRoute} />}
        {dashRoute === "profile-ai" && <CompetencyProfilePage user={currentUser} updateUser={updateCurrentUser} toast={toast} />}
        {dashRoute === "opportunities" && <OpportunitiesPage user={currentUser} db={db} />}
        {dashRoute === "settings" && <UserSettingsPage user={currentUser} updateUser={updateCurrentUser} toast={toast} db={db} setDB={setDB} logout={logout} />}
        <InstallPWABanner />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </DashboardShell>
    );
  }

  // ---------------- ЛК БИЗНЕСА ----------------
  if (currentUser.role === "business") {
    const navItems = [
      { id: "tasks", label: "Мои задачи", icon: "briefcase" },
      { id: "catalog", label: "Каталог специалистов", icon: "users" },
      { id: "settings", label: "Настройки", icon: "settings" },
    ];
    return (
      <DashboardShell navItems={navItems} current={dashRoute === "overview" ? "tasks" : dashRoute} onNav={setDashRoute} user={currentUser} onLogout={logout} title="Кабинет бизнеса">
        {(dashRoute === "tasks" || dashRoute === "overview") && <BusinessTasksPage business={currentUser} db={db} setDB={setDB} toast={toast} />}
        {dashRoute === "catalog" && <BusinessCatalogPage business={currentUser} db={db} setDB={setDB} toast={toast} />}
        {dashRoute === "settings" && <BusinessSettingsPage business={currentUser} updateBusiness={updateCurrentBusiness} toast={toast} />}
        <InstallPWABanner />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
      </DashboardShell>
    );
  }

  // ---------------- АДМИН-ПАНЕЛЬ ----------------
  const adminNavItems = [
    { id: "moderation", label: "Модерация", icon: "shield", badge: (db.users.filter((u) => u.publishConsent && u.moderationStatus === "pending").length + db.opportunities.filter((o) => o.status === "pending").length) || undefined },
    { id: "opportunities", label: "Вакансии", icon: "briefcase" },
    { id: "categories", label: "Категории", icon: "grid" },
    { id: "accounts", label: "Учётные записи", icon: "users" },
    { id: "analytics", label: "Аналитика", icon: "barChart" },
  ];
  return (
    <DashboardShell navItems={adminNavItems} current={dashRoute === "overview" ? "moderation" : dashRoute} onNav={setDashRoute} user={currentUser} onLogout={logout} title="Админ-панель">
      {(dashRoute === "moderation" || dashRoute === "overview") && <AdminModerationPage db={db} setDB={setDB} toast={toast} />}
      {dashRoute === "opportunities" && <AdminOpportunitiesPage db={db} setDB={setDB} toast={toast} />}
      {dashRoute === "categories" && <AdminCategoriesPage db={db} setDB={setDB} toast={toast} />}
      {dashRoute === "accounts" && <AdminUsersPage db={db} setDB={setDB} toast={toast} />}
      {dashRoute === "analytics" && <AdminAnalyticsPage db={db} />}
      <InstallPWABanner />
      <ToastHost toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
    </DashboardShell>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
