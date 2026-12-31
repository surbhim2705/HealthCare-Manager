# Daily Food Routine & Healthcare Manager (VitalRoute) — Project Documentation

## 1. Project Overview

**Daily Food Routine & Healthcare Manager** (branded in the web interface as **VitalRoute**) is a full-stack healthcare and nutrition management web application. It upgrades the original console-based C++ program (`final_food.cpp`) into a responsive, database-backed web platform while keeping the original source files completely untouched.

### Objectives
- Help users build consistent daily eating routines and monitor nutrition intake.
- Provide accurate Body Mass Index (BMI) and Basal Metabolic Rate (BMR) calculations with saved history.
- Maintain a searchable food nutrition database (preserving all 59 original foods and calorie counts plus custom user items).
- Support Breakfast, Lunch, Evening Snacks, and Dinner meal planning with automatic calorie and macronutrient tracking.
- Detect consecutive skipped meals (default threshold: **3**, configurable) and recommend recovery foods.
- Deliver personalized general wellness guidance, hydration tracking, analytics charts, and downloadable reports.
- Offer an accessible, modern user interface with **Light Mode / Dark Mode** support across desktop, tablet, and mobile devices.

---

## 2. System Architecture

The application follows a clean three-tier client–server architecture:

```mermaid
flowchart LR
    U["User Browser (Desktop / Tablet / Mobile)"]
    FE["React.js Frontend (Vite, React Router, Recharts)"]
    BE["Node.js + Express.js REST API (JWT, Validation, Helmet)"]
    DB["MySQL / MariaDB Database (10 Normalized Tables)"]

    U --> FE
    FE -- "HTTPS/HTTP JSON (/api/*)" --> BE
    BE -- "Parameterized SQL (mysql2)" --> DB
```

### Key Architectural Decisions
- **Separation of Concerns:** `frontend/`, `backend/`, and `database/` are organized into independent directories.
- **Automatic Data Synchronization:** Whenever meal entries or daily routine slots change, `backend/src/services/syncService.js` automatically recalculates and upserts the day's summary in `calorie_tracking`.
- **Preserved Legacy Code:** Original `final_food.cpp` and `README.md` remain untouched in the repository root.
- **Zero Hardcoded Metrics:** All dashboard KPIs, trends, meal breakdowns, routine streaks, and reports are fetched dynamically from MySQL.

---

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, JavaScript (ES2022+), HTML5, CSS3 (custom design tokens + dark theme), Vite 6 |
| **Routing & UI** | React Router v7, Recharts (Area, Bar, Line, Pie charts), Lucide React icons |
| **Backend** | Node.js, Express.js 4, RESTful JSON APIs |
| **Security & Middleware** | `bcryptjs`, `jsonwebtoken` (JWT), `helmet`, `cors`, `express-rate-limit`, `express-validator` |
| **Database** | MySQL 8.0+ / MariaDB 10.4+ via `mysql2/promise` connection pool |
| **Legacy Core Preserved** | C++ (`final_food.cpp`) |

---

## 4. Directory Structure

