# Отчёт BOUT-003.3 — Tournaments UI

## Задача
- ID: BOUT-003.3
- Статус: **READY_FOR_REVIEW**. Это техническая демонстрация, не утверждение публичной страницы Tournaments (FR-011). D-005/D-012 остаются OPEN.
- Дата: 31.12.2026.
- Task MD / Issue: [docs/tasks/BOUT-003.3.md](https://github.com/boutstats/boutstats_docs/blob/task/bout-003.3-tournaments-ui/docs/tasks/BOUT-003.3.md), [frontend Issue #5](https://github.com/boutstats/boutstats_frontend/issues/5), [docs Issue #11](https://github.com/boutstats/boutstats_docs/issues/11).
- Версия контекста: docs main `8656a021c739f3c5e8f2f0ced83479784fbd3df4`; task MD на ветке docs `068d2fc23e1e58bda59a451d9b68d09149dd8a37`. Прочитаны README, AGENTS.md, PROJECT_CONTEXT.md, DECISIONS.md, REQUIREMENTS.md, ARCHITECTURE.md, QA.md, GITHUB_WORKFLOW.md, TOURNAMENT_CATALOG_STORAGE.md, BOUT-003.2 и backend-отчёт BOUT-003.2.
- Целевые репозитории: frontend и docs. Backend не изменялся.
- Base commit / ветка: frontend `cec1bb576aeb4efbfec768dd4b5b18364d75d55a`, docs `8656a021c739f3c5e8f2f0ced83479784fbd3df4`, ветка `task/bout-003.3-tournaments-ui`. Сверенные origin/main: frontend `cec1bb576aeb4efbfec768dd4b5b18364d75d55a`, backend `1b6b7bd44f15fd085733f3a918cc83783630893f`, docs `8656a021c739f3c5e8f2f0ced83479784fbd3df4`.

## Результат
- Цель и выполненная работа: добавлена демонстрационная страница `/demo/tournaments`, которая читает изолированный `GET /api/synthetic/tournaments` локального NestJS API BOUT-003.2. Поиск, даты, сортировка, направление, пагинация и размер страницы передаются на сервер. Страница явно помечена Synthetic Test Data. Demo-флаг `NEXT_PUBLIC_BOUTSTATS_SYNTHETIC_CATALOG_UI` выключен по умолчанию.
- Изменённые файлы и причины:
  - `src/shared/config/demo.ts`, `src/shared/config/index.ts` — чтение demo-флага.
  - `src/shared/api/synthetic-tournaments.ts`, `src/shared/api/index.ts` — клиент, проверка DTO и метки synthetic-test-data, обработка 404 и таймаута.
  - `src/entities/tournament/*` — подписи Event ID и Source.
  - `src/widgets/tournament-catalog/*` — фильтры, таблица, loading/empty/error/disabled состояния.
  - `src/_pages/tournaments/*`, `src/app/demo/tournaments/page.tsx` — страница и маршрут; при выключенном флаге `notFound()`.
  - `src/widgets/app-header/ui/app-header.tsx` — ссылка Tournaments только при включённом флаге.
  - `.env.example`, `README.md`, `AGENTS.md` — флаг, маршрут и момент применения `NEXT_PUBLIC_*` при сборке Next.js.
  - `docs/reports/BOUT-003.3.md` — этот отчёт.
  - docs repo: спецификация, ROADMAP с учётом влитого BOUT-003.2, ссылка в README.
- Вне scope (не изменено; математическое ядро — отдельный разработчик): backend, Prisma, production PostgreSQL, USA Wrestling, главная страница как продуктовый экран, рейтинги, Railway, merge, deploy. Главная, Database Dashboard и Synthetic Ingestion Dashboard не переделывались.

## Критерии приёмки
| Критерий | Статус | Доказательство |
|---|---|---|
| Восемь синтетических турниров из локального NestJS API | pass | UI показал 8 строк; `GET http://localhost:3001/api/synthetic/tournaments` вернул `total: 8`, `dataKind: synthetic-test-data` |
| Поиск, фильтры, сортировка и пагинация | pass | Поиск `Harbor` → 2; даты 2026-03-01..2026-03-31 → 3; sort name desc; pageSize 5 → страница 2 из 2; Reset filters |
| Loading, empty, error, disabled API | pass | Skeleton при запросе; `zzzz-no-match` → empty; остановленный API → error + Retry; backend без `BOUTSTATS_SYNTHETIC_CATALOG_API=1` → отдельное состояние HTTP 404 |
| Светлая/тёмная темы, mobile | pass | Браузер: desktop/mobile, light/dark; фильтры складываются в колонку |
| Синтетику нельзя принять за реальные турниры | pass | Badge и alert Synthetic Test Data; нет ссылок на USA Wrestling |
| Выключенный demo-флаг | pass | `/demo/tournaments` → HTTP 404; на `/` нет ссылки Tournaments |
| Регрессии существующих страниц | pass | `/` открылась: Database Dashboard и Synthetic Ingestion Demo на месте |
| lint / typecheck / build | pass | см. таблицу проверок |
| Issue / PR | pass после публикации | frontend #5, docs #11 |

## Проверки
Node.js локальной среды, npm. Зависимости не добавлялись. `npm test` во frontend отсутствует и не заявлялся. Локальный backend запускался с `BOUTSTATS_SYNTHETIC_CATALOG_API=1`, `BOUTSTATS_ISOLATE_DATABASE=1`, пустым `DATABASE_URL`. Health ответил `DATABASE_URL is not set`. Frontend для UI-проверки обращался к `http://localhost:3001`. Production PostgreSQL и USA Wrestling не использовались.

| Команда | Результат | Ограничения |
|---|---|---|
| `npm run lint` | exit 0 | ESLint |
| `npm run typecheck` | exit 0 | `tsc --noEmit` |
| `npm run build` | exit 0 | Next.js 16.5.3; маршруты `/`, `/_not-found`, `/demo/tournaments` |
| Браузер `/demo/tournaments` | 8 строк, фильтры, темы, mobile, error/disabled | отдельный frontend test runner не добавлялся |
| `npm test` | not-run | скрипт отсутствует |

## Зависимости / интеграция
- Фактические версии изменённых зависимостей: N/A, `package.json` и lockfile не менялись.
- Версия внешнего ядра: N/A. Каталог не является рейтингом.
- Ограничения production БД: frontend к PostgreSQL не подключается. Backend проверки шли в isolate-режиме без production URL.

## Риски и follow-up
- Demo UI не является публичной страницей Tournaments MVP.
- Контракт `GET /api/synthetic/tournaments` остаётся PROPOSED.
- `NEXT_PUBLIC_*` вшивается при `next build` / старте `next dev`; смена флага без пересборки не действует.
- В шапке сохранён ранее присутствовавший текст `test`; он не относится к этой задаче.
- D-005, D-012 остаются OPEN. FR-011 не менялся.
- Следующий шаг: независимый review по head SHA. Merge не выполнять без решения владельца.

## Передача
Ветка `task/bout-003.3-tournaments-ui`. Issue: [frontend #5](https://github.com/boutstats/boutstats_frontend/issues/5), [docs #11](https://github.com/boutstats/boutstats_docs/issues/11). URL PR и актуальный head SHA указываются после push. Merge не выполнялся. Секреты и персональные данные не включены.
