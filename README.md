# TripNest AI

TripNest AI is an AI-powered travel planning and group expense-sharing web application. The system helps travelers create trips, invite group members, collect preferences, generate personalized itineraries, track shared expenses, and simplify debt settlement.

## Project Purpose

Travelers often use separate tools for itinerary planning, group coordination, and expense splitting. TripNest AI brings these workflows into one platform so that individual and group travelers can plan trips more efficiently and manage shared costs transparently.

## Core Features

- User registration and login
- Trip creation and group invitations
- Group member preference collection
- AI-powered itinerary generation
- Itinerary approval voting
- Shared expense recording
- Debt calculation and settlement tracking
- In-app and email notifications
- User reports and admin management

## Proposed Tech Stack

- Frontend: React.js
- Backend: Node.js and Express.js
- Database: MongoDB Atlas
- AI: OpenAI API
- Maps and location services: Google Maps API
- Deployment: Firebase Hosting, Render, or Railway

## Current Sprint 1 Scaffold

The repository now includes a starter full-stack scaffold:

- `client`: React and Vite frontend
- `server`: Node.js and Express backend
- `docs`: sprint planning and project notes

Implemented starter features:

- Register page
- Login page
- Protected dashboard route
- Create trip page
- JWT authentication API
- MongoDB User and Trip models
- Trip creation and trip listing API

## Local Setup

### Backend

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

Update `server/.env` with your MongoDB Atlas connection string and JWT secret.

### Frontend

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The frontend expects the API at `http://localhost:5000/api` by default.

## Sprint Planning

The project begins with two foundation sprints:

- [Sprint 1: Project Foundation and User Management](docs/sprints/sprint-1.md)
- [Sprint 2: Group Trip Collaboration and Preferences](docs/sprints/sprint-2.md)

Later sprints will cover AI itinerary generation, expense tracking, debt simplification, notifications, reports, testing, and deployment.

## Images

The starter UI uses curated travel photos as placeholders. For production, TripNest AI should fetch destination images from an image or location API and store image metadata with each trip or destination.

See [Destination Image Sourcing](docs/image-sourcing.md).