```text
HealthCare-Manager/
├── final_food.cpp                     # Original C++ console program (untouched)
├── README.md                          # Original README (untouched)
├── PROJECT_DOCUMENTATION.md           # Full project documentation (this file)
├── .gitignore                         # Ignores .env, node_modules, dist, logs
├── database/
│   ├── schema.sql                     # Normalized 10-table MySQL DDL
│   └── seed.sql                       # 59 original foods + 14-slot schedule seed
├── backend/
│   ├── .env.example                   # Environment configuration template
│   ├── package.json
│   └── src/
│       ├── server.js                  # Express app, middleware & route mounting
│       ├── config/
│       │   ├── constants.js           # Preserved food list, schedule, multipliers
│       │   ├── db.js                  # mysql2/promise connection pool
│       │   └── initDb.js              # Safe idempotent DB schema & seed runner
│       ├── middleware/
│       │   ├── auth.js                # JWT sign/verify middleware
│       │   ├── validate.js            # express-validator error formatter
│       │   └── errorHandler.js        # Centralized JSON error handling
│       ├── services/
│       │   └── syncService.js         # Daily routine seeding & calorie tracking sync
│       ├── utils/
│       │   ├── calculations.js        # BMI, BMR, TDEE, water goal, skip detection
│       │   └── csv.js                 # Formula-injection-safe CSV serializer
│       ├── routes/
│       │   ├── auth.js
│       │   ├── profile.js
│       │   ├── dashboard.js
│       │   ├── calculator.js
│       │   ├── foods.js
│       │   ├── meals.js
│       │   ├── routines.js
│       │   ├── water.js
│       │   ├── recommendations.js
│       │   └── reports.js
│       └── tests/
│           └── calculations.test.js   # Unit tests for C++ formula & data parity
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js                 # Dev server proxy (/api → localhost:5000)
    └── src/
        ├── main.jsx
        ├── App.jsx                    # Route definitions & providers
        ├── index.css                  # Light & Dark mode design system + responsive CSS
        ├── api/
        │   └── client.js              # Fetch wrapper, JWT injection, file downloads
        ├── context/
        │   ├── AuthContext.jsx        # Session state, login/register/logout
        │   ├── ThemeContext.jsx       # Light/Dark mode state (localStorage persisted)
        │   └── ToastContext.jsx       # Global toast notifications
        ├── components/
        │   ├── Layout.jsx             # Sidebar, topbar, mobile bottom nav
        │   ├── ProtectedRoute.jsx     # Auth guard for private routes
        │   ├── ThemeToggle.jsx        # Sliding Light/Dark on/off switch
        │   ├── StatCard.jsx           # Reusable KPI card with progress bar
        │   ├── ConfirmModal.jsx       # Accessible delete/reset confirmation modal
        │   └── LoadingSpinner.jsx     # Loading indicator
        └── pages/
            ├── LandingPage.jsx
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── DashboardPage.jsx
            ├── CalculatorPage.jsx
            ├── FoodsPage.jsx
            ├── MealPlannerPage.jsx
            ├── CalorieTrackerPage.jsx
            ├── RoutinePage.jsx
            ├── RecommendationsPage.jsx
            ├── ReportsPage.jsx
            └── ProfilePage.jsx
```

---

## 5. Application Modules

### 5.1 Authentication & Onboarding (`LandingPage`, `LoginPage`, `RegisterPage`)
- Clean public landing page with quick links to sign in or get started.
- Registration collects name, email, password, age, gender, height, weight, activity level, and goal — displaying a **live BMI / BMR / Daily Goal preview** and password strength meter while typing.
- Passwords hashed with `bcryptjs` (cost factor 12); sessions protected via signed JWT tokens.
- Protected route wrapper redirects unauthenticated visitors to `/login`.

### 5.2 Health Dashboard (`DashboardPage`)
- Personalized greeting, date selector, and **circular calorie progress ring**.
- **Next Scheduled Meal** quick-action strip with one-click **Mark Done** (auto-logs to Meal Planner) or **Skip**.
- Live KPI cards: Calories Consumed, Remaining Target (or Exceeded amount), BMI Overview + BMR, Daily Meal Progress.
- Interactive 7-day calorie trend (AreaChart), today's meal breakdown (BarChart), water intake tracker (`-250 ml`, `+1 Glass`, `+500 ml`), macro bars (Protein / Carbs / Fat), quick action buttons, and recent meals.
- Automatic skipped-meal warning banner when the consecutive threshold is reached.

### 5.3 BMI & BMR Calculator (`CalculatorPage`)
- Inputs: age (10–100), gender (M/F), height (50–250 cm), weight (20–250 kg), activity level, and target goal.
- Displays BMI, WHO category with color-coded visual spectrum gauge, BMR, TDEE, recommended daily calorie and water targets, and comparison delta vs the previous saved entry.
- Optional toggle to update profile goals immediately.
- Full MySQL-persisted calculation history table with delete confirmation.

### 5.4 Food Database (`FoodsPage`)
- Pre-seeded with all **59 original food items** from `final_food.cpp` with exact calorie counts and estimated protein, carbohydrates, fat, category, and serving sizes.
- **Card Grid View / Table View** toggle.
- Live search, category filter, source filter (`Standard` / `Custom`), and Clear Filters button.
- Full CRUD (Add, Edit, Delete with confirmation modal) — protects items referenced by the default schedule from accidental deletion.
- One-click **Log Meal** button directly from any food card or table row.

### 5.5 Daily Meal Planner (`MealPlannerPage`)
- Organized into 4 sections: **Breakfast**, **Lunch**, **Evening Snacks**, and **Dinner**, each with suggested calorie share and progress bar.
- **Searchable visual food picker** inside the Add modal with category filter, **`−` / `+` quantity stepper**, preset chips (`0.5×`, `1×`, `1.5×`, `2×`), and live calorie/macro preview.
- Edit quantity, status (`completed` / `pending` / `skipped`), or notes, and delete entries with confirmation.
- Totals automatically sync to Dashboard, Calorie Tracker, and Reports.

