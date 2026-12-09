
const http = require("http");

const PORT = process.env.PORT || 3000;
const SITE_URL = "https://mushajiev1-tech.github.io/ai-assistant/";

async function sendTelegram(chatId, text, replyMarkup = null) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) throw new Error("Telegram token missing");

  const payload = { chat_id: chatId, text };

  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error("Telegram delivery failed");
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      success: true,
      service: "AI Assistant"
    }));
  }

  if (req.method !== "POST") {
    res.writeHead(405);
    return res.end("Method not allowed");
  }

  try {
    let body = "";

    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100000) {
        throw new Error("Request too large");
      }
    }

    const data = JSON.parse(body);

    // Сообщения от Telegram
    if (
      data.message &&
      typeof data.message === "object" &&
      data.message.chat
    ) {
      const chatId = data.message.chat.id;
      const command = String(data.message.text || "").trim();

      if (/^\/start(@\S+)?(\s|$)/i.test(command)) {
        await sendTelegram(
          chatId,
          "👋 Добро пожаловать в AI Assistant!\n\nХочешь научиться использовать искусственный интеллект для работы, бизнеса и повседневной жизни?\n\nМы поможем тебе:\n🚀 Освоить ChatGPT с нуля.\n⚙️ Настроить персонального ИИ-помощника.\n💡 Научиться создавать рекламные тексты, баннеры и идеи для продвижения бизнеса.\n✨ Открыть возможности искусственного интеллекта.\n\nНе нужно быть специалистом — начни с нуля, а мы поможем разобраться!\n\n👇 Нажми на кнопку ниже и узнай, чем мы можем быть полезны тебе.",
          {
            inline_keyboard: [
              [
                {
                  text: "🌐 Открыть AI Assistant",
                  url: SITE_URL
                }
              ]
            ]
          }
        );
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: true }));
    }

    // Заявки с сайта
    const name = String(data.name || "").trim();
    const telegram = String(data.telegram || "").trim();
    const service = String(data.service || "").trim();
    const message = String(data.message || "").trim();

    if (!name || !service) {
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        success: false,
        error: "Заполните обязательные поля"
      }));
    }

    const text = [
      "🔥 НОВАЯ ЗАЯВКА",
      "",
      `👤 Имя: ${name}`,
      `📱 Telegram клиента: ${telegram || "Не указан"}`,
      `🛠 Услуга: ${service}`,
      `💬 Комментарий: ${message || "Нет"}`
    ].join("\n");

    await sendTelegram(process.env.TELEGRAM_CHAT_ID, text);

    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true }));

  } catch (error) {
    console.error("Server error:", error);
    res.writeHead(500, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      success: false,
      error: "Не удалось выполнить запрос"
    }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on port ${PORT}`);
});
