import { fetchWeather } from './weather.service.js';

export const getWeather = async (_request, reply) => {
  try {
    return await fetchWeather();
  } catch {
    return reply.code(503).send({ error: 'weather_unavailable' });
  }
};
