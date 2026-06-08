# 🔥 Calories Tracker

A daily calories tracking web app to keep you motivated on a weight-loss goal.

You set up a profile, answer a few questions, and the app estimates your
**BMR** and **maintenance calories**. Then each month you log what you ate and
what you burned every day. The app instantly recalculates your **calorie
deficit per week** and the **equivalent weight loss for the month** — so as you
log good days, you watch the numbers climb and stay motivated.

## How it works

- **Food** defaults to your maintenance calories and **exercise** defaults to
  `0`, so an un-logged day has a deficit of `0`.
- Eating below maintenance and/or burning calories grows that day's deficit:

  ```
  daily deficit = maintenance − food eaten + calories burned
  ```

- Weekly deficits are summed for each calendar week, and the whole month's
  deficit is converted to weight using **~7,700 kcal ≈ 1 kg** (3,500 kcal ≈ 1 lb).
- A live **goal projection** shows how much you've lost so far and your
  on-pace finish date based on the days you've logged.

### The science

- **BMR** uses the Mifflin-St Jeor equation.
- **Maintenance (TDEE)** = BMR × an activity factor (sedentary → extra active).

> For motivation, not medical advice.

## Tech stack

- **Backend:** Node + Express (REST API), JSON-file persistence — no database
  to set up.
- **Frontend:** React + Vite.

## Getting started

```bash
# install root + client dependencies
npm run setup

# run the API (:3001) and the Vite dev server (:5173) together
npm run dev
```

Then open **http://localhost:5173**. The dev server proxies `/api` to Express.

### Production build

```bash
npm run build   # builds the React app into client/dist
npm start       # Express serves the API + the built client on :3001
```

Open **http://localhost:3001**.

## Run it on your phone

### Deploy to Render (recommended)

The repo includes a `render.yaml` blueprint that provisions the web service
**and** a managed Postgres database, wiring `DATABASE_URL` automatically.

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → sign in with GitHub.
3. **New → Blueprint** → pick this repo → **Apply**. Render builds and deploys
   both the app and the database.
4. Open the resulting URL on your phone and **Add to Home Screen** — it's a
   PWA, so it installs with an icon and launches full-screen.

### Same Wi-Fi (no deploy)

Run `npm run build && npm start` on your computer, find its local IP, and open
`http://<that-ip>:3001` on your phone (both on the same network).

## Storage

- **Local dev:** a JSON file at `data/db.json` — zero setup.
- **Production:** set `DATABASE_URL` and the app uses **Postgres** instead
  (tables are created automatically on startup). On Render this is wired up by
  the blueprint.

## PWA / installable app

`client/public/` contains a web manifest, a service worker, and app icons
(regenerate with `npm run icons`). Once hosted over HTTPS the app can be
installed to the home screen on iOS and Android and works offline for the
app shell.

## Project structure

```
calories-tracker/
├── server/
│   ├── index.js       # Express app + REST API + static client in prod
│   ├── calories.js    # BMR / maintenance / goal math (Mifflin-St Jeor)
│   └── db.js          # storage: Postgres (DATABASE_URL) or JSON-file fallback
├── client/
│   └── src/
│       ├── App.jsx
│       ├── api.js     # fetch wrapper
│       ├── calc.js    # live deficit / weight-loss math + date helpers
│       └── components/
│           ├── ProfileSetup.jsx   # 3-step onboarding wizard
│           ├── Dashboard.jsx      # month state + data loading
│           ├── GoalSummary.jsx    # BMR, maintenance, progress projection
│           ├── StatsBar.jsx       # monthly headline metrics
│           ├── MonthCalendar.jsx  # month grid + weekly summaries
│           └── DayCell.jsx        # editable food/exercise per day
└── data/              # db.json lives here (git-ignored)
```

## API

| Method | Path                          | Description                          |
| ------ | ----------------------------- | ------------------------------------ |
| POST   | `/api/profile`                | Create/update a profile, returns derived BMR/maintenance/goal |
| GET    | `/api/profile/:id`            | Fetch a profile                      |
| GET    | `/api/logs/:userId`           | All logged days for a user           |
| PUT    | `/api/logs/:userId/:date`     | Upsert a day `{ food, exercise }` or `{ reset: true }` |

Data is keyed per user; the browser remembers your profile id in
`localStorage`.

## License

MIT
