# Отчёт BOUT-001.1 — frontend

## Задача
- ID: BOUT-001.1
- Статус: READY_FOR_REVIEW
- Дата: 23.12.2026
- Task MD / Issue (ссылка): отдельный task MD `BOUT-001.1` в docs на момент работы отсутствует. Использовано поручение владельца «BOUT-001.1 — Scraper Feasibility & Project Bootstrap» и связанная спецификация [BOUT-001](https://github.com/boutstats/boutstats_docs/blob/a2b2ce10f77850a54fb1aae52119ae7103c313b3/docs/tasks/BOUT-001.md). Issue не создавался.
- Версия контекста: commit SHA документации `a2b2ce10f77850a54fb1aae52119ae7103c313b3` (`origin/main` boutstats_docs). Прочитаны README, AGENTS.md, PROJECT_CONTEXT.md, DATA_SOURCES.md, DECISIONS.md, ARCHITECTURE.md, BOUT-001.md, QA.md, REPORT_TEMPLATE.md.
- Целевой репозиторий (frontend/backend/docs; для cross-repo — все): frontend, связанный backend. Docs не изменялся.
- Base commit / ветка: `540d4efddc32977dad7b62aed64edf34335b0ee2`, `main`. Рабочая ветка: `task/bout-001.1`. Commit, push и PR не выполнялись.

## Результат
- Цель и выполненная работа: инициализирован Next.js frontend со стеком D-016; добавлена англоязычная страница, которая вручную запускает синтетический сценарий через локальный NestJS API и показывает статус, число записей, таблицу, ошибки и неоднозначные записи. Данные явно помечены как Synthetic Test Data.
- Изменённые файлы и причины:
  - `package.json`, `package-lock.json` — bootstrap Next.js, Tailwind, shadcn/ui, lucide-react, motion.
  - `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` — каркас, темы, демо-страница.
  - `src/components/synthetic-dashboard.tsx`, `src/components/theme-toggle.tsx` — UI сценария и переключение light/dark.
  - `src/components/ui/*`, `src/lib/*`, `components.json` — компоненты shadcn/ui и клиент локального API.
  - `README.md` — фактические команды и требования.
  - `.env.example` — публичный URL локального API без секретов.
  - `next.config.ts` — отключена автогенерация блоков в `AGENTS.md`.
  - `docs/reports/BOUT-001.1.md` — этот отчёт.
  - `AGENTS.md` сохранён без проектных правок.
- Вне scope (не изменено; математическое ядро — отдельный разработчик): рейтинги, tiers, auth, production API, реальные данные спортсменов, деплой.

## Критерии приёмки
| Критерий | Статус (pass/fail/not-run) | Доказательство |
|---|---|---|
| Frontend запускается локально | pass | `npm run dev` → `http://localhost:3000`; `npm run build` успешен |
| Frontend получает синтетические данные от backend | pass | страница загрузила `GET /api/synthetic-runs/latest` и после кнопки `Run synthetic scenario` показала 6 processed / 3 stored records |
| Сравниваемые библиотеки проверены | pass | сравнение выполнено в backend; UI показывает выбранную библиотеку `cheerio-fetch` |
| Тесты повторного импорта, пагинации и обработки ошибок | pass | backend tests; UI отобразил incomplete, ambiguous, access-restricted и network errors |
| Обоснование выбора библиотеки | pass | см. backend-отчёт `docs/reports/BOUT-001.1.md` |
| Версии зависимостей зафиксированы | pass | `package.json` и `package-lock.json` |
| Несогласованные операции с источником и production не выполнялись | pass | UI обращается только к `http://localhost:3001` |

## Проверки
| Команда | Результат | Ограничения |
|---|---|---|
| `npm run typecheck` | успешно | `tsc --noEmit` |
| `npm run lint` | успешно | ESLint |
| `npm run build` | успешно | Next.js 16.5.3 |
| `npm run dev` | Ready, страница `/` отвечает 200 | локальный dev server |
| Браузер: desktop, dark theme, mobile 390px | статус, счётчики, таблица, incomplete/ambiguous/errors видны; тема переключается | отдельный UI unit/e2e runner не добавлялся |
| Состояние ошибки API | реализовано в UI | живой отказ backend при остановленном API в этом прогоне не повторялся |

## Зависимости / интеграция (если применимо)
- Фактические версии:
  - Node.js 24.19.0, npm 11.17.0
  - `next`: 16.5.3
  - `react`, `react-dom`: 19.3.1
  - `tailwindcss`, `@tailwindcss/turbopack`: 4.3.5
  - `shadcn`: 4.24.1
  - `lucide-react`: 1.96.0
  - `motion`: 15.0.3
  - `typescript`: 6.0.3
- Почему не TypeScript 7.1.2: `eslint-config-next@16.5.3` объявляет peer `typescript >=4.8.4 <6.1.0`. Установлена ближайшая совместимая стабильная 6.0.3.
- Почему Tailwind 4.3.5, а не версия из первого scaffold 4.3.3: после проверки registry взята более новая стабильная 4.3.5, совместимая с текущим Next/shadcn.
- UI читает только согласованный для этой задачи локальный DTO backend. Рейтинги не вычисляются.
- Mock/synthetic данные не являются реальными результатами или рейтингами.
- Ограничения проверок единственной production БД: N/A, frontend к БД не подключается.

## Риски и follow-up
- Непроверенные зоны и блокеры: нет отдельного frontend test runner; клавиатурный обход проверен частично через фокус кнопки темы. Контракт API этой демо-страницы ещё не утверждён как публичный MVP-контракт.
- Решения, требующие согласования: дальнейший публичный API и отказ от demo-only endpoints после пилота.
- Следующий шаг: решение владельца о публикации ветки и PR. Commit/push/PR не выполнять без поручения.

## Передача
Ветка `task/bout-001.1`. Commit, push и PR не выполнялись. Merge не выполнялся. Секреты и персональные данные не включены.
