# Ртуть

> Ртуть — облачный русскоязычный ИИ-ассистент для идей, знаний и повседневных задач.

## Структура

- `index.html` — веб-интерфейс.
- `assets/css` и `assets/js` — стили и клиентская логика.
- `config/supabase.js` — публичная конфигурация Supabase.
- `supabase/functions/rtut-ai` — серверный шлюз к языковой модели.
- `supabase/migrations` — схема базы данных.
- `docs/architecture.md` — описание архитектуры.

## Технологии

- Supabase Auth, Database и Edge Functions.
- Cloud.ru Evolution Foundation Models, OpenAI-совместимый API.
- Модель по умолчанию: `ai-sage/GigaChat3-10B-A1.8B`.
- Секретный ключ хранится только в Supabase Edge Function Secrets.

## Настройка перед запуском

1. Владелец аккаунта/уполномоченный взрослый проверяет условия Cloud.ru и доступность Foundation Models для проекта.
2. Создаёт сервисный API-ключ Foundation Models и выбирает разрешённую модель.
3. Добавляет `CLOUDRU_API_KEY` в Supabase Edge Function Secrets. При необходимости задаёт `CLOUDRU_MODEL`.
4. В Supabase Auth включает Anonymous Sign-Ins.
5. Публикует статические файлы сайта через GitHub Pages или другой статический хостинг.

Шаблон переменных находится в `config/.env.example`. Реальные секреты нельзя добавлять в GitHub, HTML или JavaScript.

## Безопасность

Таблицы чатов защищены RLS. Публичный Supabase publishable key предназначен для клиентского приложения; он не заменяет правила RLS.

## Статус

Схема базы данных и Edge Function подготовлены. Для реальных ответов модели ещё нужен Cloud.ru API-ключ в Supabase Secrets, включённая гостевая авторизация и публикация сайта. Веб-интерфейс пока является начальной версией, а не полной копией исходного макета `rtut_v07.html`.
