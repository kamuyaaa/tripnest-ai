import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';

const ITINERARY_SHAPE = `{
  "summary": "string",
  "days": [{
    "day": 1,
    "title": "string",
    "morningActivities": ["string"],
    "afternoonActivities": ["string"],
    "eveningActivities": ["string"],
    "activities": ["string"],
    "places": ["string"],
    "restaurants": ["string"],
    "estimatedTravelTimes": ["string"],
    "estimatedDailyBudget": "string",
    "budgetRecommendation": "string",
    "tips": ["string"]
  }],
  "totalBudgetRecommendation": "string",
  "travelTips": ["string"]
}`;

function createError(message, status = 502) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateTripDetails({ destination, startDate, endDate, budget, currency, travelers }) {
  if (!destination || !startDate || !endDate || budget === undefined || !currency || !travelers) {
    throw createError('Destination, travel dates, budget, and number of travelers are required.', 400);
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw createError('End date must be on or after the start date.', 400);
  }
}

function parseItinerary(content) {
  const raw = String(content || '').trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  let itinerary;
  try {
    itinerary = JSON.parse(raw);
  } catch (_error) {
    throw createError('The AI provider returned an invalid itinerary. Please try again.');
  }

  if (!itinerary || !Array.isArray(itinerary.days) || !itinerary.days.length) {
    throw createError('The AI provider returned an incomplete itinerary. Please try again.');
  }

  return itinerary;
}

function formatBudget(value, currency) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: currency === 'JPY' ? 0 : 2 }).format(Number(value));
}

function applyBudgetCurrency(itinerary, details) {
  return {
    ...itinerary,
    budgetCurrency: details.currency,
    totalBudgetRecommendation: `Keep the total trip within ${formatBudget(details.budget, details.currency)}.`,
  };
}

function itineraryPrompt(details) {
  return `Create a practical, destination-specific travel itinerary. Return only valid JSON matching this exact shape:\n${ITINERARY_SHAPE}\n\nRequirements:\n- Make one entry per calendar day from start date through end date.\n- Include distinct morning, afternoon, and evening activities for every day.\n- Give realistic restaurant recommendations and travel times for the destination.\n- The trip budget is exactly ${details.budget} ${details.currency}. This number is already in ${details.currency}; never convert it to the destination's currency.\n- Use ${details.currency} exclusively for every budget amount, including estimatedDailyBudget, budgetRecommendation, and totalBudgetRecommendation.\n- Keep the complete itinerary within the provided ${details.currency} budget.\n- Include concise safety, booking, weather, and transport tips where relevant.\n- activities should be a concise combined list of that day's highlights for backward-compatible clients.\n\nTrip details:\n${JSON.stringify(details)}`;
}

function providerError(provider, error) {
  const details = String(error?.message || '');
  const status = error?.status || error?.statusCode || (details.includes('429') ? 429 : 502);
  if (status === 401 || status === 403) return createError(`${provider} could not authenticate the configured API key. Check the backend environment variables.`, 503);
  if (status === 429 || /rate limit|quota|credits/i.test(details)) return createError(`${provider} is temporarily rate-limited. Please try again shortly.`, 429);
  return createError(`${provider} could not generate an itinerary right now. Please try again shortly.`, status >= 400 && status < 600 ? status : 502);
}

async function generateWithOpenAICompatibleProvider({ apiKey, baseURL, model, provider, details }) {
  if (!apiKey) throw createError(`${provider} API key is not configured.`, 503);
  const client = new OpenAI({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    ...(provider === 'OpenRouter' ? {
      defaultHeaders: {
        'HTTP-Referer': process.env.APP_URL || process.env.CLIENT_URL || 'http://localhost:5173',
        'X-OpenRouter-Title': 'TripNest AI',
      },
    } : {}),
  });

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.6,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a precise travel planner. Return JSON only; do not use Markdown.' },
        { role: 'user', content: itineraryPrompt(details) },
      ],
    });
    return parseItinerary(completion.choices?.[0]?.message?.content);
  } catch (error) {
    if (error?.status) throw providerError(provider, error);
    throw error;
  }
}

async function generateWithGemini(details) {
  if (!process.env.GEMINI_API_KEY) throw createError('Gemini API key is not configured.', 503);
  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
      contents: itineraryPrompt(details),
      config: { responseMimeType: 'application/json' },
    });
    return parseItinerary(response.text);
  } catch (error) {
    if (error?.status || error?.statusCode || /RESOURCE_EXHAUSTED|quota|credits/i.test(String(error?.message || ''))) throw providerError('Gemini', error);
    throw error;
  }
}

export async function generateItinerary(details) {
  validateTripDetails(details);
  const normalizedDetails = { ...details, currency: String(details.currency).toUpperCase(), interests: Array.isArray(details.interests) ? details.interests.filter(Boolean) : [] };
  const provider = String(process.env.AI_PROVIDER || 'openrouter').toLowerCase();

  if (provider === 'openrouter') {
    return applyBudgetCurrency(await generateWithOpenAICompatibleProvider({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: 'https://openrouter.ai/api/v1',
      model: process.env.OPENROUTER_MODEL || 'openrouter/free',
      provider: 'OpenRouter',
      details: normalizedDetails,
    }), normalizedDetails);
  }

  if (provider === 'openai') {
    return applyBudgetCurrency(await generateWithOpenAICompatibleProvider({
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      provider: 'OpenAI',
      details: normalizedDetails,
    }), normalizedDetails);
  }

  if (provider === 'gemini') return applyBudgetCurrency(await generateWithGemini(normalizedDetails), normalizedDetails);
  throw createError(`Unsupported AI_PROVIDER: ${provider}. Use openrouter, openai, or gemini.`, 500);
}
