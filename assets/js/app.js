(() => {
  const config = window.RTUT_CONFIG;
  const { createClient } = window.supabase || {};
  const statusEl = document.getElementById("connection");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("prompt");
  const send = document.getElementById("send");
  const messagesEl = document.getElementById("messages");
  const start = document.getElementById("start");
  if (!config || !createClient) { statusEl.textContent = "ошибка конфигурации"; return; }

  const client = createClient(config.supabaseUrl, config.supabasePublishableKey);
  let history = [];
  let ready = false;
  let conversationId = null;
  let userId = null;

  function addMessage(role, content) {
    const node = document.createElement("div");
    node.className = "message " + role;
    node.textContent = content;
    messagesEl.appendChild(node);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return node;
  }

  async function connect() {
    statusEl.textContent = "подключение…";
    let { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const signed = await client.auth.signInAnonymously();
      if (signed.error) throw new Error("Не удалось создать гостевую сессию. Включи Anonymous Sign-Ins в настройках Supabase Auth.");
      data = await client.auth.getSession();
    }
    const session = data.data?.session || data.session;
    if (!session?.user?.id) throw new Error("Supabase не вернул пользовательскую сессию.");
    userId = session.user.id;
    ready = true;
    statusEl.textContent = "облако подключено";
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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;
    if (!ready) {
      addMessage("assistant", "Соединение ещё не готово. Обнови страницу чуть позже.");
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
      if (typeof answer !== "string" || !answer.trim()) throw new Error("Модель вернула пустой ответ.");
      pending.textContent = answer;
      history.push({ role: "assistant", content: answer });
      await saveMessage("assistant", answer);
    } catch (error) {
      pending.textContent = "Не удалось получить ответ: " + (error.message || "ошибка соединения");
      history.pop();
    } finally {
      send.disabled = false;
      input.focus();
    }
  });

  connect().catch((error) => { statusEl.textContent = "не подключено"; addMessage("assistant", error.message); });
})();