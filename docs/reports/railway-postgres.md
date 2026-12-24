# Отчёт — frontend читает каталог через backend API

## Задача
- ID: отдельный BOUT-XXX владелец не назначал. Рабочая метка: railway-postgres.
- Статус: READY_FOR_REVIEW
- Дата: 24.12.2026
- Task MD / Issue (ссылка): отсутствует. Поручение владельца: frontend должен получать данные через backend, который подключается к Railway PostgreSQL. Отдельное поручение 24.12.2026: посмотреть правки frontend и открыть отдельный PR с описанием.
- Версия контекста: локальный `boutstats_docs` `f5c0b72e994e3a51063209d1b6f8d91099c4072a`; `origin/main` документации `a2b2ce10f77850a54fb1aae52119ae7103c313b3`. Прочитаны README, AGENTS.md, PROJECT_CONTEXT.md, DECISIONS.md, GITHUB_WORKFLOW.md, REPORT_TEMPLATE.md, BOUT-001.md.
- Целевой репозиторий: frontend. Связанный backend: [PR #2](https://github.com/boutstats/boutstats_backend/pull/2) уже merged (`584f2eb481e5f38396067facf75a73f1db713231`). Docs не изменялся.
- Base commit / ветка: frontend `523afcb7eb0ffcc41db988c494dddf8aaaee55ae` (`origin/main`). Рабочая ветка: `task/railway-postgres`.

## Результат
- Цель: главная страница читает `/api/health` и `/api/catalog` у NestJS API. `DATABASE_URL` во frontend не используется.
- Изменённые файлы:
  - `src/lib/api.ts` — клиент и DTO health/catalog, совпадающие с backend `database.types.ts` / `HealthResponse`.
  - `src/components/database-dashboard.tsx` — статус БД, список таблиц, athletes/matches, loading/empty/error.
  - `src/app/page.tsx` — каталог над синтетической демонстрацией BOUT-001.1.
  - `src/app/layout.tsx` — title/description без привязки только к synthetic demo.
  - `.env.example`, `README.md` — `NEXT_PUBLIC_API_BASE_URL` для локального API и Railway build.
  - `docs/reports/railway-postgres.md` — этот отчёт.
- Вне scope: прямой доступ к PostgreSQL, рейтинговые расчёты, деплой, миграции, изменение backend.

## Критерии приёмки
| Критерий | Статус | Доказательство |
|---|---|---|
| Frontend не содержит DATABASE_URL | pass | `.env.example` только `NEXT_PUBLIC_API_BASE_URL`; `.env.local` в `.gitignore` |
| Страница показывает состояние API/БД | pass | UI: блок PostgreSQL catalog, loading и API error |
| Контракт совпадает с backend | pass | поля health/catalog совпадают с backend `src/database/database.types.ts` и `HealthResponse` |
| Синтетическая демонстрация сохранена | pass | ниже каталога остаётся Synthetic Test Data и кнопка `Run synthetic scenario` |
| Секреты не попали в Git | pass | в diff нет `.env.local` и connection string |

## Проверки
| Команда | Результат | Ограничения |
|---|---|---|
| `npm run typecheck` | успешно | |
| `npm run lint` | успешно | |
| `npm run build` | успешно | `/` prerender static; данные грузятся на клиенте |
| Браузер `http://localhost:3000` | каталог, API error и synthetic demo видны | локальный `.env.local` указывает на Railway backend; `GET /api/catalog` там сейчас 404, health без поля `database` |
| `GET http://localhost:3001/api/health` и `/api/catalog` | новый контракт, `schemaReady: false`, пустые списки | локальный backend уже на новой ветке; живые строки athletes/matches не проверялись, схема не создана |

## Зависимости / интеграция
- Новые npm-пакеты не добавлялись.
- UI читает DTO backend. Рейтинги не вычисляются.
- Frontend PR зависит от уже merged backend PR #2. Пока Railway backend не передеплоен на этот контракт, страница показывает `Backend returned HTTP 404`.
- На Railway frontend `NEXT_PUBLIC_API_BASE_URL` нужно задать до `next build`.

## Риски и follow-up
- Production Railway frontend/backend могут оставаться на старых ревизиях до отдельного деплоя владельцем.
- Пока схема не создана, каталог будет пустым даже после успешного соединения.
- Если `/api/health` вернёт старый ответ без `database`, а `/api/catalog` при этом станет доступен, текущий UI не защищён от отсутствующего поля. Сейчас старый backend отдаёт 404 на catalog, поэтому срабатывает error state.
- Light/dark и mobile 390px в этом проходе повторно не гонялись; предыдущий отчёт фиксировал их как pass.

## Передача
Ветка `task/railway-postgres`. URL PR и head SHA указываются после публикации. Merge не выполнялся. Секреты не включены.
