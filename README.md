# User access report

A Go API that serves user account data, and a React app that shows it in a table with day counts computed live in the browser.

**Live demo:** https://user-access-dashboard.vercel.app (API: https://user-access-dashboard.vercel.app/api/users)

- Filter by MFA status, by old password, or by inactivity
- Highlights passwords unchanged for over a year and accounts not accessed in 90+ days
- Tests for the Go handler, the date logic and the React app

## Setup

You need:

- Go 1.22 or newer
- Node.js 22.22.2+, 24.15+ or 26+

Clone this repository, then install the frontend packages. The backend uses only the Go standard library.

```bash
cd frontend
npm install
```

## Run locally

Use two terminals, both starting from the repository root.

**Terminal 1: API on http://localhost:8080**

```bash
cd backend
go run .
```

**Terminal 2: app on http://localhost:5173**

```bash
cd frontend
npm run dev
```

Open http://localhost:5173.

If port 8080 is taken, set `PORT` for the API and `API_URL` for the frontend. In macOS or Linux shells:

```bash
PORT=9090 go run .                          # in backend/
API_URL=http://localhost:9090 npm run dev   # in frontend/
```

### Viewing the report as of another date

The sample dates are old enough that, measured against today, every row is highlighted. Add `?asOf=` to see a mix:

http://localhost:5173/?asOf=2025-05-18

May 18, 2025 is the date the sample table's "Days since change" values were calculated from. Without the parameter, the app always uses today.

## Tests

```bash
go test ./...          # from the repository root: Go handler and data
cd frontend && npm test
```

## Deployment on Vercel

The app is set up for [Vercel](https://vercel.com), which serves the React build as static files and runs the Go handler as a serverless function. Both share one domain, so the API still needs no CORS.

- `vercel.json` installs and builds `frontend/` and publishes `frontend/dist`.
- `api/users.go` is the function Vercel runs for `/api/users`. It uses the same `backend/users` package as the local server, so both return identical data.

To deploy, sign in to Vercel with GitHub, choose **Add New → Project**, import this repository and click **Deploy**. Keep the root directory as the repository root; the settings come from `vercel.json`. Every push to `main` then redeploys.

## API

`GET /api/users` returns a JSON array:

```json
[
  {
    "id": 1,
    "name": "Foo Bar1",
    "createDate": "2020-10-01",
    "passwordChangedDate": "2021-10-01",
    "lastAccessDate": "2025-01-04",
    "mfaEnabled": true
  }
]
```

## Design notes and tradeoffs

**Day counts are computed in the browser.** The API returns only dates, since a stored or cached day count is wrong by the next day. The page checks the date every minute, so counts also roll over at midnight while it is open. The tradeoff is that another API client would have to do the subtraction itself.

**Dates are plain calendar dates.** They travel as `YYYY-MM-DD` because the source has no times or zones. "Today" is the viewer's local date, so two people in different time zones can briefly see counts that differ by one.

**Thresholds.** "Over a year" means more than 365 days, and "90+ days" includes day 90. Both rules are in `frontend/src/users.ts`.

**One handler, two ways to run it.** Locally, `backend/main.go` runs a normal HTTP server. On Vercel, `api/users.go` runs the same handler from `backend/users` as a serverless function, because Vercel does not run long-lived servers. The `go.mod` is at the repository root so Vercel can build the function.

**Data is a JSON file embedded in the Go binary.** This keeps setup to one command. Dates are validated at startup, so a bad record stops the local server; on Vercel the function returns an error instead. Changing the data requires a restart, and a real system would read from a database.

**Filtering happens in the browser.** That is instant for a small list. Thousands of users would call for filtering and pagination in the API.

**The dev server proxies `/api` to Go.** The browser sees one origin, so the API needs no CORS setup. In production, serve both behind one host or add CORS.

**There is no authentication.** This is a local demo with sample data. Real account data would need access control on the endpoint.

### Sample data inconsistencies

The dates are used exactly as given, and the day counts are always computed from them. As a result, some values differ from the sample table:

| User | Issue |
| --- | --- |
| Foo3 Bar3, Foo Bar4 | Listed days since access is off by one from the dates (1232 vs 1231, 956 vs 957) |
| Human1, Human2, Human3 | Listed days since access (100, 70, 70) does not match the dates (135, 15, -5) |
| Foo3 Bar3 | Last access is before the create date |
| Human3 | Password change is before the create date |

A date later than the report date is shown as "Future date" instead of a negative count.

## Project structure

```
go.mod
vercel.json        Vercel build settings
api/
  users.go         Vercel serverless function for /api/users
backend/
  main.go          local server
  main_test.go
  users/
    users.go       User type, data loading, validation and handler
    users.json     sample data
    users_test.go
frontend/src/
  App.tsx          loading, errors and filters
  UserTable.tsx    table and highlights
  dates.ts         day counts, formatting, current date
  users.ts         API client and highlight thresholds
  *.test.ts(x)
```

Built with React, TypeScript, Vite and Tailwind CSS.
