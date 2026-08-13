# TripNest AI

TripNest AI is a collaborative travel-planning platform. Users can create verified trips, generate AI day-by-day itineraries, invite companions, track group expenses, simplify debts, save destination ideas, and manage their account preferences from one workspace.

## What the platform does

- Account registration with email OTP verification and optional Google sign-in
- Guided account setup: personal details, travel preferences, documents, and profile photo upload/crop
- Multiple visual themes, including Light, Dark, Ocean, Sunset, Safari, Alpine, Lagoon, and Jungle
- Global preferences for language, currency, time zone, notifications, privacy, and password security
- Country-led trip creation with verified city/town suggestions
- Date validation and trip lifecycle controls: planning, active, completed, and cancelled
- AI itinerary generation in the background, so it can continue after leaving the page
- Per-day, activity-aware itinerary images searched with the destination and country
- Itinerary approval, member voting, start/complete controls, and a fixed trip summary while browsing a plan
- Shareable invite links and QR codes, plus member invitations
- Shared expenses with equal or selected-member splits, simplified balances, and settlement requests/approval
- In-app notifications for invitations, trip events, settlement requests, and completed itinerary generation
- Saved place suggestions based on user interests and TripNest community destinations
- Dashboard analytics with selectable 30-, 60-, and 90-day views (default: two months)
- Dedicated Trip Report page for travel, budget, category, and spending insights
- Admin control centre for platform analytics, users, reports, activity logs, and settings

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Recharts, Lucide, React Easy Crop |
| Backend | Node.js, Express, MongoDB, Mongoose |
| Authentication | JWT, bcrypt, Google Identity Services |
| AI | OpenRouter, OpenAI, or Google Gemini (selected by environment variable) |
| Images | Unsplash Search API, with an Unsplash Source fallback |
| Email | Resend API, Brevo API, or SMTP through Nodemailer |
| Deployment | Firebase Hosting frontend, Render backend, MongoDB Atlas database |

## Project layout

```text
client/                  React application
server/                  Express API
  src/controllers/       API behaviour
  src/models/            MongoDB models
  src/services/          AI, email, images, notifications, currency
docs/                    Project notes
```

## Local setup

### 1. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure environment files

Create `server/.env` and `client/.env` from the tracked example files. Never commit real credentials.

```bash
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

### 3. Start the app

```bash
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
npm run dev
```

Frontend: `http://localhost:5173`

API: `http://localhost:5000/api`

## Environment variables

### Server (`server/.env`)

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/tripnest-ai
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com

ADMIN_EMAIL=admin@tripnest.ai
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-with-a-strong-temporary-password

EXCHANGE_RATE_API_URL=https://api.exchangerate.host/convert?from={base}&to={target}

# Email: choose Resend, Brevo, or SMTP.
EMAIL_PROVIDER=resend
RESEND_API_KEY=
BREVO_API_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="TripNest AI <no-reply@your-verified-domain.com>"

# AI: openrouter (default), openai, or gemini
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openrouter/free
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash-lite

UNSPLASH_ACCESS_KEY=
```

### Client (`client/.env`)

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

## Email delivery

Email is used for account OTPs, password resets, and trip invitations.

- **Resend:** convenient HTTP email delivery for Render. Its test sender can only email the account owner until a domain is verified.
- **Brevo:** supports an individual verified sender address, which can be useful for academic demos.
- **SMTP:** supported, but some cloud hosts restrict SMTP ports.

For a real deployment, verify a sending domain or sender address and set `EMAIL_FROM` to it. An email provider accepting a request does not always mean Gmail has delivered it; check provider event logs for deferrals or rate limits.

## Google sign-in

Configure the same client ID in both `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID`.

In Google Cloud Console, add each frontend address under **Authorized JavaScript origins**, for example:

```text
http://localhost:5173
https://your-firebase-site.web.app
https://your-firebase-site.firebaseapp.com
```

An `Error 400: origin_mismatch` means the exact site origin currently shown in the browser has not been added there.

## AI itineraries and images

`POST /api/trips/:id/itinerary` starts a background generation job. The trip records a status of `generating`, `completed`, or `failed`; users can leave the page and return later. On completion, TripNest creates an in-app notification.

Each itinerary contains a day-by-day plan, activities, places, food suggestions, budget guidance, transport notes, and travel tips. Day images are searched using each day’s location, country, and activity theme—for example, a Kingston cultural day searches for Jamaican cultural heritage rather than a generic city image.

## Trips, expenses, and reports

Trips use this lifecycle:

```text
Planning → Active → Completed
     └────────────→ Cancelled
```

- Members may only join while a trip is in planning.
- Starting requires an approved itinerary and prevents overlapping active trips.
- Cancelling preserves the trip, itinerary, expenses, and history; it moves the trip to the Cancelled tab.
- Expenses are split among all joined members or selected members.
- The payer becomes the creditor. Balances are simplified across the group.
- Debtors can request settlement by M-Pesa, cash, bank transfer, or other method; the person owed accepts or declines it.

## Admin setup

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment.
2. Start the API so it seeds the admin authorization credential.
3. Open `/admin/create` and use the seeded credentials to create a normal administrator account.
4. Sign in at `/admin/login`.

The seeded credentials are only for authorizing admin-account creation and should not be treated as a standard user login.

## Deployment: Firebase + Render

### Firebase Hosting (frontend)

Set the production client variable during build/deploy:

```env
VITE_API_URL=https://your-render-service.onrender.com/api
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

Build command:

```bash
cd client
npm ci
npm run build
```

### Render (backend)

Configure the server variables from the Server section above. Important production values:

```env
CLIENT_URL=https://your-firebase-site.web.app
MONGODB_URI=your-production-mongodb-uri
JWT_SECRET=a-long-random-secret
```

Build command: `npm ci`

Start command: `npm start`

After both sites are deployed, ensure the Firebase URL is present in:

1. Render `CLIENT_URL` / CORS configuration.
2. Google OAuth Authorized JavaScript origins.
3. The frontend `VITE_API_URL` build variable.

## Checks

```bash
# Frontend production build
cd client
npm run build

# Frontend tests
npm test

# Backend tests
cd ../server
npm test
```

## Security notes

- Keep `.env` files out of Git.
- Use a strong `JWT_SECRET` and separate credentials for production.
- Do not expose AI, email, MongoDB, or OAuth secrets in frontend code.
- Verify your email sender before inviting real users.
