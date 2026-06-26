// SkillBridge Kazakhstan — минимальный backend-прокси для AI-анализа портфолио.
//
// ЗАЧЕМ ЭТО НУЖНО:
// Браузер не может безопасно хранить секретный API-ключ Anthropic — любой ключ,
// вставленный в клиентский JS, виден всем посетителям сайта. Поэтому реальный
// вызов к api.anthropic.com должен идти через сервер, который хранит ключ
// в переменной окружения и не отдаёт его наружу.
//
// КАК ПОДКЛЮЧИТЬ:
// 1. npm install
// 2. Создайте файл .env с строкой: ANTHROPIC_API_KEY=sk-ant-...
// 3. npm start (по умолчанию слушает порт 3001)
// 4. В app.js (фронтенд) замените константу AI_ANALYSIS_ENDPOINT на адрес
//    этого сервера, например: "https://api.вашдомен.kz/analyze"

const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.ANTHROPIC_API_KEY;

app.use(cors()); // на проде сузьте до конкретного домена фронтенда
app.use(express.json({ limit: "1mb" }));

// Простейший rate-limit в памяти процесса: не более 5 запросов в сутки на IP.
// На проде замените на Redis/БД — память сбрасывается при перезапуске сервера.
const DAILY_LIMIT = 5;
const usage = new Map(); // ip -> { date: 'YYYY-MM-DD', count: n }

function checkAndIncrementLimit(ip) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = usage.get(ip);
  if (!entry || entry.date !== today) {
    usage.set(ip, { date: today, count: 1 });
    return true;
  }
  if (entry.count >= DAILY_LIMIT) return false;
  entry.count += 1;
  return true;
}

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

app.post("/analyze", async (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({ error: "Сервер не настроен: отсутствует ANTHROPIC_API_KEY" });
  }

  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  if (!checkAndIncrementLimit(ip)) {
    return res.status(429).json({ error: "Превышен суточный лимит запусков анализа (5 в сутки)" });
  }

  const { portfolioItems } = req.body || {};
  if (!Array.isArray(portfolioItems) || portfolioItems.length === 0) {
    return res.status(400).json({ error: "Не переданы материалы портфолио" });
  }

  const materialsDescription = portfolioItems
    .map((item, i) => {
      const typeLabel = item.type === "file" ? `файл (${item.kind})` : `ссылка (${item.kind})`;
      const safeName = String(item.name || "").slice(0, 200);
      const safeDesc = String(item.description || "").slice(0, 500);
      return `${i + 1}. ${typeLabel} — "${safeName}". Описание от пользователя: ${safeDesc ? `"${safeDesc}"` : "(не указано)"}`;
    })
    .join("\n");

  const userMessage = `Материалы портфолио пользователя (${portfolioItems.length} шт.):\n\n${materialsDescription}\n\nСформируй профиль компетенций строго в формате JSON, как описано в системной инструкции.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: ANALYSIS_SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", response.status, errText);
      return res.status(502).json({ error: "Ошибка сервиса AI-анализа", status: response.status });
    }

    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === "text");
    if (!textBlock || !textBlock.text) {
      return res.status(502).json({ error: "Пустой ответ от модели" });
    }

    let cleaned = textBlock.text.trim();
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "");

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      return res.status(502).json({ error: "Не удалось разобрать ответ модели как JSON" });
    }

    res.json(parsed);
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(500).json({ error: "Внутренняя ошибка прокси-сервера" });
  }
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`SkillBridge AI-прокси запущен на порту ${PORT}`);
});
