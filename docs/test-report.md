# Test report

Both suites run at **100% statement, branch, function and line coverage**, and both commands fail if that drops.

| Suite | Command | Result |
| --- | --- | --- |
| Backend (pytest + coverage) | `cd backend && pytest` | **119 passed**, 100% line + branch (698 statements, 88 branches) |
| Frontend (Vitest + v8 coverage) | `cd frontend && npm run test:coverage` | **145 passed** in 16 files, 100% statements / branches / functions / lines |
| Backend lint | `cd backend && ruff check .` | clean |
| Frontend lint / types / build | `npm run lint && npm run typecheck && npm run build` | clean |

Frontend coverage excludes only `src/main.tsx` (mounts `<App/>`), the `index.ts` barrel files (re-exports) and the
test helpers themselves.

## Backend by area

| File | Tests | Covers |
| --- | ---: | --- |
| `test_auth.py` | 15 | register, login, `/me`, forged and expired tokens, no self-assigned admin |
| `test_security.py` | 3 | scrypt hashing: salted, verify, malformed hashes |
| `test_events.py` | 30 | create/update/delete, admin-only access, unique codes, validation, add-seats |
| `test_event_search.py` | 13 | text/category/date/price filters, AND logic, wildcard escaping, bad ranges |
| `test_booking.py` | 19 | booking, price snapshot, validation, sold out, past events, no overselling |
| `test_cancellation.py` | 7 | owner-only, before start only, seats restored once, no double cancel |
| `test_race_conditions.py` | 6 | the guards that only fire when two requests collide, each staged on purpose |
| `test_config_and_database.py` | 22 | environment parsing, Postgres URL rewrite, UTC column type, engine setup, legacy enum migration |
| `test_seed.py` | 3 | admin bootstrap, idempotent demo data, seeding off |
| `test_health.py` | 1 | harness smoke test |

## Frontend by area

| File | Tests | Covers |
| --- | ---: | --- |
| `auth.flow.test.tsx` | 22 | login, register, validation, redirects, route guards, expired sessions, error fallback, 404 |
| `events.flow.test.tsx` | 14 | listing, loading, text/category/price/date filters, bad ranges, error states |
| `bookings.flow.test.tsx` | 14 | booking dialog, stepper, refusal, closing, my bookings, cancel, empty and error states |
| `admin.flow.test.tsx` | 17 | table, sorting, category filters, create, edit, add seats, delete, validation and server errors |
| `*.test.ts(x)` units | 78 | Zod schemas, formatters, date picker, debounce, toasts, UI primitives, API client, retry policy |

The flow tests mount the real `<App/>` against `src/test/fakeApi.ts`, an in-memory implementation of the backend's
contract (same paths, status codes and messages), so they exercise the same code a browser would.

## Red → green history

`git log --oneline` shows each backend slice as a failing-tests commit (`test(...) (red)`) followed by the
implementation commit (`feat(...) (green)`): auth, events, bookings, seed. The frontend tests and the extra
coverage tests were written after the code and say so in their commit messages.
