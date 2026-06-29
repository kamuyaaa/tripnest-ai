# Sprint 1: Project Foundation and User Management

## Sprint Goal

Set up the project structure, development environment, authentication flow, database connection, and first version of user and trip management.

By the end of Sprint 1, a user should be able to register, log in, view a dashboard, and create a basic trip.

## Scope

- Initialize repository structure.
- Set up React frontend.
- Set up Node.js and Express backend.
- Connect backend to MongoDB Atlas.
- Create user registration and login.
- Create protected routes.
- Create basic dashboard layout.
- Create trip creation feature.

## User Stories

### US-01: User Registration

As a new traveler, I want to create an account so that I can access the TripNest AI platform.

Acceptance criteria:
- User can enter full name, email, and password.
- System validates required fields.
- System prevents duplicate email registration.
- Password is stored securely using hashing.
- Successful registration returns a user account and authentication token.

### US-02: User Login

As a registered traveler, I want to log in so that I can access my trips.

Acceptance criteria:
- User can log in using email and password.
- Invalid credentials return a clear error message.
- Successful login returns an authentication token.
- User remains authenticated while using protected pages.

### US-03: Dashboard View

As an authenticated traveler, I want to see my dashboard so that I can access my trips.

Acceptance criteria:
- Dashboard is only available to logged-in users.
- Dashboard displays a welcome message.
- Dashboard includes a button or link to create a trip.
- Dashboard shows an empty state when the user has no trips.

### US-04: Create Trip

As a trip creator, I want to create a trip so that I can start planning with my group.

Acceptance criteria:
- User can enter trip name, destination, start date, end date, budget, and group size.
- System validates required fields.
- Trip is saved in the database.
- Created trip is linked to the logged-in user as creator.
- Created trip appears on the dashboard.

## Technical Tasks

- Create repository folders: `client`, `server`, and `docs`.
- Add root setup documentation.
- Add `.gitignore`.
- Set up React app in `client`.
- Set up Express app in `server`.
- Configure environment variables.
- Add MongoDB connection.
- Create User model.
- Create Trip model.
- Create authentication middleware.
- Create auth routes:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
- Create trip routes:
  - `POST /api/trips`
  - `GET /api/trips`
  - `GET /api/trips/:id`
- Build frontend pages:
  - Register
  - Login
  - Dashboard
  - Create Trip
- Test API endpoints using Postman or Thunder Client.

## Deliverables

- Working GitHub repository.
- React frontend scaffold.
- Express backend scaffold.
- MongoDB connection.
- User registration and login.
- Protected dashboard.
- Basic trip creation.

## Definition of Done

- Code is committed to GitHub.
- Backend starts without errors.
- Frontend starts without errors.
- User can register and log in.
- Authenticated user can create a trip.
- Created trip is stored in MongoDB.
- README includes setup instructions.
