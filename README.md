# ChessNova

The online home of the academy's two paid programmes, **Road to FIDE Rated Player** and **Road to Titled Player**.

- **Students** follow their batch's live classes, watch recordings and chat with their batch. They complete the assignments their coaches set and train with puzzles and the opening, middlegame and endgame trainers. They also play in tournaments with live games on ChessNova.
- **Admins** create student accounts once sales confirm a payment and put each student in their batch. They schedule classes and set assignments. They also run tournaments round by round and review finished games for fair play.

There is no public sign-up. An admin creates each account and passes the temporary password on by hand, and the student must choose their own password on first sign-in.

## How it fits together

```
Browser (React app)                                    Server (Spring Boot)                 PostgreSQL
┌──────────────────────────────┐   HTTPS (REST)     ┌──────────────────────────────┐    ┌──────────┐
│ screens · shared chessboard  │ ─────────────────▶ │ security → controllers →     │ ─▶ │ tables   │
│ Stockfish (Web Worker, self- │                    │ services → repositories      │    │ (Flyway) │
│ hosted) for practice/analysis│ ◀───────────────── │ live-game clocks & rules,    │    └──────────┘
│                              │  WebSocket (STOMP) │ tournament pairing, chat     │
└──────────────────────────────┘   live updates     └──────────────────────────────┘
```

- **The server is the source of truth.** Accounts, batches, classes, assignments, puzzle ratings, trainer progress, tournaments and live games are all stored there. The browser never decides a result: it sends moves and the server checks them.
- **Live games:**
  - The server validates every move with a chess rules library (`io.github.wolfraam:chessgame`) and keeps both clocks, using increment (Fischer) timing.
  - A background sweeper ends games where the player to move runs out of time.
  - Every change is pushed to both players over WebSocket.
- **Stockfish runs in the student's browser** for practice games, the trainers and game review. It is switched off while the student has a live tournament game.
- **Fair play:**
  - While a live game is on, the analysis tools are locked.
  - Leaving the game tab and opening the game in a second tab are recorded.
  - The time taken for every move is stored.
  - Admins run an engine comparison (how often moves matched Stockfish, and the average loss per move) and record a verdict per player.

## Run it locally

You need Java 21 and Node.js 20+. No database or Docker install is needed.

1. Start the backend. It starts its own PostgreSQL and keeps the data in `backend/.local-db/`.

   ```bash
   cd backend
   ./mvnw spring-boot:test-run -Dspring-boot.test-run.main-class=com.chessnova.backend.LocalDevApplication
   ```

   The API runs at <http://localhost:8080/api/v1>. The first admin is `admin@chessnova.local` with the temporary password `ChangeMe-Admin-1`. To start from an empty database, delete `backend/.local-db/`.

2. Start the frontend. It copies the Stockfish engine into `public/engine` first.

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   The app runs at <http://localhost:5173>.

In the Claude desktop app, both servers are defined in `.claude/launch.json`.

## Tests

| What | Command | Covers |
|---|---|---|
| Backend | `cd backend && ./mvnw verify` | Chess rules, ratings, Swiss and round-robin pairing, puzzle checking. Also full API flows against a real PostgreSQL: access control, a whole live tournament with clocks and forfeits, puzzles and assignments, chat isolation |
| Frontend | `cd frontend && npm test` | Engine output parsing, live clock maths, move grading, PGN import, spaced repetition |
| Frontend lint | `cd frontend && npm run lint` | Code checks |

GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`).

## Configuration (environment variables)

| Variable | Needed in production | Meaning |
|---|---|---|
| `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | yes | PostgreSQL connection (JDBC URL, e.g. `jdbc:postgresql://host:5432/chessnova`) |
| `JWT_SECRET` | **yes** | 32+ random characters used to sign login tokens. If it is missing, a random key is used and everyone is signed out on each restart |
| `JWT_EXPIRATION_MINUTES` | no | How long a sign-in lasts (default 720, i.e. 12 hours) |
| `CORS_ALLOWED_ORIGINS` | yes | The web app's address(es), comma separated |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | first deploy | Creates the first admin if none exists |
| `FORWARD_HEADERS_STRATEGY` | behind a proxy | Set to `framework` so login rate limiting sees real client IPs |
| `PORT` | no | HTTP port (default 8080) |
| `VITE_API_URL`, `VITE_WS_URL` | yes (build time) | Where the web app finds the API and WebSocket (e.g. `https://api…/api/v1`, `wss://api…/ws`) |

Database changes live in `backend/src/main/resources/db/migration` (Flyway) and run automatically at start-up. Hibernate only checks that the tables match the code; it never changes them.

## Deploying

- **Backend:** `backend/Dockerfile` builds a small Java 21 image. Health check: `GET /actuator/health`.
- **Frontend:** `npm run build` produces static files in `dist/` for any static host. Paths without a file must serve `index.html` (single-page app). `frontend/Dockerfile` with `nginx.conf` does this if you prefer a container.
- **Everything on one server:** `docker compose up -d --build` with a filled-in `.env` (see `.env.example`).
- **Scale:** run **one** backend instance for now. Live-game pushes use an in-memory message broker, and login rate limiting is in memory too. To run several instances, switch to an external STOMP broker (e.g. RabbitMQ) and a shared rate-limit store (e.g. Redis). One instance comfortably serves thousands of students, because the heavy work (the chess engine) runs in their browsers.
- **Backups:** use the managed database's daily backups with point-in-time recovery.

## Security model

- Passwords are stored as BCrypt hashes and never returned by the API.
- Login is rate-limited per email and per IP.
- Accounts can be disabled instantly: the account is re-checked on every request.
- Roles are `ADMIN` and `STUDENT`. Everything under `/api/v1/admin/**` is admin-only.
- Students' own data is always found from their login, never from an id in the request, so one student cannot read another's data.
- WebSocket subscriptions are checked: players only receive their own games, and students only their own batch's chat.
- Errors come back as `{ status, code, message }` with the real HTTP status.

## Project structure

```
backend/src/main/java/com/chessnova/backend/
  config/       settings, first-admin bootstrap, WebSocket setup and its security
  security/     login tokens (JWT), request filters, rate limiting, CORS
  controller/   REST endpoints (controller/admin/ = admin-only)
  service/      business rules; service/chess (rules, ratings), service/pairing (Swiss, round robin)
  repository/   database queries
  domain/       tables (JPA entities) and enums
  payload/      request/response shapes
frontend/src/
  pages/, components/   screens (pages/admin = admin panel)
  components/board/     the one shared chessboard
  lib/                  API calls, WebSocket client, Stockfish helpers, chess data
  store/, hooks/        shared state and reusable logic
```

## Licences

ChessNova's own code is private. It uses:

| Component | Licence |
|---|---|
| Stockfish (served from `/engine`) | GPL-3.0, credited with a source link on the in-app About page |
| chess.js | BSD-2-Clause |
| react-chessboard | MIT |
| io.github.wolfraam:chessgame | MIT |
| Spring, React, Tailwind, Radix UI | Apache-2.0 or MIT |

Puzzles imported from the Lichess puzzle database are CC0.

The chessground board library (GPL-3.0, which would have required publishing the whole frontend's source) was replaced by react-chessboard.

## Known gaps / next steps

- **Chess content needs a coach's review.** The middlegame and endgame positions were written without an expert check, and some descriptions don't match their positions.
- **Email:** credentials are passed on by hand (by design). Password resets are done by an admin.
- **Tournament pairing:** a simplified Dutch Swiss system. It works for club events but is not FIDE-endorsed pairing software.
- **Changing a result by hand** (after a game ends) updates standings but does not recalculate ratings.
