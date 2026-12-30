import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message) return res.status(400).json({ error: "پیام خالی است." });
    if (message.length > 4000) return res.status(413).json({ error: "پیام خیلی طولانی است." });
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "کلید API روی سرور تنظیم نشده است." });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.3-astra",
      instructions: "تو دستیار هوشمند سایت ورزش‌پلاس هستی. به فارسی روان و دوستانه پاسخ بده. درباره ورزش دقیق و مفید باش، اما به پرسش‌های عمومی، علمی و درسی نیز پاسخ بده. اگر از نتیجه زنده یا خبر جدید مطمئن نیستی، ادعای زنده یا قطعی نکن و شفاف بگو که نیاز به منبع به‌روز دارد.",
      input: message
    });

    res.json({ reply: response.output_text || "متأسفم، پاسخی تولید نشد." });
  } catch (error) {
    console.error("OpenAI API error:", error?.status || error?.message || error);
    res.status(500).json({ error: "در ارتباط با دستیار مشکلی پیش آمد. کمی بعد دوباره تلاش کن." });
  }
});

app.listen(port, () => console.log(`Varzesh Plus is running on port ${port}`));
