const { getLabEaseAIReply } = require("../services/ai.service");

const requestLog = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 12;

function isRateLimited(userId) {
  const now = Date.now();
  const previous = requestLog.get(String(userId)) || [];
  const recent = previous.filter((timestamp) => now - timestamp < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestLog.set(String(userId), recent);
    return true;
  }

  recent.push(now);
  requestLog.set(String(userId), recent);

  if (requestLog.size > 5000) {
    for (const [key, timestamps] of requestLog.entries()) {
      if (!timestamps.some((timestamp) => now - timestamp < WINDOW_MS)) {
        requestLog.delete(key);
      }
    }
  }

  return false;
}

async function chatWithLabEaseAI(req, res) {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !["student", "teacher", "admin"].includes(userRole)) {
      return res.status(403).json({ message: "You are not allowed to use the AI assistant." });
    }

    if (isRateLimited(userId)) {
      return res.status(429).json({
        message: "You've sent several messages. Please wait a minute and try again.",
      });
    }

    const messages = req.body?.messages;

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
      return res.status(400).json({
        message: "Send between 1 and 12 recent chat messages.",
      });
    }

    const normalizedMessages = [];
    let totalCharacters = 0;

    for (const message of messages) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim() ||
        message.content.length > 1200
      ) {
        return res.status(400).json({ message: "One of the chat messages is invalid." });
      }

      totalCharacters += message.content.length;
      normalizedMessages.push({
        role: message.role,
        content: message.content.trim(),
      });
    }

    if (totalCharacters > 6000 || normalizedMessages.at(-1)?.role !== "user") {
      return res.status(400).json({ message: "The chat request is too long or incomplete." });
    }

    const reply = await getLabEaseAIReply({
      messages: normalizedMessages,
      userRole,
    });

    return res.status(200).json({
      status: "success",
      reply,
    });
  } catch (error) {
    if (error.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({ message: error.message });
    }

    console.error("LabEase AI request failed:", error.status || error.code || error.message);

    if (error.status === 401 || error.status === 403) {
      return res.status(502).json({
        message: "The AI service rejected the configured API key. Check OPENAI_API_KEY in backend/.env.",
      });
    }

    if (error.status === 429) {
      return res.status(503).json({
        message: "The AI service is temporarily rate-limited or your API usage limit has been reached. Please try again later.",
      });
    }

    return res.status(502).json({
      message: "The AI assistant could not respond right now. Please try again.",
    });
  }
}

module.exports = { chatWithLabEaseAI };
