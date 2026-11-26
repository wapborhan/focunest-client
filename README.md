# My Life Manager

A full-stack personal finance and Islamic worship (**Ibadah**) companion built with Next.js 15, MongoDB, Tailwind CSS 4, and Firebase Authentication.

**Stack:** Next.js 15 (App Router, JavaScript), Tailwind CSS 4, MongoDB + Mongoose, Firebase Authentication (Google) with Firebase Admin session cookies, Zod, React Hook Form, Recharts, Sonner, Lucide, Vitest.

---

## Key Features

### 1. Main Dashboard (`/dashboard`)

- **Period Filter**: Defaults to **Today**, with **This week**, **This month**, **This year**, and **Custom** range filters.
- **Financial Overview Cards**: Total income, Total expenses, Total balance, Total lent, and Total borrowed (filtered by the selected period).
- **Live Prayer Times Bar**: Displays all 5 daily prayer windows with the currently active prayer highlighted (`Now` / `চলমান`), countdowns for current/next Salah, and city + Asr method selectors.
- **Worship Modules & Prayer-wise Streaks**: Period-aware progress rings for Salah, Sawm, Dhikr, and Daily Amal, plus consecutive-day streaks for Fajr, Dhuhr, Asr, Maghrib, and Isha.

### 2. Ibadah Tracking System (`/ibadat`)

- **Ibadah Dashboard (`/ibadat`)**: Daily Ibadah completion ring, completed/remaining activities, current & longest streaks, Worship Modules cards, Prayer-wise Streaks, 7-day & monthly Recharts graphs, and an interactive Monthly Ibadah Heatmap.
- **Salah Tracker (`/ibadat/salah`)**:
  - Track **Fajr, Dhuhr, Asr, Maghrib, and Isha** individually.
  - **Farz status buttons**: `Jamaat` (জামাত), `Awwal` (আউয়াল), `Late` (দেরি), `Qaza / Missed` (কাজা/মিস), `Pending` (বাকি) + completion time.
  - **Sunnah status buttons**: `Pending` (বাকি), `Completed` (পড়া হয়েছে), `Missed` (মিসড) for each prayer's Sunnah categories.
  - **Witr tracker** under Isha with Rakat selector (`1, 3, 5, 7, 9, 11`).
  - **AlAdhan API Prayer Times** (`/api/ibadat/prayer-times`) with Bangladesh city selection, Hanafi/Standard Asr method, and automatic offline astronomical fallback (`lib/ibadat/prayer-times.js`).
  - Monthly circular-progress Salah calendar and missed prayer history.
- **Sawm / Fasting Tracker (`/ibadat/sawm`)**: Track Ramadan, Qaza, and Voluntary fasts (including Monday/Thursday Sunnah hints), status (`Completed`, `Missed`, `Excused`), Sahri & Iftar toggles, notes, and monthly calendar.
- **Dhikr / Tasbih Tracker (`/ibadat/dhikr`)**: 33-bead circular Digital Tasbih counter with smooth per-tap partial bead fills, common & custom Dhikr options, preset (`33`, `100`, `500`, `1000`) and custom targets, daily goals, and weekly/monthly totals.
- **Daily Amal Tracker (`/ibadat/amal`)**: Checklist of 12 suggested daily good deeds, custom Amal creation/removal, daily goal setting, and weekly/monthly completion rates.

### 3. Cash Management (`/cash/...`)

- **Double-entry Ledger**: Integer _poisha_ accounting (`1 BDT = 100 poisha`) with MongoDB multi-document transactions, audit logs, and idempotency keys.
- **Modules**: Cash Dashboard (`/cash/dashboard`), Income (`/cash/income`), Expenses (`/cash/expenses`), Budgets (`/cash/budget`), Lending (`/cash/lending`), Borrowing (`/cash/borrowing`), Accounts (`/cash/accounts` — Cash, Bank, Mobile Banking), Transfers (`/cash/transfers`), and Categories (`/cash/settings`).

### 4. Global UX, Localization & Header

- **Global English & Bangla (`EN` / `বাং`)**: Header language switcher (`LanguageSwitcher`) backed by centralized dictionaries (`lib/i18n/en.js`, `lib/i18n/bn.js`, `lib/ibadat/constants.js`).
- **Triple Calendar Header**: Displays today's **Gregorian**, **Bangla (বাংলা সন)**, and **Hijri (হিজরি)** dates in the top bar (`lib/calendar-dates.js`).
- **Theme Support**: Light, Dark, and System modes (`ThemeSwitcher`) using CSS design tokens in `app/globals.css`.

---

## Project Structure

```text
app/
  (auth)/login/              # Google sign-in
  (dashboard)/
    dashboard/               # Main overview dashboard
    ibadat/                  # Ibadah Dashboard + /salah, /sawm, /dhikr, /amal
    cash/                    # Cash dashboard, transactions, budgets, loans, accounts, transfers
    settings/                # Account, theme & preferences
  api/
    auth/                    # Firebase session cookie auth
    ibadat/                  # Ibadah day, salah, sawm, dhikr, amal, analytics, settings, prayer-times
    accounts/, budgets/, categories/, dashboard/, loans/, reports/, transactions/, transfers/
components/
  cash/                      # Cash Management views & forms
  dashboard/                 # OverviewView, OverviewCards, PeriodFilter
  ibadat/                    # IbadahDashboard, SalahTracker, SawmTracker, DhikrTracker, AmalTracker, etc.
  layout/                    # DashboardShell, Sidebar, LanguageProvider/Switcher, ThemeProvider/Switcher
  server/                    # Server page wrappers
  ui/                        # Reusable UI primitives (DataTable, DatePicker, Dialog, Popover, StatCard, etc.)
lib/
  i18n/                      # Centralized en.js & bn.js dictionaries
  ibadat/                    # Constants & solar/AlAdhan prayer-time helpers
  models/                    # Mongoose schemas (Ledger + IbadahDay + IbadahSettings)
  schemas/                   # Zod input validation schemas
  services/                  # Business logic & aggregations
```

---

## Setup & Run

### 1. Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `MONGODB_URI` — MongoDB replica set connection string (required for ledger transactions; Atlas works out of the box, or local `mongod --replSet rs0`).
- `NEXT_PUBLIC_FIREBASE_*` — Firebase Web App config (Google sign-in enabled).
- `FIREBASE_ADMIN_*` — Firebase Service Account credentials (`project_id`, `client_email`, `private_key`).
- `NEXT_PUBLIC_SITE_URL` — Production URL for metadata, `robots.txt`, and `sitemap.xml`.

### 2. Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # Production build
npm run lint     # ESLint
npm test         # Vitest suite
```

---

## Security & Privacy

- Every dashboard page and API route verifies the `__session` cookie via Firebase Admin (`verifySessionCookie(..., checkRevoked)`).
- All database queries and mutations are strictly scoped by the verified `user.uid`.
- Every Ibadah day record is uniquely indexed by `{ userId, date }` to prevent duplicates and keep personal worship data private.

---

## License

Licensed under the [MIT License](LICENSE).
