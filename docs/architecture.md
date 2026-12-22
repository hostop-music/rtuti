# Архитектура Ртути

## Компоненты

- `index.html` — точка входа веб-интерфейса.
- `assets/css/` — оформление интерфейса.
- `assets/js/` — клиентская логика чата.
- `config/supabase.js` — только публичный URL и publishable key Supabase.
- `supabase/functions/rtut-ai/` — серверный шлюз к Cloud.ru Evolution Foundation Models.
- `supabase/config.toml` — настройки Edge Functions.

## Поток запроса

1. Браузер создаёт гостевую Supabase Auth-сессию.
2. Клиент отправляет историю диалога в Edge Function `rtut-ai`.
3. Supabase проверяет JWT.
4. Edge Function читает `CLOUDRU_API_KEY` из серверных Secrets.
5. Функция вызывает OpenAI-совместимый Chat Completions API Cloud.ru Foundation Models.
6. Ответ возвращается в браузер.

Секретный ключ модели никогда не передаётся клиенту.

## Что требуется перед запуском

- Владелец аккаунта/уполномоченный взрослый проверяет условия Cloud.ru и подключает Foundation Models.
- Создать сервисный API-ключ с доступом к выбранной модели.
- Добавить `CLOUDRU_API_KEY` в Supabase Edge Function Secrets.
- В Supabase Auth включить Anonymous Sign-Ins.
- Опубликовать и проверить статический сайт.
