# Архитектура Ртути

## Компоненты

- `index.html` — точка входа веб-интерфейса.
- `assets/css/` — оформление интерфейса.
- `assets/js/` — клиентская логика чата.
- `config/supabase.js` — только публичный URL и publishable key Supabase.
- `supabase/functions/rtut-ai/` — серверный шлюз к Yandex AI Studio.
- `supabase/config.toml` — настройки Edge Functions.

## Поток запроса

1. Браузер создаёт гостевую Supabase Auth-сессию.
2. Клиент отправляет историю диалога в Edge Function `rtut-ai`.
3. Supabase проверяет JWT.
4. Edge Function читает `YANDEX_API_KEY` и `YANDEX_FOLDER_ID` из серверных Secrets.
5. Функция вызывает OpenAI-совместимый Chat Completions API Yandex AI Studio.
6. Ответ возвращается в браузер.

Секретный ключ модели никогда не передаётся клиенту.

## Что требуется перед запуском

- Проверить условия доступа Yandex Cloud для владельца аккаунта.
- Создать сервисный аккаунт с ролью `ai.languageModels.user`.
- Добавить `YANDEX_API_KEY` и `YANDEX_FOLDER_ID` в Supabase Edge Function Secrets.
- В Supabase Auth включить Anonymous Sign-Ins.
- Опубликовать и проверить статический сайт.
