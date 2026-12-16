const widget = document.querySelector('[data-weather-widget]');

if (widget) {
  const temperature = widget.querySelector('[data-weather-temperature]');
  const condition = widget.querySelector('[data-weather-condition]');
  const feelsLike = widget.querySelector('[data-weather-feels-like]');
  const wind = widget.querySelector('[data-weather-wind]');
  const humidityRow = widget.querySelector('[data-weather-humidity-row]');
  const humidity = widget.querySelector('[data-weather-humidity]');
  const icon = widget.querySelector('[data-weather-icon]');
  const staleNotice = widget.querySelector('[data-weather-stale]');
  const errorNotice = widget.querySelector('[data-weather-error]');

  const formatTemperature = (value) => `${value > 0 ? '+' : ''}${Math.round(value)}°C`;
  const formatObservedAt = (value) => new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(value));

  fetch('/api/weather')
    .then((response) => {
      if (!response.ok) {
        throw new Error('Weather unavailable');
      }
      return response.json();
    })
    .then((data) => {
      if (
        !Number.isFinite(data.temperature)
        || !Number.isFinite(data.feelsLike)
        || !Number.isFinite(data.windSpeed)
        || typeof data.condition !== 'string'
        || typeof data.icon !== 'string'
        || !/^\d{2}[dn]$/.test(data.icon)
        || typeof data.observedAt !== 'string'
        || typeof data.fetchedAt !== 'string'
        || typeof data.stale !== 'boolean'
      ) {
        throw new Error('Invalid weather data');
      }

      temperature.textContent = formatTemperature(data.temperature);
      condition.textContent = data.condition;
      feelsLike.textContent = formatTemperature(data.feelsLike);
      wind.textContent = `${Math.round(data.windSpeed)} м/с`;
      icon.src = `https://openweathermap.org/img/wn/${data.icon}@2x.png`;
      icon.alt = '';
      icon.classList.remove('is-hidden');

      if (Number.isFinite(data.humidity)) {
        humidity.textContent = `${Math.round(data.humidity)}%`;
        humidityRow.classList.remove('is-hidden');
      }

      if (data.stale) {
        staleNotice.textContent = `Данные устарели. Наблюдение: ${formatObservedAt(data.observedAt)} (МСК).`;
        staleNotice.classList.remove('is-hidden');
      }
    })
    .catch(() => {
      temperature.classList.add('is-hidden');
      errorNotice.classList.remove('is-hidden');
    });
}
