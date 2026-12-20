# Nuxt Boilerplate — Hybrid Rendering (Nuxt 3 + Node.js dev-server + Node/Nitro production за Nginx)

Этот репозиторий — **boilerplate** для развёртывания Nuxt 3 в режиме **Hybrid Rendering** (per-route рендеринг через `routeRules`) в Docker. Проект рассчитан на скаффолдер `npx nuxi@latest init`. Сделан по образу и подобию `vue-starter-vite`: та же структура `docker/`, те же имена compose-файлов и единый «язык команд» через `Makefile`.

> **Что такое Hybrid?** Киллер-фича Nuxt 3+: режим рендеринга задаётся **для каждого маршрута отдельно** через `routeRules`. Главная — SSG, блог — ISR, админка — SPA, API — с CORS. Это **рекомендуемый путь для большинства реальных проектов**. В проде нужен **живой Node-рантайм** (часть маршрутов обслуживается сервером).

## 👨‍👩‍👧‍👦 Семейство Nuxt-стартеров

| Стартер | Режим | Что в проде | Когда брать |
|---|---|---|---|
| **`nuxt-starter-hybrid` (этот)** | Hybrid (`routeRules`) | **Node-контейнер (+ Nginx proxy)** | Сложные сайты: часть SSG, часть SSR/ISR/SPA |
| `nuxt-starter-ssr` | SSR (по умолчанию) | Node-контейнер (+ Nginx proxy) | Динамика + SEO (e-commerce, новости) |
| `nuxt-starter-ssg` | SSG (`nuxt generate`) | Nginx + статика | Блоги, документация, лендинги |
| `nuxt-starter-spa` | SPA (`ssr: false`) | Nginx + статика | Приложения «за логином» без SEO |

**Инфраструктурно Hybrid и SSR — один мир (Node-контейнер).** Отличие: SSR рендерит на сервере **каждый** маршрут, а Hybrid позволяет смешивать режимы per-route. Поэтому Docker-инфраструктура этого стартера идентична `nuxt-starter-ssr` — разница только в `nuxt.config.ts` (`routeRules`).

## ⚙️ Ключевой нюанс — `routeRules` (`nuxt.config.ts`)

Именно `routeRules` превращают этот стартер в Hybrid:

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  routeRules: {
    '/':            { prerender: true },   // главная — SSG (на этапе сборки)
    '/blog/**':     { isr: 3600 },         // блог — ISR, ревалидация раз в час
    '/products/**': { swr: 600 },          // продукты — stale-while-revalidate
    '/admin/**':    { ssr: false },        // админка — SPA (рендер в браузере)
    '/api/**':      { cors: true },        // API — с CORS
    // всё остальное — SSR (поведение по умолчанию)
  },
})
```

| Правило | Что делает |
|---|---|
| `prerender: true` | Генерируется при сборке (SSG для конкретного маршрута) |
| `ssr: false` | Рендерится в браузере (SPA для маршрута) |
| `ssr: true` | Рендер на сервере при запросе (SSR — дефолт) |
| `isr: 3600` | Incremental Static Regeneration: кэш на 3600 сек |
| `swr: 600` | Stale-While-Revalidate: отдаём кэш, в фоне обновляем |
| `cache: { maxAge: 60 }` | Серверный кэш на 60 сек |

> Даже если многие маршруты `prerender: true`, Node в проде **всё равно нужен** — ISR/SWR/SSR-маршруты и серверные API обслуживаются Nitro в рантайме.

## 🤔 Архитектура прода (Node + Nginx)

```text
Browser → Nginx (reverse-proxy, :80) → Node/Nitro (:3000)
                                         ├─ prerendered HTML (SSG-маршруты)
                                         ├─ ISR/SWR-кэш
                                         └─ SSR при запросе
```

*   **Node-контейнер** (`nuxt-node-hybrid`) запускает `node .output/server/index.mjs`.
*   **Nginx** (`nuxt-nginx-hybrid`) проксирует запросы на Node, берёт на себя TLS, gzip, security-заголовки.

## 📂 Структура проекта

*   `docker/node.Dockerfile` — multi-stage: `development` (HMR) + `frontend-build` (`npm run build`) + `production` (Nitro-сервер).
*   `docker/nginx.Dockerfile` — reverse-proxy образ.
*   `docker/nginx/conf.d/nuxt.conf` — конфиг reverse-proxy (`proxy_pass` на `nuxt-node-hybrid:3000`).
*   `docker-compose.yml` / `docker-compose.prod.yml` / `docker-compose.prod.local.yml` — dev и прод.
*   `Makefile` — пульт управления.

## 🛠 Быстрый старт (Development)

1.  Создайте Nuxt-проект:
    ```bash
    npx nuxi@latest init my-nuxt-app
    cd my-nuxt-app
    ```
2.  Скопируйте в корень содержимое boilerplate (`docker/`, compose-файлы, `Makefile`, `.dockerignore`, `.env.docker`, `.env.production.example`).
3.  Добавьте `routeRules` в `nuxt.config.ts` (см. выше).
4.  Создайте `.env`: `cp .env.docker .env`
5.  Запустите: `make setup`

## 💻 Основные команды (Makefile)

*   `make up` — Запустить dev-режим (Nuxt HMR на порту `3000`).
*   `make up-prod` — Запустить прод локально (Nginx `8060` → Node `3000`).
*   `make npm-build` — Собрать приложение (`.output/`, включая prerendered-маршруты).
*   `make logs-node-prod` — Логи Nitro-сервера (prod).
*   `make logs-nginx-prod` — Логи reverse-proxy (prod).
*   `make shell-node` / `make shell-node-prod` — Консоль Node-контейнера.
*   `make info` — Информация о портах и сервисах.

## 🔗 Доступы (Default)

*   **Nuxt dev-server (HMR):** [http://localhost:3000](http://localhost:3000)
*   **Nginx reverse-proxy (prod local):** [http://localhost:8060](http://localhost:8060)

---
*Подробная инструкция по установке и настройке находится в [SETUP.md](SETUP.md).*
