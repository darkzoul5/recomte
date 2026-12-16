const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const LATITUDE = '59.9343';
const LONGITUDE = '30.3351';
const FRESH_CACHE_MS = 15 * 60 * 1000;
const MAX_STALE_AGE_MS = 2 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 5000;

let cachedWeather = null;

const normalizeWeather = (payload, fetchedAt) => {
  const temperature = payload?.main?.temp;
  const feelsLike = payload?.main?.feels_like;
  const windSpeed = payload?.wind?.speed;
  const condition = payload?.weather?.[0]?.description;
  const icon = payload?.weather?.[0]?.icon;
  const observedSeconds = payload?.dt;
  const humidity = payload?.main?.humidity;

  if (
    !Number.isFinite(temperature)
    || !Number.isFinite(feelsLike)
    || !Number.isFinite(windSpeed)
    || typeof condition !== 'string'
    || !condition.trim()
    || typeof icon !== 'string'
    || !/^\d{2}[dn]$/.test(icon)
    || !Number.isFinite(observedSeconds)
  ) {
    throw new Error('Invalid weather response');
  }

  return {
    temperature,
    feelsLike,
    condition,
    icon,
    windSpeed,
    ...(Number.isFinite(humidity) ? { humidity } : {}),
    observedAt: new Date(observedSeconds * 1000).toISOString(),
    fetchedAt: new Date(fetchedAt).toISOString()
  };
};

const responseFor = (weather, stale) => ({ ...weather, stale });

export const fetchWeather = async ({
  apiKey = process.env.OPENWEATHER_API_KEY,
  fetchImpl = globalThis.fetch,
  now = Date.now
} = {}) => {
  const currentTime = now();
  const cacheAge = cachedWeather ? currentTime - cachedWeather.fetchedAt : Infinity;

  if (cachedWeather && cacheAge <= FRESH_CACHE_MS) {
    return responseFor(cachedWeather.data, false);
  }

  try {
    if (!apiKey || typeof fetchImpl !== 'function') {
      throw new Error('Weather API is not configured');
    }

    const url = new URL(WEATHER_URL);
    url.searchParams.set('lat', LATITUDE);
    url.searchParams.set('lon', LONGITUDE);
    url.searchParams.set('appid', apiKey);
    url.searchParams.set('units', 'metric');
    url.searchParams.set('lang', 'ru');

    const response = await fetchImpl(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error('Weather API request failed');
    }

    const data = normalizeWeather(await response.json(), now());
    cachedWeather = { data, fetchedAt: Date.parse(data.fetchedAt) };
    return responseFor(data, false);
  } catch {
    const staleAge = cachedWeather ? now() - cachedWeather.fetchedAt : Infinity;
    if (cachedWeather && staleAge <= MAX_STALE_AGE_MS) {
      return responseFor(cachedWeather.data, true);
    }
    throw new Error('Weather unavailable');
  }
};

export const clearWeatherCache = () => {
  cachedWeather = null;
};