### 5.6 Calorie Tracker (`CalorieTrackerPage`)
- Displays daily calorie goal, calories consumed, and remaining/exceeded calories.
- Interactive meal-wise Pie Chart and Bar Chart for the selected date.
- Toggleable **Weekly (7-day)** and **Monthly (30-day)** Line Chart comparing consumed calories against target goals.

### 5.7 Daily Routine Manager (`RoutinePage`)
- Loads the original **14-slot hourly schedule** (`8 AM` to `8 PM`) grouped into Breakfast, Lunch, Evening Snacks, and Dinner timelines.
- Status filter chips (`All`, `Pending`, `Completed`, `Skipped`), per-slot reminder bell toggles, and **Done / Skip / Undo** actions.
- Live **Skip Streak Meter** (e.g., `2 / 3`) and configurable alert threshold (1–10 consecutive skips).
- Triggers recovery food suggestions (`Milk`, `Fruits`, `Tea`, `Lunch`, `Eggs`) when the threshold is reached.
- Reset Day button with confirmation dialog.

### 5.8 Diet Recommendations (`RecommendationsPage`)
- Personalized daily calorie target, hydration goal, macro split, balanced meal suggestions drawn from the database, top recommended foods, and healthy eating tips based on BMI category, activity level, and goal.
- Clearly labeled as **general wellness guidance, not a medical diagnosis**.

### 5.9 Health Reports & Analytics (`ReportsPage`)
- Switchable **Daily**, **Weekly**, and **Monthly** report periods with date anchor.
- KPIs for total calories, average calories (active days), average BMI, and meals completed/skipped.
- Calorie intake trend bar chart, BMI & weight history line chart, and meal consumption history table.
- **Save Snapshot** (stores report summary in `health_reports`), **Download CSV**, **Download JSON**, and **Print / Save as PDF** (`@media print` styling).

### 5.10 Profile & Settings (`ProfilePage`)
- Profile photo upload/removal (PNG/JPEG/WEBP, validated server-side as safe base64 data URLs under 1.5 MB).
- Update name, age, gender, height, weight, activity level, wellness goal, daily calorie/water goals, and skipped-meal alert threshold.
- Option to auto-recalculate calorie & water goals from BMR/TDEE on save.
- Notification preference toggles (meal reminders, skipped-meal alerts, weekly summaries).
- Change password form with show/hide toggle and Appearance switch for Dark Mode.

### 5.11 Dark Mode & Responsive UX
- Sliding **Light / Dark on/off switch** (`ThemeToggle.jsx`) available in the top bar, sidebar footer, landing header, login/register pages, and profile settings.
- Persists user choice in `localStorage` (`vitalroute_theme`) and respects system preference on initial load.
- Full responsive layout: sidebar collapses to slide-out drawer on tablet/mobile, with a thumb-friendly **mobile bottom navigation bar** on phone screens (`< 640px`).
- Accessible modals (`Escape` key and click-outside dismissal) and non-blocking toast notifications.

---

## 6. Database Schema (MySQL / MariaDB)

