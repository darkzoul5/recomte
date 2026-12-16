import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { clearWeatherCache, fetchWeather } from '../src/modules/weather/weather.service.js';
import { registerWeatherRoutes } from '../src/modules/weather/index.js';

const minute = 60 * 1000;
let currentTime = Date.UTC(2026, 11, 16, 12, 0, 0);

const makePayload = (overrides = {}) => ({
  dt: Math.floor((currentTime - 5 * minute) / 1000),
  main: { temp: -5.4, feels_like: -8.2, humidity: 72 },
  weather: [{ description: 'облачно с прояснениями', icon: '02d' }],
  wind: { speed: 4.3 },
  ...overrides
});

const makeResponse = (payload, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: async () => payload
});

const reset = () => {
  clearWeatherCache();
  currentTime = Date.UTC(2026, 11, 16, 12, 0, 0);
};

const options = (fetchImpl, apiKey = 'test-key') => ({
  apiKey,
  fetchImpl,
  now: () => currentTime
});

const main = async () => {
  reset();
  let requestCount = 0;
  const successFetch = async (url, requestOptions) => {
    requestCount += 1;
    assert.equal(url.hostname, 'api.openweathermap.org');
    assert.equal(url.searchParams.get('lat'), '59.9343');
    assert.equal(url.searchParams.get('lon'), '30.3351');
    assert.equal(url.searchParams.get('units'), 'metric');
    assert.equal(url.searchParams.get('lang'), 'ru');
    assert.equal(requestOptions.signal instanceof AbortSignal, true);
    return makeResponse(makePayload());
  };

  const normalized = await fetchWeather(options(successFetch));
  assert.equal(normalized.temperature, -5.4);
  assert.equal(normalized.feelsLike, -8.2);
  assert.equal(normalized.condition, 'облачно с прояснениями');
  assert.equal(normalized.windSpeed, 4.3);
  assert.equal(normalized.humidity, 72);
  assert.equal(normalized.stale, false);
  assert.equal(normalized.observedAt, new Date(currentTime - 5 * minute).toISOString());
  assert.equal(normalized.fetchedAt, new Date(currentTime).toISOString());
  assert.equal(requestCount, 1);

  currentTime += 14 * minute;
  const cached = await fetchWeather(options(async () => {
    requestCount += 1;
    throw new Error('Should use fresh cache');
  }));
  assert.equal(cached.stale, false);
  assert.equal(requestCount, 1);

  reset();
  process.env.OPENWEATHER_API_KEY = '';
  const server = Fastify();
  await registerWeatherRoutes(server);
  const unavailable = await server.inject({ method: 'GET', url: '/api/weather' });
  assert.equal(unavailable.statusCode, 503);
  assert.deepEqual(JSON.parse(unavailable.body), { error: 'weather_unavailable' });
  await server.close();
  delete process.env.OPENWEATHER_API_KEY;

  reset();
  await assert.rejects(
    fetchWeather(options(async (_url, requestOptions) => {
      assert.equal(requestOptions.signal instanceof AbortSignal, true);
      const error = new Error('simulated timeout');
      error.name = 'AbortError';
      throw error;
    })),
    /Weather unavailable/
  );

  reset();
  await assert.rejects(
    fetchWeather(options(async () => makeResponse({ main: { temp: 'cold' } }))),
    /Weather unavailable/
  );

  reset();
  const firstObservation = await fetchWeather(options(successFetch));
  currentTime += 16 * minute;
  const stale = await fetchWeather(options(async () => {
    throw new Error('simulated upstream outage');
  }));
  assert.equal(stale.stale, true);
  assert.equal(stale.observedAt, firstObservation.observedAt);
  assert.equal(stale.fetchedAt, firstObservation.fetchedAt);

  currentTime += (2 * 60 - 16) * minute + 1;
  await assert.rejects(
    fetchWeather(options(async () => {
      throw new Error('simulated upstream outage');
    })),
    /Weather unavailable/
  );

  clearWeatherCache();
  console.log('Weather service tests passed');
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
