# Архитектура Ртути

## Компоненты

- `index.html` — точка входа веб-интерфейса.
- `assets/css/` — оформление интерфейса.
- `assets/js/` — клиентская логика чата.
- `config/supabase.js` — только публичный URL и publishable key Supabase.
- `supabase/functions/rtut-ai/` — серверный шлюз к облачной языковой модели.
- `supabase/config.toml` — настройки Edge Functions.

## Поток запроса

1. Браузер создаёт гостевую Supabase Auth-сессию.
2. Клиент отправляет историю диалога в Edge Function `rtut-ai`.
3. Supabase проверяет JWT.
4. Edge Function читает `GROQ_API_KEY` из серверных Secrets и обращается к Groq.
5. Ответ возвращается в браузер.

Секретный ключ модели никогда не передаётся клиенту.

## Что требуется перед запуском

- В Supabase Auth включить Anonymous Sign-Ins.
- В Edge Function Secrets добавить `GROQ_API_KEY`.
- Развернуть функцию `rtut-ai`.
- Проверить квоты и условия выбранного провайдера модели.
