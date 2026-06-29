# Sprint 2: Group Trip Collaboration and Preferences

## Sprint Goal

Add the first collaboration features: trip invitations, trip membership, preference collection, and the foundation for AI itinerary generation.

By the end of Sprint 2, a user should be able to invite members to a trip, members should be able to join, and each member should be able to submit travel preferences.

## Scope

- Generate unique trip invite codes or links.
- Allow users to join a trip using an invite code or link.
- Add trip member management.
- Add preference submission.
- Store preferences for each trip member.
- Prepare backend structure for AI itinerary generation.
- Build a basic trip dashboard with sections for overview, members, preferences, and itinerary.

## User Stories

### US-05: Generate Trip Invitation

As a trip creator, I want to generate an invitation link so that other travelers can join my trip.

Acceptance criteria:
- Each trip has a unique invite code.
- Trip dashboard displays the invite code or invite link.
- User can copy the invite link.
- Invite code is stored with the trip.

### US-06: Join Trip

As a trip member, I want to join a trip using an invitation link or code so that I can participate in planning.

Acceptance criteria:
- Logged-in user can enter or open a valid invite code.
- System adds the user as a trip member.
- System prevents duplicate membership.
- Invalid invite codes return a clear error message.

### US-07: Submit Preferences

As a trip member, I want to submit my travel preferences so that the itinerary can reflect group interests.

Acceptance criteria:
- Member can select activity types, accommodation type, cuisine preferences, and transport mode.
- Member can add special requests.
- Preferences are saved against the trip and member.
- Trip dashboard shows whether each member has submitted preferences.

### US-08: View Trip Dashboard

As a trip member, I want to view trip details and member status so that I can follow planning progress.

Acceptance criteria:
- Trip dashboard displays trip name, destination, dates, budget, and creator.
- Dashboard displays member list.
- Dashboard displays preference submission status.
- Dashboard includes navigation to preferences and future itinerary sections.

## Technical Tasks

- Add TripMember model.
- Add Preference model.
- Update Trip model with invite code.
- Create invite code generation utility.
- Add trip membership routes:
  - `POST /api/trips/:id/invite`
  - `POST /api/trips/join`
  - `GET /api/trips/:id/members`
- Add preference routes:
  - `POST /api/trips/:id/preferences`
  - `GET /api/trips/:id/preferences`
- Build trip dashboard page.
- Build invite link display and copy button.
- Build join trip page or form.
- Build preference form.
- Add access control so only trip members can view trip details.
- Create placeholder AI itinerary route:
  - `POST /api/trips/:id/itinerary/generate`

## Deliverables

- Trip invitation code or link feature.
- Join trip feature.
- Trip member management.
- Preference collection form.
- Trip dashboard with member and preference status.
- Backend structure ready for AI itinerary generation.

## Definition of Done

- A trip creator can invite other users.
- A user can join a trip using a valid invite code.
- Duplicate trip membership is prevented.
- Trip members can submit preferences.
- Preferences are stored in MongoDB.
- Trip dashboard shows member and preference progress.
- Only trip members can access trip details.
