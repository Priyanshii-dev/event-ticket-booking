# Test report

Generated from a clean checkout. Re-run the commands to reproduce.

| Suite | Command | Result |
| --- | --- | --- |
| Backend (pytest) | `cd backend && pytest` | **91 passed**, 96% line + branch coverage |
| Frontend (Vitest) | `cd frontend && npm test` | **49 passed** in 6 files |
| Backend lint | `cd backend && ruff check .` | clean |
| Frontend lint / types / build | `npm run lint && npm run typecheck && npm run build` | clean |

## Backend by area

| File | Tests | Covers |
| --- | ---: | --- |
| `test_auth.py` | 15 | register, login, `/me`, forged and expired tokens, no self-assigned admin |
| `test_security.py` | 3 | scrypt hashing: salted, verify, malformed hashes |
| `test_events.py` | 30 | create/update/delete, admin-only access, unique codes, validation, add-seats |
| `test_event_search.py` | 13 | text/category/date/price filters, AND logic, wildcard escaping, bad ranges |
| `test_booking.py` | 19 | booking, price snapshot, validation, sold out, past events, no overselling |
| `test_cancellation.py` | 7 | owner-only, before start only, seats restored once, no double cancel |
| `test_seed.py` | 3 | admin bootstrap, idempotent demo data, seeding off |
| `test_health.py` | 1 | harness smoke test |

Coverage by module (backend): every module is 90–100% except `core/config.py` (environment parsing, 65%).

## Red → green history

`git log --oneline` shows each backend slice as a failing-tests commit (`test(...) (red)`) followed by the
implementation commit (`feat(...) (green)`): auth, events, bookings, seed. The frontend tests were written after
the UI and say so in their commit message.
