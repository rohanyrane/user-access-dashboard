# User access report

A Go API that serves user account data, and a React app that shows it in a table with day counts computed live in the browser.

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
cd backend && go test ./...
cd frontend && npm test
```

## Deployment

In production one Go server serves both the API and the built React app. When `STATIC_DIR` is set, the server serves the files in that folder at `/`, alongside `/api/users`, so the page and the API share one origin and still need no CORS.

The `Dockerfile` builds the frontend, compiles the Go server and copies both into a small image:

```bash
docker build -t user-access-dashboard .
docker run -p 8080:8080 user-access-dashboard
```

Then open http://localhost:8080.

### Hosting on Render

`render.yaml` describes the service for [Render](https://render.com)'s free plan. In the Render dashboard, choose **New → Blueprint**, connect this repository and apply it. Render builds the Dockerfile, sets `PORT`, checks `/api/users` for health and redeploys on every push to `main`.

On the free plan the service sleeps after 15 minutes without traffic, so the first visit after that takes up to a minute to load.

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

**Data is a JSON file embedded in the Go binary.** This keeps setup to one command. Dates are validated at startup, so a bad record stops the server. Changing the data requires a restart, and a real system would read from a database.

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
Dockerfile         production image: built frontend plus Go server
render.yaml        Render service definition
backend/
  main.go          server, /api/users route and static file serving
  users.go         User type, data loading and validation
  users.json       sample data
  main_test.go
frontend/src/
  App.tsx          loading, errors and filters
  UserTable.tsx    table and highlights
  dates.ts         day counts, formatting, current date
  users.ts         API client and highlight thresholds
  *.test.ts(x)
```

Built with React, TypeScript, Vite and Tailwind CSS.
