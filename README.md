# Admit: Event Ticket Booking System

A full-stack ticketing app built for the Incubyte TDD kata. People browse upcoming events, search and filter
them, choose how many tickets to book, and manage their bookings. Admins create, edit and delete events and add
seats.

* **Backend:** FastAPI, SQLAlchemy 2, Pydantic 2, JWT auth. SQLite by default, PostgreSQL supported.
* **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query, TanStack Router, Zustand, React Hook Form, and **Zod** validation.
* **Tests:** 119 backend tests and 145 frontend tests, **both at 100% line and branch coverage**, enforced by the test commands. Backend written test-first.

## Screenshots

| Login | Events Dashboard |
| --- | --- |
| ![Login](docs/screenshots/login.jpg) | ![Events Dashboard](docs/screenshots/events-dashboard.jpg) |

| Events Grid (Book & Sold Out) | My Bookings |
| --- | --- |
| ![Events Grid](docs/screenshots/events-grid.jpg) | ![My Bookings](docs/screenshots/my-bookings.jpg) |

| Admin Panel | |
| --- | --- |
| ![Admin Panel](docs/screenshots/admin.jpg) | |

## Quick start

You need **Python 3.11+** and **Node 22.12+** (`nvm use` reads `.nvmrc`). Nothing else: the default database is a
SQLite file created on first run.

### 1. Backend (terminal 1)

macOS / Linux / Git Bash:

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:create_app --factory --reload
```

Windows PowerShell:

```powershell
cd backend
py -3 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn app.main:create_app --factory --reload
```

Before starting the backend, copy `backend/.env.example` to `backend/.env` and replace `JWT_SECRET` with a unique random value of at least 32 characters.

The API runs on http://127.0.0.1:8000 (interactive docs at `/docs`). On first start it creates the tables, an
admin account and ten demo events.

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development Vite forwards `/api` to the backend, so there is no CORS setup.

### Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin@12345` |
| User | register on the sign-up page | your choice (8+ characters) |

The admin comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. **Change them (and `JWT_SECRET`) for any real deployment.**
Registration can only ever create regular users.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | SQLite file in `backend/` | e.g. `postgresql+psycopg://ticket:ticket@localhost:5432/ticket_booking` |
| `JWT_SECRET` | required | signing key; use a unique random value of at least 32 characters |
| `ACCESS_TOKEN_MINUTES` | `720` | token lifetime |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | allowed browser origins |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | see above | bootstrap admin (skipped if either is empty) |
| `SEED_DEMO_DATA` | `true` | insert demo events when the table is empty |
| `VITE_API_URL` (frontend) | empty | API origin for a deployed build |

PostgreSQL: `docker compose up -d`, `pip install -r backend/requirements-postgres.txt`, then set `DATABASE_URL`.

## Running the tests

```bash
cd backend  && pytest                                  # 119 tests, fails below 100% coverage
cd frontend && npm run test:coverage && npm run lint && npm run build   # 145 tests, fails below 100%
```

See [`docs/test-report.md`](docs/test-report.md) for the results.

## API

All endpoints except register and login need `Authorization: Bearer <token>`. Errors are always
`{"detail": "human readable message"}` (validation errors also carry an `errors` list).

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | returns token and user |
| POST | `/api/auth/login` | public | returns token and user |
| GET | `/api/auth/me` | user | current user |
| POST | `/api/events` | admin | create; code must be unique |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | `q` (name, venue or code), `category`, `date_from`, `date_to`, `min_price`, `max_price`, `upcoming_only` |
| PUT | `/api/events/{id}` | admin | partial update; seats change via add-seats |
| DELETE | `/api/events/{id}` | admin | also removes its bookings |
| POST | `/api/events/{id}/book` | user | `{"tickets": 2}` |
| POST | `/api/events/{id}/add-seats` | admin | `{"seats": 50}` |
| GET | `/api/bookings/me` | user | newest first, includes cancelled |
| POST | `/api/bookings/{id}/cancel` | owner | before the event starts |

## How the business rules are enforced

| Rule | Where |
| --- | --- |
| Unique event code | normalised to upper case; checked in `EventService` and backed by a DB unique index (race-safe) |
| Ticket count is a whole number, at least 1, at most the seats left | `StrictInt` rejects `1.5`, `"2"`, `true`; the service rejects too many with a message naming the seats left; seats never change on a rejected request |
| No overselling | `UPDATE events SET seats = seats - n WHERE seats >= n`; two simultaneous bookings cannot both win the last seats |
| No booking past events | checked in `BookingService.book` |
| Booking record | user, event, tickets, **unit price at booking time**, total, `booked_at`, status |
| Cancellation | owner only (403 otherwise), only before the start, status flips with a conditional UPDATE so seats return exactly once, never twice |

