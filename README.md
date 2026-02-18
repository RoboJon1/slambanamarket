# SlambanaMarket

Polymarket-style betting app for Slambana with virtual coins only.

## Structure
- `backend/` FastAPI + Postgres
- `frontend/` Next.js + Auth.js

## Backend setup
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Run migrations (after configuring `DATABASE_URL`):
```bash
alembic revision --autogenerate -m "init"
alembic upgrade head
```

## Frontend setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Admins
Admins are stored in `admin_list` by Discord ID and username. Set admins directly in the DB.
