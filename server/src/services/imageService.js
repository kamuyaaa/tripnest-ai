function destinationSearchQuery(query) {
  const cleanQuery = String(query || '').trim().replace(/\s+/g, ' ');
  if (/\bdiani\b/i.test(cleanQuery)) return 'Diani Beach, Kenya';
  return cleanQuery;
}

function relevanceScore(photo, locationQuery) {
  const terms = locationQuery.toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2 && !['beach', 'travel'].includes(term));
  const searchable = [
    photo.alt_description,
    photo.description,
    photo.location?.name,
    photo.location?.city,
    photo.location?.country,
    ...(photo.tags || []).map((tag) => tag.title),
  ].filter(Boolean).join(' ').toLowerCase();
  return terms.reduce((score, term) => score + (searchable.includes(term) ? 1 : 0), 0);
}

export async function getDestinationImage(query) {
  const cleanQuery = destinationSearchQuery(query);

  if (!cleanQuery) {
    return null;
  }

  const encodedQuery = encodeURIComponent(cleanQuery);
  const fallback = {
    url: `https://source.unsplash.com/1200x800/?${encodedQuery}`,
    alt: `${cleanQuery} destination photo`,
    source: 'unsplash-source',
    sourceId: encodedQuery,
    photographer: '',
    metadata: {
      width: 1200,
      height: 800,
      color: '',
    },
  };

  if (!process.env.UNSPLASH_ACCESS_KEY) {
    return fallback;
  }

  try {
    const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodedQuery}&orientation=landscape&content_filter=high&per_page=12`, {
      headers: {
        Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Unsplash responded with ${response.status}`);
    }

    const data = await response.json();
    const photos = data.results || [];
    const photo = photos
      .map((item) => ({ item, score: relevanceScore(item, cleanQuery) }))
      .sort((left, right) => right.score - left.score)[0]?.item;

    if (!photo) {
      return fallback;
    }

    return {
      url: photo.urls?.regular || photo.urls?.full || fallback.url,
      alt: photo.alt_description || photo.description || fallback.alt,
      source: 'unsplash-api',
      sourceId: photo.id,
      photographer: photo.user?.name || '',
      metadata: {
        width: photo.width || null,
        height: photo.height || null,
        color: photo.color || '',
      },
    };
  } catch (error) {
    console.warn(`Destination image lookup failed: ${error.message}`);
    return fallback;
  }
}
