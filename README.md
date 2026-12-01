# MINDOS

MINDOS is a personal knowledge workspace for capturing ideas, connecting them, and reflecting on what you learn.

## Features

- Searchable knowledge vault with document import and review
- Interactive knowledge graph with keyboard-accessible browsing
- Learning goals, reflections, and decision tracking
- Dashboard, community sharing, privacy controls, and account settings
- Optional AI-provider and chess integrations

## Stack

- Frontend: React, TypeScript, Vite
- Backend: FastAPI, SQLAlchemy, Alembic
- Database: PostgreSQL in production
- Hosting: Vercel (frontend) and Render (API)

## Run locally

Start the backend from `backend/`:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Configure backend settings in `backend/.env`. The frontend's Vite proxy expects the API at `127.0.0.1:8000`.

In another terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Build the frontend with `npm run build` from `frontend/`.

## Deployment

See [README_FREE_DEPLOYMENT.md](./README_FREE_DEPLOYMENT.md) for the Vercel and Render setup.

Never commit `.env` files, credentials, or database backups.
