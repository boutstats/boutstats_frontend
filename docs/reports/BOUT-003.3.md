# Отчёт BOUT-003.3 — Tournaments UI

## Задача
- ID: BOUT-003.3
- Статус: **READY_FOR_REVIEW**. Это техническая демонстрация, не утверждение публичной страницы Tournaments (FR-011). D-005/D-012 остаются OPEN.
- Дата: 31.12.2026.
- Task MD / Issue: [docs/tasks/BOUT-003.3.md](https://github.com/boutstats/boutstats_docs/blob/task/bout-003.3-tournaments-ui/docs/tasks/BOUT-003.3.md), [frontend Issue #5](https://github.com/boutstats/boutstats_frontend/issues/5), [docs Issue #11](https://github.com/boutstats/boutstats_docs/issues/11).
- Версия контекста: docs task-ветка `068d2fc23e1e58bda59a451d9b68d09149dd8a37`; docs main на момент исходной задачи `8656a021c739f3c5e8f2f0ced83479784fbd3df4`. Прочитаны README, AGENTS.md, PROJECT_CONTEXT.md, DECISIONS.md, REQUIREMENTS.md, ARCHITECTURE.md, QA.md, GITHUB_WORKFLOW.md, TOURNAMENT_CATALOG_STORAGE.md, BOUT-003.2 и BOUT-003.3. Исходный frontend SHA независимого QA: `50156d7b3f4ffb201dac0054ca6959511d652ce1`. Исходный docs SHA: `068d2fc23e1e58bda59a451d9b68d09149dd8a37`.
- Целевые репозитории: frontend и docs. Backend не изменялся.
- Base commit / ветка: frontend `cec1bb576aeb4efbfec768dd4b5b18364d75d55a`, docs `8656a021c739f3c5e8f2f0ced83479784fbd3df4`, ветка `task/bout-003.3-tournaments-ui`. Сверенный backend origin/main: `1b6b7bd44f15fd085733f3a918cc83783630893f`.

## Результат
- Цель и выполненная работа: исправлены три замечания независимого QA в существующей demo-странице `/demo/tournaments`. Reset filters больше не оставляет страницу в loading, если фильтры уже в исходном состоянии. Таймаут HTTP покрывает чтение тела ответа. Runtime-валидация DTO приведена к контракту BOUT-003.2. Некорректный ответ переводит UI в error state с Retry.
- Изменённые файлы и причины:
  - `src/widgets/tournament-catalog/ui/tournament-catalog.tsx` — Reset filters всегда увеличивает `reloadKey`, поэтому повторный reset и reset без изменения фильтров перезапускают запрос. Защита от устаревших ответов сохранена через abort и флаг cancelled.
  - `src/shared/api/synthetic-tournaments.ts` — таймаут действует до завершения чтения JSON; пользовательская отмена отличается от таймаута; DTO проверяет safe integer, `pageSize` 1..25, календарный `eventDate`, ISO UTC `retrievedAt`, `source=usaw-results`, `dataKind=synthetic-test-data` и согласованность пагинации.
  - `src/shared/api/index.ts` — экспорт новых констант и типов клиента.
  - `src/shared/api/synthetic-tournaments.regression.test.ts` — регрессии DTO, таймаута зависшего тела и отличия abort от timeout. Запуск через встроенный `node:test`, без новых зависимостей.
  - `scripts/register-ts-alias.mjs`, `scripts/ts-alias-loader.mjs` — разрешение `@/` и extensionless импортов для Node-регрессий.
  - `docs/reports/BOUT-003.3.md` — этот отчёт.
- Вне scope (не изменено; математическое ядро — отдельный разработчик): backend, Prisma, production PostgreSQL, USA Wrestling, архитектура FSD, дизайн, зависимости, Railway, merge, deploy. Главная, Database Dashboard и Synthetic Ingestion Dashboard не переделывались. Docs-файлы в этом проходе не менялись.

## Критерии приёмки
| Критерий | Статус | Доказательство |
|---|---|---|
| Reset сразу после первой загрузки | pass | Браузер: после reset снова `8 tournaments found`, без зависания loading |
| Reset после изменения фильтров | pass | Поиск `Harbor` → 2 строки; reset вернул 8 строк и очистил поиск |
| Повторное нажатие reset | pass | Второй reset после исходного состояния снова завершился 8 строками |
| Reset во время активного запроса | pass | Fetch задержан на 1200 мс; reset во время loading завершился 8 строками, стартовали 2 запроса |
| Защита от устаревших ответов | pass | Effect по-прежнему abort/cancelled; reset во время запроса не показал устаревший Harbor-результат |
| Таймаут покрывает чтение тела ответа | pass | Node-регрессия: HTTP 200, тело не завершено → timeout error. Браузер: зависший fetch → `timed out` через 8098 мс и Retry |
| Пользовательская отмена отличается от таймаута | pass | Abort caller signal даёт AbortError, не `SyntheticCatalogRequestError` |
| DTO: safe integer, pageSize 1..25, даты, source, dataKind, пагинация | pass | Node-регрессии отклоняют unsafe integer, pageSize 26, `2026-02-30`, неверный retrievedAt/source/dataKind и несогласованный `items`/`total` |
| Некорректный ответ → error + Retry | pass | Браузер: принудительный отказ fetch показал API error и Retry; Retry вернул 8 строк |
| Восемь синтетических турниров из локального NestJS API | pass | UI показал 8 строк; запросы шли на `http://localhost:3001/api/synthetic/tournaments`; backend health: `DATABASE_URL is not set` |
| Loading, empty, error | pass | Skeleton при запросе; `zzzz-no-match` → empty; timeout/error → Retry |
| Светлая/тёмная темы, mobile | pass | Dark theme и viewport 390px проверены после QA-fix |
| lint / typecheck / build | pass | см. таблицу проверок |
| Issue / PR | pass после публикации | frontend PR #6, docs PR #12 |

## Проверки
Node.js v24.19.0, npm 11.17.0. Зависимости не добавлялись. `npm test` во frontend отсутствует и не заявлялся. Регрессии запускались командой Node без нового test runner в `package.json`. Локальный backend: `BOUTSTATS_SYNTHETIC_CATALOG_API=1`, `BOUTSTATS_ISOLATE_DATABASE=1`, пустой `DATABASE_URL`. Frontend для UI-проверки собран с `NEXT_PUBLIC_API_BASE_URL=http://localhost:3001` и `NEXT_PUBLIC_BOUTSTATS_SYNTHETIC_CATALOG_UI=1`, затем запущен через `next start` на порту 3002, потому что в каталоге уже работал другой `next dev`. Production PostgreSQL, Railway API и USA Wrestling не использовались.

| Команда | Результат | Ограничения |
|---|---|---|
| `npm run lint` | exit 0 | ESLint |
| `npm run typecheck` | exit 0 | `tsc --noEmit` |
| `npm run build` | exit 0 | Next.js 16.5.3; маршруты `/`, `/_not-found`, `/demo/tournaments` |
| `node --import ./scripts/register-ts-alias.mjs --experimental-strip-types --test src/shared/api/synthetic-tournaments.regression.test.ts` | 8 tests passed | встроенный `node:test`; не является `npm test` |
| Браузер `/demo/tournaments` | reset, empty, timeout/Retry, dark, mobile 390px | проверка на `next start` :3002 против локального API :3001 |
| Браузер `/` | Database Dashboard и Synthetic Ingestion Demo на месте | главная не изменялась |
| `npm test` | not-run | скрипт отсутствует |

## Зависимости / интеграция
- Фактические версии изменённых зависимостей: N/A, `package.json` и lockfile не менялись.
- Версия внешнего ядра: N/A. Каталог не является рейтингом.
- Ограничения production БД: frontend к PostgreSQL не подключается. Backend проверки шли в isolate-режиме без production URL.

## Риски и follow-up
- Demo UI не является публичной страницей Tournaments MVP.
- Контракт `GET /api/synthetic/tournaments` остаётся PROPOSED.
- `NEXT_PUBLIC_*` вшивается при `next build` / старте `next dev`; локальный `.env.local` указывает Railway URL, поэтому UI-проверка выполнялась с явным localhost override.
- Строгая проверка согласованности пагинации отклоняет ответ, где число `items` не соответствует `page`/`pageSize`/`total`. Пустая страница за пределами набора по-прежнему допустима.
- В шапке сохранён ранее присутствовавший текст `test`; он не относится к этой задаче.
- D-005, D-012 остаются OPEN. FR-011 не менялся.
- Docs PR #12 в этом проходе не получал новых коммитов.
- Следующий шаг: независимый review по новому head SHA. Merge не выполнять без решения владельца.

## Передача
Ветка `task/bout-003.3-tournaments-ui`. Issue: [frontend #5](https://github.com/boutstats/boutstats_frontend/issues/5), [docs #11](https://github.com/boutstats/boutstats_docs/issues/11). URL PR и актуальный head SHA указываются после push. Merge не выполнялся. Секреты и персональные данные не включены.