Status codes: `422` malformed input, `409` the request is valid but the current state forbids it (sold out, too
many tickets, past event, duplicate code, already cancelled), `403` wrong person, `404` unknown id.

## Project structure

Backend is organised **by module**; frontend **by feature**.

```
backend/app/
  core/            config, database, security, errors, clock (shared by every module)
  modules/
    auth/          models, schemas, service, dependencies, router
    events/        models, schemas, service, dependencies, router
    bookings/      models, schemas, service, dependencies, router
  seed.py          first-run admin and demo events
backend/tests/     one file per behaviour area, fixtures in conftest.py

frontend/src/
  api/             backend endpoints, shared HTTP instance, reusable TanStack Query hooks
  app/             providers and shared authenticated layout
  routes/          TanStack Router tree and beforeLoad auth/role guards
  stores/          Zustand auth state persisted to local storage
  features/
    auth/          schemas (Zod), API operations, query mutations, pages and form hooks
    events/        schemas (Zod), api, hooks, ticket card, filters, page
    bookings/      schemas (Zod), api, hooks, booking dialog, ticket, page
    admin/         thin page, admin UI components, and page/form hooks
  shared/          reusable schemas and regex, toast, UI components, lib
  styles/global.css  design tokens + component classes
```

Design choices worth knowing:

* **Thin routers, fat services.** Routers translate HTTP; services hold the rules and are the unit of testing.
* **Zod at both edges.** Every API response is parsed with a Zod schema before the UI sees it. Login, registration,
  event, and seat forms use React Hook Form with `zodResolver`; event filters are also validated with Zod.
* **Router-owned access checks.** TanStack Router `beforeLoad` guards verify the current user through TanStack Query;
  Zustand persists the authenticated session and the shared API instance reads its token from the store.
* **One design system.** `global.css` owns colours, type, buttons, inputs, dialogs and the ticket component;
  React components only compose those classes.
* **The UI idea:** events are paper tickets with a perforated stub, and bookings are the stub with a barcode.
  Confirming a booking tears the stub away; cancelled bookings are stamped.

Trade-offs I would revisit with more time: Alembic migrations instead of `create_all`; refresh tokens; rate
limiting on login; a soft-delete or refund flow instead of cascading event deletion; end-to-end browser tests.

## My AI Usage

**Tools:** Claude (Anthropic), Google Antigravity, and Codex.

**My contributions & how I used AI:**
* **Architecture & optimization:** Analysed the kata PDF and business rules first, then used AI to scaffold and refactor the modular FastAPI backend (`core` + `auth`/`events`/`bookings` modules) and feature-based React SPA (TanStack Router/Query, Zustand auth store, Zod edge validation, and custom accessible `DatePicker`).
* **Test case generation (100% coverage):** Used AI to generate TDD red/green backend tests (119 tests) and frontend unit/flow tests (145 tests) covering edge cases, race-condition guards, route guards, and error states, enforcing 100% line and branch coverage on both suites.
* **Debugging & error resolution:** Diagnosed and fixed `BookingStatus` enum mismatches, `.env` configuration validation (`Settings.from_env`), TanStack Router async test queries, `DatePicker` interaction tests, and ESLint/TypeScript strict checks.

**What I reviewed and changed myself:**
* Enforced explicit `.env` configuration validation, atomic SQL seat updates on booking/add-seats/cancel, and HTTP status-code semantics (`409` conflict vs `422` validation vs `403` forbidden).
* Verified every business rule, UI state (`Sold out` / `Started` disabled buttons, modals, filters), and CI/lint gate (`pytest`, `ruff`, `vitest`, `eslint`, `tsc -b`, `vite build`).

**Reflection:**
* AI significantly sped up boilerplate, schema wiring, and exhaustive test-case generation, while manual review was essential for catching enum naming mismatches, unreachable branches, and async router behavior in tests.

Every commit that used AI carries a `Co-authored-by` trailer. Unedited AI session exports are stored in `prompts/`.

## Deployment

The frontend is a static build (`npm run build`, SPA rewrite already in `frontend/vercel.json`) that needs
`VITE_API_URL` pointing at the API. The API runs anywhere Python does:
`uvicorn app.main:create_app --factory --host 0.0.0.0 --port $PORT`, with `DATABASE_URL`, `JWT_SECRET`,
`CORS_ORIGINS`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` set.

## Submission checklist

- [ ] Add screenshots to `docs/screenshots/` and link them above
- [ ] Fill in the "My AI Usage" blanks
- [ ] Put the unedited AI chat export in `prompts/`
- [ ] Rewrite the commit author to your own name and email (see the note that came with this project)
- [ ] Optional: deploy and add the live URL here
