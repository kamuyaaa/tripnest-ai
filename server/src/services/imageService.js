export async function getDestinationImage(query) {
  const cleanQuery = String(query || '').trim();

  if (!cleanQuery) {
    return null;
  }

  const encodedQuery = encodeURIComponent(`${cleanQuery} travel landmark`);
  const fallback = {
    url: `https://source.unsplash.com/1200x800/?${encodedQuery}`,
    alt: `${cleanQuery} travel photo`,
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
    const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodedQuery}&orientation=landscape&per_page=1`, {
      headers: {
        Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Unsplash responded with ${response.status}`);
    }

    const data = await response.json();
    const photo = data.results?.[0];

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
