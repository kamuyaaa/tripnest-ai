# TripNest AI

TripNest AI is a full-stack travel planning app for creating trips, inviting members, generating AI itineraries, sharing trips by link or QR code, managing shared expenses, and administering the platform securely.

## Features

- Email/password and Google authentication
- Profile management with local image upload and crop confirmation
- Trip creation with trip-level currency storage
- Shareable trip links and QR codes
- Email invitations and account emails
- AI itinerary generation with OpenAI
- Destination image lookup for AI-generated trips and trip media
- Multi-currency preferences, conversion, budgets, expenses, debts, and balances
- Splitwise-style expense splitting
- Secure admin creation using seeded admin authorization credentials
- Admin dashboard for users, reports, statistics, and activity monitoring
- Real-time-style dashboard analytics through polling

## Tech Stack

- Frontend: React, Vite, React Router, Recharts, Lucide icons
- Backend: Node.js, Express, MongoDB, Mongoose
- Auth: JWT, bcrypt password hashing
- AI: OpenAI API
- Images: Unsplash API when configured, Unsplash Source fallback in development
- Email: SMTP through Nodemailer
- Currency conversion: Exchange-rate API URL configured by environment variable, with fallback rates

## Project Structure

```text
client/   React frontend
server/   Express API
docs/     planning notes and image sourcing docs
```

## Environment Files

Local `.env` files have been added for development:

- `server/.env`
- `client/.env`

They are ignored by Git. Keep real secrets only in local `.env` files or your deployment provider’s environment variable settings.

Use the tracked examples as references:

- `server/.env.example`
- `client/.env.example`

## Server Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/tripnest-ai?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-production-secret
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com

ADMIN_EMAIL=admin@tripnest.ai
ADMIN_PASSWORD=replace-with-a-strong-seed-admin-password

EXCHANGE_RATE_API_URL=https://api.exchangerate.host/convert?from={base}&to={target}

SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey-or-username
SMTP_PASS=replace-with-email-service-secret
EMAIL_FROM="TripNest AI <no-reply@tripnest.ai>"

OPENAI_API_KEY=sk-proj-replace-with-your-openai-api-key
OPENAI_MODEL=gpt-4.1-mini
UNSPLASH_ACCESS_KEY=replace-with-unsplash-access-key
```

### Important Notes

- `MONGODB_URI`: Use MongoDB Atlas or a local MongoDB URI.
- `JWT_SECRET`: Use a long random string in production.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: These seed an admin authorization credential, not a normal admin login account.
- `OPENAI_API_KEY`: Required for AI itinerary generation.
- `UNSPLASH_ACCESS_KEY`: Optional but recommended. Without it, the app falls back to no-key Unsplash Source image URLs.
- `SMTP_*`: Required for real email delivery. If SMTP is not configured, email sending is skipped gracefully.
- `EXCHANGE_RATE_API_URL`: Must support `{base}` and `{target}` placeholders, or keep the default exchangerate.host URL.

## Client Environment Variables

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

## Local Development

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies:

```bash
cd client
npm install
```

Start the API:

```bash
cd server
npm run dev
```

Start the frontend:

```bash
cd client
npm run dev
```

Open the app at:

```text
http://localhost:5173
```

The API runs at:

```text
http://localhost:5000/api
```

## Admin Setup

1. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.
2. Start the server. The app seeds a hashed admin authorization credential in MongoDB.
3. Open:

```text
http://localhost:5173/admin/create
```

4. Enter the seeded admin email and password.
5. Create your personal administrator account.
6. Log in normally at:

```text
http://localhost:5173/admin/login
```

Seeded credentials are only used to authorize admin creation. They are not used as a normal admin login account. Admin creation events are logged for auditing.

## AI Itinerary and Destination Images

The AI endpoint is:

```text
POST /api/ai/itinerary
```

It returns:

- `itinerary`: day-by-day AI travel plan
- `image`: relevant destination image metadata

Image lookup behavior:

- If `UNSPLASH_ACCESS_KEY` is configured, the server uses the Unsplash Search API.
- If no Unsplash key is configured, the server returns a fallback Unsplash Source URL.

The trip media endpoint also uses the same image service:

```text
GET /api/trips/media/search?query=Nairobi
```

## Multi-Currency Support

Users can choose a default currency in Settings. Supported currencies are defined in:

- `client/src/utils/currency.js`
- `server/src/utils/currencies.js`

Currently included:

```text
USD, EUR, GBP, KES, CAD, AUD, JPY, CHF, ZAR, NGN, INR
```

Currency behavior:

- Trips store a fixed trip currency.
- Expenses can be entered in a member’s own currency.
- The server converts expense values into the trip currency for consistent balances.
- The API returns display amounts in the current user’s preferred currency.
- Budgets, expenses, balances, and debts are formatted in the selected currency.

## Email Setup

Use any SMTP-compatible provider, such as SendGrid, Mailgun, Resend SMTP, Gmail SMTP, or your hosting provider SMTP.

Required variables:

```env
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
```

Email is used for:

- Account verification
- Password reset
- Trip invitations
- Member joined notifications

## Production Checklist

- Set production `MONGODB_URI`.
- Set a strong `JWT_SECRET`.
- Set real `CLIENT_URL`.
- Set real SMTP credentials.
- Set `OPENAI_API_KEY`.
- Set `UNSPLASH_ACCESS_KEY`.
- Set secure seed admin credentials, then create a personal admin account.
- Store all production secrets in the hosting provider, not in Git.
- Run `npm audit --omit=dev` in both `client` and `server`.
- Run `npm run build` in `client`.
- Confirm server starts with `npm start`.

## Verification Commands

Frontend build:

```bash
cd client
npm run build
```

Frontend audit:

```bash
cd client
npm audit --omit=dev
```

Backend audit:

```bash
cd server
npm audit --omit=dev
```

Backend start:

```bash
cd server
npm start
```

## Deployment

Recommended deployment layout:

- Frontend: Vercel, Netlify, Firebase Hosting, or Render static site
- Backend: Render, Railway, Fly.io, or any Node.js host
- Database: MongoDB Atlas

Set `VITE_API_URL` in the frontend deployment to your production API URL:

```env
VITE_API_URL=https://your-api-domain.com/api
```

Set `CLIENT_URL` in the backend deployment to your production frontend URL:

```env
CLIENT_URL=https://your-frontend-domain.com
```

## Image Sourcing Notes

See [Destination Image Sourcing](docs/image-sourcing.md) for additional guidance.
