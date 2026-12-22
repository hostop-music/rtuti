const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const apiKey = Deno.env.get("CLOUDRU_API_KEY");
    const modelName = Deno.env.get("CLOUDRU_MODEL") || "ai-sage/GigaChat3-10B-A1.8B";
    if (!apiKey) return json({ error: "ИИ-провайдер ещё не подключён: для запуска нужен CLOUDRU_API_KEY в Supabase Secrets." }, 503);

    const body = await req.json();
    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) return json({ error: "Некорректная история диалога." }, 400);

    const safeMessages = messages.map((message: unknown) => {
      if (!message || typeof message !== "object") throw new Error("Invalid message");
      const item = message as { role?: string; content?: string };
      if (!["user", "assistant"].includes(item.role || "") || typeof item.content !== "string" || item.content.length > 8000) throw new Error("Invalid message");
      return { role: item.role, content: item.content };
    });
    if (safeMessages[safeMessages.length - 1].role !== "user") return json({ error: "Последнее сообщение должно быть от пользователя." }, 400);

    const response = await fetch("https://foundation-models.api.cloud.ru/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "system", content: "Ты Ртуть, полезный русскоязычный ИИ-ассистент. Отвечай ясно, честно обозначай неопределённость и не выдумывай факты." }, ...safeMessages],
        temperature: 0.7,
        max_tokens: 1200,
      }),
    });

    const result = await response.json();
    if (!response.ok) return json({ error: "Cloud.ru Foundation Models временно не принял запрос.", details: result?.message || result?.error?.message || null }, 502);
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return json({ error: "Модель не вернула текст." }, 502);
    return json({ answer });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Internal error" }, 400);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}