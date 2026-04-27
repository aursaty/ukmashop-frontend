# Ukmashop Frontend (Vue + OpenAPI + SSE)

Dockerized Vue 3 frontend client with dedicated **User** and **Admin** pages.

The app consumes your full OpenAPI surface using:

- `openapi-typescript` for generated API typings
- `openapi-fetch` for typed runtime requests
- native `EventSource` for SSE updates

## Features

- Typed client wrappers for all documented endpoints in `openapi.json`
- Separate routes:
  - `/user` for customer actions
  - `/admin` for admin actions
- Token-based auth via bearer token storage in localStorage
- SSE stream client for `/api/v1/sse/events/{userId}` and event feed panel
- Docker multi-stage build (Node build + Nginx static runtime)

## Local development

## Environment

Copy `.env.example` to `.env` and set:

```env
VITE_API_BASE_URL=http://localhost:80

1. Install dependencies:

```bash
npm install
```

2. Build production bundle:

```bash
npm run build
```

3. Start dev server:

```bash
npm run dev
```
```
```

## Docker

Build and run via Compose:

```bash
docker compose up --build
```

Frontend will be available at `http://localhost:5173`.

To pass a different backend URL at image build time:

```bash
VITE_API_BASE_URL=http://your-api-host:80 docker compose up --build
```
