# boutstats.com — Frontend

Англоязычный веб-интерфейс сервиса статистики и рейтингов юных борцов.

**Статус:** страница читает каталог PostgreSQL через NestJS API и сохраняет синтетическую демонстрацию BOUT-001.1. Frontend к базе данных напрямую не подключается.

## Стек

Next.js · shadcn/ui · lucide-react · motion · Tailwind CSS. Размещение frontend планируется на Railway. Конкретные версии зафиксированы в `package.json` и `package-lock.json` по D-018.

Frontend отвечает за пользовательский интерфейс и потребление согласованного API, не за хранение фактов или вычисление рейтинга. Английский UI, light/dark, адаптивность и доступность.

## Связанные репозитории

- [Общепроектная документация](https://github.com/boutstats/boutstats_docs)
- [Frontend](https://github.com/boutstats/boutstats_frontend)
- [Backend](https://github.com/boutstats/boutstats_backend)

## Требования

- Node.js `>=20.9.0` (проверено на Node.js 24.19.0)
- npm 11
- Backend, доступный по `NEXT_PUBLIC_API_BASE_URL`

## Переменные среды

Скопируйте `.env.example` в `.env.local` при необходимости. Секреты базы данных во frontend не задаются.

- `NEXT_PUBLIC_API_BASE_URL` — базовый URL API. Локально по умолчанию `http://localhost:3001`. На Railway укажите публичный URL backend **до сборки**, потому что Next.js вшивает `NEXT_PUBLIC_*` на этапе `next build`.

## Команды

```bash
npm install
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
```

`npm run dev` поднимает интерфейс на [http://localhost:3000](http://localhost:3000). Перед открытием страницы запустите backend.

## Страница

Главная показывает состояние PostgreSQL, список таблиц и строки athletes/matches, если схема уже создана. Ниже остаётся демонстрация **Synthetic Test Data**.

## Процесс разработки

Станислав вручную формирует задачу в ChatGPT и передаёт её Cursor. После согласованного bootstrap работа ведётся в отдельной ветке; PR содержит ID задачи, ссылку на спецификацию и отчёт с проверками. Владелец передаёт PR в ChatGPT для review. Merge и релиз — только по отдельному решению. Автоматический оркестратор и auto-deploy не предусмотрены.

Реальное рейтинговое ядро делает отдельный разработчик. Демонстрационные данные — синтетические; mock не является реальным рейтингом. Не публиковать внутреннее ТЗ, PDF модели, секреты или реальные данные несовершеннолетних без разрешения.
