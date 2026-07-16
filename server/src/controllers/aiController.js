import OpenAI from 'openai';
import { logActivity } from '../services/activityService.js';
import { getDestinationImage } from '../services/imageService.js';

export async function generateItinerary(req, res, next) {
  try {
    const { destination, startDate, endDate, budget, travelers, interests = [] } = req.body;

    if (!destination || !startDate || !endDate) {
      return res.status(400).json({ message: 'Destination, start date, and end date are required' });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ message: 'OpenAI API key is not configured' });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [
        {
          role: 'system',
          content: 'Create practical travel itineraries as strict JSON with days, restaurants, budget, travelTimes, and tips.',
        },
        {
          role: 'user',
          content: JSON.stringify({ destination, startDate, endDate, budget, travelers, interests }),
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'travel_itinerary',
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              summary: { type: 'string' },
              days: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    day: { type: 'number' },
                    title: { type: 'string' },
                    activities: { type: 'array', items: { type: 'string' } },
                    places: { type: 'array', items: { type: 'string' } },
                    restaurants: { type: 'array', items: { type: 'string' } },
                    estimatedTravelTimes: { type: 'array', items: { type: 'string' } },
                    budgetRecommendation: { type: 'string' },
                    tips: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['day', 'title', 'activities', 'places', 'restaurants', 'estimatedTravelTimes', 'budgetRecommendation', 'tips'],
                },
              },
              totalBudgetRecommendation: { type: 'string' },
              travelTips: { type: 'array', items: { type: 'string' } },
            },
            required: ['summary', 'days', 'totalBudgetRecommendation', 'travelTips'],
          },
        },
      },
    });

    const itinerary = JSON.parse(response.output_text);
    const image = await getDestinationImage(destination);
    await logActivity({ actor: req.user._id, type: 'ai_itinerary_generated', message: `Generated itinerary for ${destination}` });
    res.json({ itinerary, image });
  } catch (error) {
    next(error);
  }
}
