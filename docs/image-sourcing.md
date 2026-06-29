# Destination Image Sourcing

TripNest AI needs destination photos for login screens, dashboards, trip cards, destination recommendations, and AI itinerary results.

## Recommended Approach

Use a staged approach so development can begin immediately while keeping the production version flexible.

## Stage 1: Development Placeholders

Use curated placeholder images from public image platforms such as Unsplash or Pexels while building the interface.

Best for:
- Login background
- Dashboard recommendation card
- Sample trip cards
- Demo data

Advantages:
- Fast to implement
- Visually polished
- Good for prototypes and presentations

Limitations:
- Images may not always match the exact destination
- Attribution or API rules may apply
- Hotlinking should not be treated as the final production solution

## Stage 2: Destination Search API

When users create or search for destinations, fetch images dynamically from an image API.

Good options:
- Unsplash API for high-quality travel photography
- Pexels API for free stock-style destination images
- Pixabay API for broad free image coverage

Suggested flow:
1. User enters a destination, such as `Paris` or `Diani Beach`.
2. Backend sends a search request to the selected image API.
3. System stores the selected `imageUrl`, photographer credit, and source link with the trip or destination.
4. Frontend displays the stored image instead of searching every page load.

## Stage 3: Location-Based Production Images

For more accurate destination photos, use Google Places Photos through the Google Maps Platform.

Best for:
- Real destination search
- Attractions
- Hotels
- Restaurants
- Location-aware itinerary items

Advantages:
- More accurate location matching
- Works well with Google Maps and Places data
- Useful for itinerary activities, not only trip cards

Limitations:
- Requires API keys and billing setup
- Must follow Google attribution and usage rules
- More complex than stock image search

## Project Recommendation

For Sprint 1 and Sprint 2, use curated static Unsplash/Pexels images and store an optional `imageUrl` field on trips later.

For later sprints, when destination search and AI itinerary generation are added, introduce an image service in the backend that can fetch and cache destination photos.

Recommended future data fields:

```js
{
  imageUrl: String,
  imageAlt: String,
  imageSource: String,
  imageCredit: String
}
```

This keeps the UI attractive during early development while leaving room for accurate, API-powered destination images later.