Database name: `healthcare_manager` (defined in [schema.sql](file:///e:/Healthcare/HealthCare-Manager/database/schema.sql)).

```mermaid
erDiagram
    users ||--|| user_profiles : "has"
    users ||--o{ food_items : "creates custom"
    users ||--o{ meal_records : "logs"
    users ||--o{ daily_routines : "tracks"
    users ||--o{ bmi_history : "records"
    users ||--o{ calorie_tracking : "summarizes"
    users ||--o{ water_logs : "hydrates"
    users ||--o{ health_reports : "saves"
    food_items ||--o{ meal_templates : "scheduled in"
    food_items ||--o{ meal_records : "referenced by"
    food_items ||--o{ daily_routines : "planned in"
```

| Table | Purpose | Key Constraints / Relationships |
| --- | --- | --- |
| `users` | Account authentication | PK `id`, UNIQUE `email`, `password_hash` |
| `user_profiles` | Biometrics, goals & preferences | PK & FK `user_id → users.id` (`CASCADE`) |
| `food_items` | 59 standard foods + custom foods | PK `id`, FK `created_by → users.id` (`SET NULL`), UNIQUE `(name, created_by)` |
| `meal_templates` | Default 14-slot daily schedule | PK `id`, UNIQUE `time_label`, FK `food_item_id → food_items.id` |
| `meal_records` | Logged meal entries | PK `id`, FK `user_id → users.id`, FK `food_item_id → food_items.id` |
| `daily_routines` | Per-day hourly status & reminders | PK `id`, UNIQUE `(user_id, routine_date, slot_time)` |
| `bmi_history` | Saved BMI, BMR & TDEE entries | PK `id`, FK `user_id → users.id` |
| `calorie_tracking` | Auto-synced daily totals & skip flag | PK `id`, UNIQUE `(user_id, track_date)` |
| `water_logs` | Daily water intake (ml & glasses) | PK `id`, UNIQUE `(user_id, log_date)` |
| `health_reports` | Saved report snapshots | PK `id`, FK `user_id → users.id` |

---

## 7. REST API Reference

Base URL: `http://localhost:5000/api`  
Protected endpoints require header: `Authorization: Bearer <JWT_TOKEN>`

| Group | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| **System** | `GET` | `/health` | No | Server & MySQL connectivity check |
| **Auth** | `POST` | `/auth/register` | No | Register user, create profile & initial BMI history |
| | `POST` | `/auth/login` | No | Authenticate and issue JWT |
| | `GET` | `/auth/me` | Yes | Return current user + computed BMI/BMR/TDEE |
| | `POST` | `/auth/logout` | Yes | Acknowledge client logout |
| | `POST` | `/auth/change-password` | Yes | Verify current password & store new bcrypt hash |
| **Profile** | `GET` | `/profile` | Yes | Fetch user profile bundle |
| | `PUT` | `/profile` | Yes | Update biometrics, goals, skip rule & notification prefs |
| | `PUT` | `/profile/photo` | Yes | Upload or remove validated profile photo |
| **Dashboard** | `GET` | `/dashboard?date=YYYY-MM-DD` | Yes | Aggregated KPIs, 7-day trend, meal breakdown, water & routine |
| **Calculator** | `POST` | `/calculator/calculate` | Yes | Compute BMI/BMR/TDEE & save to `bmi_history` |
| | `GET` | `/calculator/history?limit=N` | Yes | List saved calculation records |
| | `DELETE` | `/calculator/history/:id` | Yes | Delete a calculation history entry |
| **Foods** | `GET` | `/foods?search=&category=&origin=` | Yes | Search & filter foods |
| | `POST` | `/foods` | Yes | Create custom food item |
| | `PUT` | `/foods/:id` | Yes | Edit food item |
| | `DELETE` | `/foods/:id` | Yes | Delete food (protects default schedule items) |
| **Meals** | `GET` | `/meals?date=YYYY-MM-DD` | Yes | Grouped meals & synced daily summary |
| | `POST` | `/meals` | Yes | Add meal entry & sync `calorie_tracking` |
| | `PUT` | `/meals/:id` | Yes | Update quantity, status, or notes |
| | `DELETE` | `/meals/:id` | Yes | Remove meal entry & re-sync totals |
| **Routines** | `GET` | `/routines?date=YYYY-MM-DD` | Yes | 14-slot routine, skip analysis & recovery foods |
| | `PUT` | `/routines/:id` | Yes | Mark completed/skipped/pending, toggle reminder, optional auto-log |
| | `POST` | `/routines/reset-date` | Yes | Reset slots for a date to default schedule |
| | `PUT` | `/routines/settings/rule` | Yes | Update consecutive skipped-meal alert threshold (1–10) |
| **Water** | `GET` | `/water?date=YYYY-MM-DD` | Yes | Get water intake & goal for date |
| | `PUT` | `/water` | Yes | Increment (`deltaMl`) or set (`amountMl` / `goalMl`) |
| **Guidance** | `GET` | `/recommendations` | Yes | Personalized wellness guidance & disclaimer |
| **Reports** | `GET` | `/reports/summary?period=&date=&save=` | Yes | Daily/weekly/monthly analytics & optional snapshot save |
| | `GET` | `/reports/export?period=&format=csv\|json&date=` | Yes | Download CSV or JSON report |

---

## 8. Core Formulas & Business Rules

Implemented in [calculations.js](file:///e:/Healthcare/HealthCare-Manager/backend/src/utils/calculations.js) with exact parity to `final_food.cpp`:

1. **BMR (Mifflin-St Jeor Equation):**
   - Male: `10 × weight_kg + 6.25 × height_cm − 5 × age + 5`
   - Female: `10 × weight_kg + 6.25 × height_cm − 5 × age − 161`
2. **BMI (WHO Classification):**
   - `BMI = weight_kg / (height_cm / 100)²`
   - `< 18.5`: Underweight · `18.5 – 24.9`: Normal Weight · `25.0 – 29.9`: Overweight · `≥ 30.0`: Obese
3. **TDEE (Total Daily Energy Expenditure):**
   - `TDEE = BMR × activity_multiplier`
   - Multipliers: Sedentary `1.2`, Lightly Active `1.375`, Moderately Active `1.55`, Very Active `1.725`, Extra Active `1.9`
4. **Daily Calorie Target:**
   - Weight Loss: `max(1200, TDEE − 400)` · Maintain: `TDEE` (or `+200` if Underweight) · Healthy Gain: `TDEE + 350`
5. **Daily Water Target:**
   - `round_to_250(weight_kg × 35 + activity_bonus)` (`+250 ml` moderate, `+500 ml` active/very active)
6. **Consecutive Skipped-Meal Warning Rule:**
   - Scans scheduled slots in chronological order; tracks current consecutive `skipped` streak.
   - Resets streak on `completed` or `pending` entries.
   - When `maxStreak >= threshold` (default `3`, configurable `1–10`), triggers warning alert and returns the 5 recovery foods (`Milk`, `Fruits`, `Tea`, `Lunch`, `Eggs`).

---

## 9. Security & Reliability Features

- **Password Security:** Salted `bcryptjs` hashing (12 rounds); hashes are never returned in API responses.
- **Authentication:** JWT Bearer tokens with expiry and `401` auto-logout handling on the frontend.
- **SQL Injection Protection:** 100% parameterized queries via `mysql2/promise`.
- **Input Validation:** Strict `express-validator` schemas on every write route with clear `400` error messages.
- **HTTP Hardening:** `helmet`, configured CORS origin, and `express-rate-limit` (stricter limit on `/auth/login` and `/auth/register`).
- **CSV Injection Protection:** Leading `=`, `+`, `-`, `@`, `\t`, `\r` characters escaped with `'` during CSV export.
- **Upload Validation:** Profile photos restricted to PNG/JPEG/WEBP data URLs under 1.5 MB.
- **Secrets Isolation:** Database credentials and JWT secrets live strictly in `backend/.env` (excluded via `.gitignore`).
- **Error Resilience:** Centralized JSON error handler returning clean HTTP `503` if MySQL is unreachable, plus `unhandledRejection` safety guard.

---

## 10. Local Installation & Execution (Windows PowerShell)

### Prerequisites
- Node.js 18+
- MySQL 8.0+ / MariaDB 10.4+ (e.g., XAMPP MySQL on port `3306`)

### Setup & Run
1. Start **MySQL** (in XAMPP Control Panel or as a Windows service).
2. Review [backend/.env](file:///e:/Healthcare/HealthCare-Manager/backend/.env) and confirm `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
3. Install dependencies & initialize database (first time):
   ```powershell
   cd e:\Healthcare\HealthCare-Manager\backend
   npm.cmd install
   npm.cmd run db:init
   ```
4. Start Backend (Terminal 1):
   ```powershell
   cd e:\Healthcare\HealthCare-Manager\backend
   npm.cmd start
   ```
5. Start Frontend (Terminal 2):
   ```powershell
   cd e:\Healthcare\HealthCare-Manager\frontend
   npm.cmd install
   npm.cmd run dev
   ```
6. Open **http://localhost:5173** in your browser. Verify backend status anytime at **http://localhost:5000/api/health**.

*(Note: Use `npm.cmd` in Windows PowerShell if execution policy blocks `npm.ps1`.)*

---

## 11. Testing & Verification Summary

- **Unit Tests** (`backend/src/tests/calculations.test.js`): Passed — verifies BMR formula accuracy (`1688.75` M / `1279` F), BMI & categories, TDEE, exact preservation of all 59 foods / 14 schedule slots / 13 fixed tracking times, 3-skip warning logic, and CSV neutralization.
- **Syntax Checks:** All backend JS files passed `node --check`.
- **Live End-to-End API Tests (against running MariaDB):** 11/11 modules passed (health check, register/JWT, 59 foods loaded, food CRUD, BMI/BMR calculation, meal planner + auto calorie sync, routine 14 slots + 3-skip alert with 5 recovery foods, water intake, dashboard aggregates, recommendations disclaimer, reports snapshot & CSV export).
- **Frontend Production Build:** `npm.cmd run build` succeeded cleanly (`2037 modules transformed`, zero errors).
- **Legacy Preservation:** Confirmed `final_food.cpp` and `README.md` are unmodified.

---

## 12. Disclaimer & Future Scope

### General Wellness Disclaimer
All BMI/BMR calculations, calorie targets, and diet recommendations generated by this application are intended solely for **general wellness and educational purposes** and do **not** constitute medical diagnosis, clinical advice, or treatment.

### Possible Future Enhancements
- Email/SMS/push notifications for upcoming meal reminders.
- Barcode scanning or external nutrition API lookup for packaged foods.
- Role-based nutritionist/coach view for reviewing client progress.
- Multi-language support and progressive web app (PWA) offline caching.
- Automated weekly PDF report generation on the backend.
