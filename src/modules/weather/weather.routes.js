import { getWeather } from './weather.controller.js';

export default async function registerWeatherRoutes(fastify) {
  fastify.get('/api/weather', getWeather);
}
