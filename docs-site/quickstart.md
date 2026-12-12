---
title: "Quick Start"
description: "Try the demo or deploy Banana Slides locally"
---

# Quick Start

## Live Web App

No installation needed — try the live app at [bananaslides.app](https://bananaslides.app/).

::: tip Tip
Want to host your own public instance for ~$5/month with Serverless Frontend, Python Docker Containers, R2 Object Storage, and managed PostgreSQL? Follow the [Cloud Deployment Guide](/deployment).
:::

---

## Self-Hosting (Docker)

### Step 1: Install Docker

<Tabs>
<Tab title="Windows / macOS">

Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop/). After installation, launch it and confirm the Docker icon appears in the system tray (Windows) or menu bar (macOS).

</Tab>
<Tab title="Linux">

```bash
curl -fsSL https://get.docker.com | sh
```

</Tab>
</Tabs>

### Step 2: Download and Start

Create a new directory, enter it, and run the following command to download the config files and start the service:

```bash
mkdir banana-slides && cd banana-slides && \
curl -O https://raw.githubusercontent.com/trunganhvu/banana-slides/main/docker-compose.prod.yml && \
curl -O https://raw.githubusercontent.com/trunganhvu/banana-slides/main/.env.example && \
cp .env.example .env
```

Edit the `.env` file to fill in your API key (see [Configuration](/configuration)), then start:

```bash
docker compose -f docker-compose.prod.yml up -d
```

::: info Note
Both Gemini and OpenAI-compatible formats are supported. Configure your API key and preferred text/image models in `.env` or directly in **Settings** inside the web UI.
:::

### Step 3: Open the App

Visit [http://localhost:3011](http://localhost:3011) in your browser.

::: info Note
Default ports are 3011 (frontend) and 5011 (backend). To change them, set `FRONTEND_PORT` and `BACKEND_PORT` in `.env`.
:::

---

## Update

In the app, open **Settings → About → Check for Updates** to compare the current version SHA with the latest available version. Local source-code runs are checked with the current Git SHA as well.

```bash
docker compose -f docker-compose.prod.yml pull && \
docker compose -f docker-compose.prod.yml up -d
```

## View Logs

```bash
docker logs -f --tail 100 banana-slides-backend
```

---

## Deploy from Source

::: details Expand for source deployment steps
### Requirements

- Python 3.10+
- [uv](https://github.com/astral-sh/uv) package manager
- Node.js 16+ and npm

### Backend

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env  # Edit .env and add your API key
cd backend
uv run alembic upgrade head && uv run python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
:::
