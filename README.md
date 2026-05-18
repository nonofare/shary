# Shary

Web app for tracking and settling shared expenses in group trips.

## Stack

| Layer          | Technology                            |
|----------------|---------------------------------------|
| Backend        | Python 3.12, FastAPI, SQLAlchemy, Alembic |
| Frontend       | Vite + React + TypeScript             |
| Database       | PostgreSQL 16                         |
| Infrastructure | Docker + Docker Compose               |

## Quickstart

```bash
cp .env.example .env
docker-compose up --build
```

| Service  | URL                              |
|----------|----------------------------------|
| Frontend | http://localhost:3000            |
| API      | http://localhost:8000            |
| Swagger  | http://localhost:8000/docs       |

## Features

- **Groups** — create trip groups, add/remove participants
- **Transactions** — record expenses with per-participant shares (PLN / EUR)
- **Balance** — simplified debt settlement: who owes whom and how much
- **PDF Report** — downloadable report with transaction history and running balance after each expense

## Tests

```bash
pytest backend/tests/
```

## Environment variables

See `.env.example`:

```env
POSTGRES_USER=shary
POSTGRES_PASSWORD=changeme
POSTGRES_DB=shary
DATABASE_URL=postgresql://shary:changeme@db:5432/shary
```
