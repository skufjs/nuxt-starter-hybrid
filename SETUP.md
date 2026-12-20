# Инструкция по работе с Nuxt Boilerplate — Hybrid Rendering

Этот boilerplate предназначен для развёртывания Nuxt 3 в режиме **Hybrid Rendering** (per-route рендеринг через `routeRules`) в Docker с архитектурой **Nuxt dev-server (Node.js 24) для разработки + Node/Nitro-сервер за Nginx reverse-proxy для production**.

---

## Содержание

1. [Режим Hybrid: суть и для каких приложений подходит](#режим-hybrid-суть-и-для-каких-приложений-подходит)
2. [Главный нюанс: routeRules](#главный-нюанс-routerules)
3. [Архитектура: Node + Nginx reverse-proxy](#архитектура-node--nginx-reverse-proxy)
4. [Структура проекта](#структура-проекта)
5. [Быстрый старт (Development)](#быстрый-старт-development)
6. [Работа с окружениями](#работа-с-окружениями)
7. [Команды Makefile](#команды-makefile)
8. [Production-деплой](#production-деплой)
9. [Архитектура Docker](#архитектура-docker)
10. [Переменные окружения Nuxt (runtime!)](#переменные-окружения-nuxt-runtime)
11. [SSL/TLS (HTTPS)](#ssltls-https)
12. [Troubleshooting](#troubleshooting)

---

## Режим Hybrid: суть и для каких приложений подходит

**Hybrid Rendering** — режим рендеринга задаётся **для каждого маршрута отдельно** через `routeRules`. Можно одновременно иметь SSG-главную, ISR-блог, SPA-админку и SSR-каталог в одном проекте.

### ✅ Когда брать Hybrid
- Сложный сайт со смешанными требованиями: маркетинговые страницы должны быть быстрыми и SEO-friendly, а личный кабинет — SPA.
- Нужны ISR/SWR (периодическая фоновая ревалидация кэша).
- **Рекомендуемый путь для большинства реальных проектов на Nuxt 3+.**

### ❌ Когда Hybrid избыточен
- Весь сайт статичный — берите SSG (`nuxt-starter-ssg`).
- Весь сайт за логином без SEO — берите SPA (`nuxt-starter-spa`).
- Если всё рендерится на сервере одинаково — достаточно SSR (`nuxt-starter-ssr`).

> **Инфраструктурно Hybrid = SSR.** Этот стартер по Docker-обвязке идентичен `nuxt-starter-ssr`; различие — только `routeRules` в `nuxt.config.ts`.

---

## Главный нюанс: routeRules

Именно `routeRules` делают проект гибридным:

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  routeRules: {
    '/':            { prerender: true },   // SSG на этапе сборки
    '/blog/**':     { isr: 3600 },         // ISR: кэш на час
    '/products/**': { swr: 600 },          // stale-while-revalidate
    '/admin/**':    { ssr: false },        // SPA (рендер в браузере)
    '/api/**':      { cors: true },        // серверный API с CORS
    // остальное — SSR (по умолчанию)
  },
})
```

| Правило | Поведение | Где обслуживается |
|---|---|---|
| `prerender: true` | SSG для маршрута | сборка → отдаётся как статика |
| `ssr: false` | SPA для маршрута | браузер |
| `ssr: true` (дефолт) | SSR при запросе | Node/Nitro |
| `isr: <sec>` | Incremental Static Regeneration | Node/Nitro + кэш |
| `swr: <sec>` | Stale-While-Revalidate | Node/Nitro + кэш |
| `cache: { maxAge }` | Серверный кэш | Node/Nitro |

**Вывод:** Node-рантайм в проде нужен **всегда** — даже при множестве prerendered-маршрутов ISR/SWR/SSR и серверные API обслуживает Nitro.

---

## Архитектура: Node + Nginx reverse-proxy

```text
Browser → Nginx (:80, reverse-proxy) → Node/Nitro (:3000)
                                         ├─ prerendered HTML (SSG-маршруты)
                                         ├─ ISR/SWR-кэш
                                         └─ SSR при запросе
```

- **`nuxt-node-hybrid`** — Node-контейнер, запускает `node .output/server/index.mjs`.
- **`nuxt-nginx-hybrid`** — Nginx, проксирует на Node (`proxy_pass http://nuxt-node-hybrid:3000`), терминирует gzip/TLS/security.

---

## Структура проекта

```text
├── docker/
│   ├── node.Dockerfile           # Multi-stage: development (HMR) + frontend-build (build) + production (Nitro)
│   ├── nginx.Dockerfile          # Reverse-proxy образ
│   └── nginx/
│       └── conf.d/
│           └── nuxt.conf         # proxy_pass на nuxt-node-hybrid:3000, gzip, security headers
├── docker-compose.yml            # Разработка (Nuxt HMR)
├── docker-compose.prod.yml       # Прод (Node + Nginx, без проброса портов)
├── docker-compose.prod.local.yml # Прод: локальный запуск (с публикацией порта Nginx)
├── .dockerignore
├── .env.docker                   # Шаблон Docker-переменных для .env
├── .env.production.example       # Пример production-переменных (прокидываются в Node через env_file)
├── Makefile
└── README.md / SETUP.md
```

---

## Быстрый старт (Development)

### Предварительные требования

- **Docker** ≥ 24.0 и **Docker Compose** ≥ 2.20
- **Git**
- Node.js на хосте **не требуется**.

### Шаг 1. Создание Nuxt-проекта

```bash
npx nuxi@latest init my-nuxt-app
cd my-nuxt-app
```

### Шаг 2. Копирование файлов boilerplate

Скопируйте папку `docker/`, compose-файлы, `Makefile`, `.dockerignore`, `.env.docker`, `.env.production.example` в корень проекта.

### Шаг 3. Настройка routeRules

Добавьте `routeRules` в `nuxt.config.ts` (см. раздел выше) — это и есть суть Hybrid.

### Шаг 4. Настройка .env

```bash
cp .env.docker .env
```

```dotenv
NUXT_PORT=3000
NGINX_PORT=8060
NUXT_PUBLIC_APP_TITLE="Nuxt Starter Hybrid"
# NUXT_PUBLIC_API_BASE=http://localhost:8000/api
```

### Шаг 5. (Рекомендуется) HMR в Docker

```typescript
export default defineNuxtConfig({
  vite: { server: { watch: { usePolling: true } } },
})
```

### Шаг 6. Запуск

```bash
make setup
```

**Готово!**
- **Nuxt dev-server (HMR):** http://localhost:3000

---

## Работа с окружениями

### Development

```bash
make up
make down
make logs
```

### Production (локальная проверка)

```bash
cp .env.production.example .env.production
make up-prod
make logs-prod
```

Особенности prod-режима:
- Multi-stage сборка: `npm run build` → `.output/` (включая prerendered SSG-маршруты).
- Node-контейнер запускает Nitro-сервер; Nginx проксирует на него.
- `.env.production` прокидывается в Node через `env_file` — runtime-config доступен на сервере.

---

## Команды Makefile

### Управление контейнерами

| Команда | Описание |
|---------|----------|
| `make up` | Запустить проект (dev) |
| `make up-prod` | Запустить проект (prod, локально) |
| `make down` | Остановить dev-контейнеры |
| `make down-prod` | Остановить prod-контейнеры |
| `make restart` | Перезапустить контейнеры |
| `make build` | Собрать образы (dev) |
| `make rebuild` | Пересобрать dev-образы без кэша |
| `make rebuild-prod` | Пересобрать prod-образы без кэша |
| `make status` | Статус контейнеров |
| `make clean` / `make clean-all` | Очистка dev |
| `make dev-reset` | Сброс среды разработки |
| `make clean-prod` / `make clean-all-prod` | Очистка prod |
| `make prod-reset` | Сброс prod-среды |

### Логи и shell

| Команда | Описание |
|---------|----------|
| `make logs` | Все dev-сервисы |
| `make logs-prod` | Все prod-сервисы |
| `make logs-node` | Node (Nuxt HMR, dev) |
| `make logs-node-prod` | Node (Nitro-сервер, prod) |
| `make logs-nginx-prod` | Nginx (reverse-proxy, prod) |
| `make shell-node` | Консоль Node (dev) |
| `make shell-node-prod` | Консоль Node (prod) |
| `make shell-nginx-prod` | Консоль Nginx (prod) |

### Зависимости и сборка

| Команда | Описание |
|---------|----------|
| `make setup` | Полная инициализация проекта |
| `make npm CMD="run lint"` | Любая npm-команда |
| `make npm-add PACKAGE=@pinia/nuxt` | `npm install <pkg>` |
| `make npm-add-dev PACKAGE=eslint` | `npm install -D <pkg>` |
| `make npm-dev` | Запустить Nuxt dev вручную |
| `make npm-build` | Сборка приложения (`npm run build`) |
| `make info` | Информация о проекте/портах |
| `make validate` | Проверка HTTP-доступности |

---

## Production-деплой

```bash
cp .env.production.example .env.production
make up-prod
make logs-prod
```

Для реального деплоя используется `docker-compose.prod.yml` (без проброса портов — порт публикует внешний reverse proxy / ingress).

Что важно перед деплоем:
- Проверить `routeRules` — какие маршруты prerendered, какие ISR/SWR/SSR.
- Заполнить `.env.production` (публичные `NUXT_PUBLIC_*` и приватные серверные переменные).
- Настроить мониторинг и автоперезапуск Node-контейнера.
- Учесть, что ISR/SWR-кэш живёт в Nitro — при нескольких репликах рассмотрите общий кэш-стор (например, Redis через Nitro storage).

---

## Архитектура Docker

### Development

```text
        ┌─────────────┐
        │   Browser   │
        └──────┬──────┘
               │ :3000 (HMR)
        ┌──────▼───────────┐
        │  Node 24 + Nuxt  │  ← код смонтирован с хоста (.:/app)
        │   dev-server     │
        └──────────────────┘
```

### Production

```text
        ┌─────────────┐
        │   Browser   │
        └──────┬──────┘
               │ :80 / :8060
        ┌──────▼──────┐
        │    Nginx    │  ← reverse-proxy
        │  (Alpine)   │
        └──────┬──────┘
               │ :3000 (внутр. сеть)
        ┌──────▼───────────┐
        │  Node 24 + Nitro │  ← node .output/server/index.mjs
        │  (SSG+ISR+SWR+SSR)│
        └──────────────────┘
```

### Ключевая идея

В development — HMR через Nuxt dev-server. В production проект собирается в Nitro-сервер (`.output/`), который одновременно отдаёт prerendered-маршруты, обслуживает ISR/SWR-кэш и рендерит SSR-страницы. Nginx стоит перед ним как reverse-proxy.

---

## Переменные окружения Nuxt (runtime!)

Hybrid держит Node в проде, поэтому переменные читаются **на сервере в рантайме** (как при SSR), а не «запекаются» в бандл (кроме клиентских значений, которые попадают в prerendered/SPA-маршруты).

- Серверные значения можно менять **без пересборки** — обновите `.env.production` и перезапустите Node.
- Приватные переменные (без `PUBLIC`) — только на сервере.
- Публичные (`NUXT_PUBLIC_*`) — и на сервере, и на клиенте.

```typescript
export default defineNuxtConfig({
  runtimeConfig: {
    apiSecret: '',        // ← NUXT_API_SECRET (только сервер)
    public: {
      appTitle: '',       // ← NUXT_PUBLIC_APP_TITLE
      apiBase: '',        // ← NUXT_PUBLIC_API_BASE
    },
  },
})
```

`.env.production` прокидывается в Node через `env_file` (см. `docker-compose.prod*.yml`).

---

## SSL/TLS (HTTPS)

По умолчанию boilerplate рассчитан на HTTP. Для production HTTPS обычно завершается на внешнем reverse proxy / ingress или на самом Nginx (`nuxt.conf` — добавьте SSL-серверный блок и смонтируйте сертификаты).

---

## Troubleshooting

### Сайт не открывается (dev)
- Проверьте `make status`, `make logs-node`
- Убедитесь, что порт `NUXT_PORT` (3000) свободен

### HMR не работает
- `vite.server.watch.usePolling = true` в `nuxt.config.ts`
- `CHOKIDAR_USEPOLLING=true` (в `docker-compose.yml`) и проброс `3000:3000`

### Prod: 502 Bad Gateway от Nginx
- Node-контейнер ещё не поднялся/упал — проверьте `make logs-node-prod`
- Убедитесь, что `npm run build` отработал и существует `.output/server/index.mjs`
- Проверьте, что upstream в `nuxt.conf` указывает на `nuxt-node-hybrid:3000`

### Маршрут ведёт себя не так, как ожидалось
- Проверьте `routeRules` в `nuxt.config.ts` — паттерны проверяются сверху вниз, важна специфичность
- После изменения `routeRules` пересоберите: `make rebuild-prod && make up-prod`

### ISR/SWR-кэш «застрял»
- Это ожидаемо: ISR держит кэш заданный срок. Уменьшите интервал или пересоберите образ
- При нескольких репликах кэш не общий — настройте общий storage в Nitro

### Новый пакет не виден в контейнере
- Устанавливайте через контейнер: `make npm-add PACKAGE=<pkg>`
- Не запускайте `npm install` на хосте под другой ОС — бинарники не запустятся в Alpine
