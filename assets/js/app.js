(() => {
  const config = window.RTUT_CONFIG;
  const { createClient } = window.supabase || {};
  const statusEl = document.getElementById("connection");
  const checkButton = document.getElementById("check-ai");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("prompt");
  const send = document.getElementById("send");
  const messagesEl = document.getElementById("messages");
  const start = document.getElementById("start");
  if (!config || !createClient) {
    statusEl.textContent = "ошибка конфигурации Supabase";
    return;
  }

  const client = createClient(config.supabaseUrl, config.supabasePublishableKey);
  let history = [];
  let ready = false;
  let conversationId = null;
  let userId = null;
  let modelReady = false;

  function addMessage(role, content) {
    const node = document.createElement("div");
    node.className = "message " + role;
    node.textContent = content;
    messagesEl.appendChild(node);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return node;
  }

  function readableError(error) {
    const message = error?.message || String(error || "неизвестная ошибка");
    if (/anonymous|sign.?in|not enabled/i.test(message)) {
      return "Гостевой вход отключён. В Supabase открой Authentication → Sign In / Providers → Anonymous и включи Anonymous Sign-Ins.";
    }
    if (/401|unauthorized|jwt/i.test(message)) {
      return "Supabase отклонил авторизацию. Проверь гостевой вход и настройки Edge Function.";
    }
    if (/CLOUDRU_API_KEY|provider.*not.*connected/i.test(message)) {
      return "Не найден CLOUDRU_API_KEY в Edge Function Secrets. Проверь имя секрета.";
    }
    return message;
  }

  async function connect() {
    statusEl.textContent = "подключение к Supabase…";
    const current = await client.auth.getSession();
    if (current.error) throw current.error;
    let session = current.data.session;
    if (!session) {
      const signed = await client.auth.signInAnonymously();
      if (signed.error) throw signed.error;
      session = signed.data.session;
    }
    if (!session?.user?.id) throw new Error("Supabase не вернул пользовательскую сессию.");
    userId = session.user.id;
    ready = true;
    statusEl.textContent = "Supabase подключён · ИИ не проверен";
    checkButton.disabled = false;
    checkButton.textContent = "Проверить ИИ";
  }

  async function checkAI() {
    if (!ready || checkButton.disabled) return;
    checkButton.disabled = true;
    checkButton.textContent = "Проверяю…";
    statusEl.textContent = "проверка Cloud.ru…";
    try {
      const { data, error } = await client.functions.invoke("rtut-ai", {
        body: { messages: [{ role: "user", content: "Ответь одним словом: готово." }] }
      });
      if (error) {
        const context = error.context;
        let detail = error.message || "ошибка вызова функции";
        if (context && typeof context.json === "function") {
          try {
            const payload = await context.json();
            detail = payload.error || payload.message || detail;
            if (payload.details) detail += " · " + payload.details;
          } catch (_) {}
        }
        throw new Error(detail);
      }
      if (typeof data?.answer !== "string" || !data.answer.trim()) {
        throw new Error(data?.error || "Модель не вернула ответ.");
      }
      modelReady = true;
      statusEl.textContent = "ИИ подключён · Cloud.ru отвечает";
      checkButton.textContent = "Проверка успешна";
      addMessage("assistant", "Проверка ИИ прошла успешно. Cloud.ru отвечает.");
    } catch (error) {
      modelReady = false;
      statusEl.textContent = "ИИ пока не отвечает";
      checkButton.textContent = "Повторить проверку";
      addMessage("assistant", "Проверка не прошла: " + readableError(error));
    } finally {
      checkButton.disabled = false;
    }
  }

  async function ensureConversation(firstMessage) {
    if (conversationId) return conversationId;
    const { data, error } = await client.from("conversations")
      .insert({ user_id: userId, title: firstMessage.slice(0, 100) || "Новый разговор" })
      .select("id").single();
    if (error) throw error;
    conversationId = data.id;
    return conversationId;
  }

  async function saveMessage(role, content) {
    const id = await ensureConversation(content);
    const { error } = await client.from("messages").insert({
      conversation_id: id, user_id: userId, role, content
    });
    if (error) throw error;
  }

  start.addEventListener("click", () => {
    document.getElementById("intro").classList.add("hidden");
    input.focus();
  });
  checkButton.addEventListener("click", checkAI);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;
    if (!ready) {
      addMessage("assistant", "Сначала дождись подключения к Supabase.");
      return;
    }
    if (!modelReady) {
      addMessage("assistant", "Сначала нажми «Проверить ИИ» вверху страницы. Так мы узнаем, отвечает ли модель.");
      return;
    }
    input.value = "";
    addMessage("user", text);
    history.push({ role: "user", content: text });
    send.disabled = true;
    const pending = addMessage("assistant", "Думаю…");
    try {
      await saveMessage("user", text);
      const { data, error } = await client.functions.invoke("rtut-ai", { body: { messages: history.slice(-20) } });
      if (error) throw error;
      const answer = data?.answer;
      if (typeof answer !== "string" || !answer.trim()) throw new Error(data?.error || "Модель вернула пустой ответ.");
      pending.textContent = answer;
      history.push({ role: "assistant", content: answer });
      await saveMessage("assistant", answer);
    } catch (error) {
      pending.textContent = "Не удалось получить ответ: " + readableError(error);
      history.pop();
      modelReady = false;
      statusEl.textContent = "ошибка ответа ИИ";
      checkButton.textContent = "Повторить проверку";
    } finally {
      send.disabled = false;
      input.focus();
    }
  });

  connect().catch((error) => {
    statusEl.textContent = "Supabase не подключён";
    addMessage("assistant", readableError(error));
  });
})();