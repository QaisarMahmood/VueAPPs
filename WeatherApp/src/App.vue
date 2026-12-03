<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const query = ref('')
const weather = ref(null)
const loading = ref(false)
const error = ref('')
const unit = ref('celsius')
const recent = ref(loadRecent())
const clockNow = ref(new Date())
let clockTimer = null
const activeCoordinates = ref(null)
const weatherAlerts = ref([])
const showWeatherAlerts = ref(true)

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem('weather-recent') || '[]')
  } catch {
    return []
  }
}

const weatherCodes = {
  0: ['Clear sky', '☀️'], 1: ['Mostly clear', '🌤️'], 2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'], 45: ['Foggy', '🌫️'], 48: ['Rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'],
  80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌦️'], 82: ['Heavy showers', '🌧️'],
  95: ['Thunderstorm', '⛈️'], 96: ['Storm with hail', '⛈️'], 99: ['Storm with hail', '⛈️'],
}

const condition = computed(() => weatherCodes[weather.value?.current?.weather_code] || ['Unknown', '🌡️'])
const temperature = computed(() => convertTemp(weather.value?.current?.temperature_2m))
const apparent = computed(() => convertTemp(weather.value?.current?.apparent_temperature))
const isNight = computed(() => weather.value?.current?.is_day === 0)

const skyIcon = computed(() => {
  if (isNight.value) return '🌙'

  const code = weather.value?.current?.weather_code
  if (code === 0 || code === 1) return '☀️'
  if (code === 2) return '🌤️'
  if (code === 3) return '☁️'
  if (code >= 51 && code <= 82) return '🌦️'
  if (code >= 95) return '⛈️'
  return condition.value[1]
})

function convertTemp(value) {
  if (value == null) return '—'
  return Math.round(value)
}

function formatTime(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

function formatDay(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T12:00`))
}

async function searchCity(city = query.value) {
  const name = city.trim()
  if (!name) {
    error.value = 'Enter a city name.'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const locationResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`)
    if (!locationResponse.ok) throw new Error('Location service unavailable')
    const location = await locationResponse.json()

    if (!location.results?.length) throw new Error(`No weather data found for “${name}”.`)

    const place = location.results[0]
    const temperatureUnit = unit.value
    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'temperature_2m,apparent_temperature,is_day,precipitation,rain,weather_code,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
      hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
      timezone: 'auto',
      temperature_unit: temperatureUnit,
      wind_speed_unit: 'kmh',
      forecast_days: '14',
    })

    const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
    if (!weatherResponse.ok) throw new Error('Weather service unavailable')
    const data = await weatherResponse.json()

    weather.value = {
      ...data,
      place: {
        name: place.name,
        admin1: place.admin1,
        country: place.country,
        countryCode: place.country_code,
      },
    }

    query.value = place.name
    const saved = recent.value.filter((item) => item.name !== place.name)
    recent.value = [{ name: place.name, country: place.country }, ...saved].slice(0, 5)
    localStorage.setItem('weather-recent', JSON.stringify(recent.value))
    activeCoordinates.value = { latitude: place.latitude, longitude: place.longitude }
    showWeatherAlerts.value = true
    checkWeatherAlerts()
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Unable to load weather.'
  } finally {
    loading.value = false
  }
}

async function useLocation() {
  if (!navigator.geolocation) {
    error.value = 'Location is not supported by this browser.'
    return
  }

  loading.value = true
  error.value = ''
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    activeCoordinates.value = { latitude: coords.latitude, longitude: coords.longitude }
    let placeName = 'Current location'

    try {
      const reverse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`)
      const address = await reverse.json()
      placeName = address.address?.city || address.address?.town || address.address?.village || 'Current location'
    } catch { /* Keep fallback name. */ }

    await loadWeatherAtCoordinates(coords.latitude, coords.longitude, placeName)
    if (weather.value) query.value = placeName
  }, () => {
    loading.value = false
    error.value = 'Location permission was denied.'
  })
}

async function loadWeatherAtCoordinates(latitude, longitude, placeName = 'Current location') {
  activeCoordinates.value = { latitude, longitude }
  loading.value = true
  error.value = ''

  try {
    const params = new URLSearchParams({
      latitude,
      longitude,
      current: 'temperature_2m,apparent_temperature,is_day,precipitation,rain,weather_code,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
      timezone: 'auto',
      temperature_unit: unit.value,
      wind_speed_unit: 'kmh',
      forecast_days: '14',
    })

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
    if (!response.ok) throw new Error('Weather service unavailable')
    const data = await response.json()

    weather.value = {
      ...data,
      place: { name: placeName, admin1: '', country: '', countryCode: '' },
    }
    showWeatherAlerts.value = true
    checkWeatherAlerts()
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Unable to load location weather.'
  } finally {
    loading.value = false
  }
}

function setUnit(nextUnit) {
  if (unit.value === nextUnit) return
  unit.value = nextUnit

  if (activeCoordinates.value) {
    loadWeatherAtCoordinates(
      activeCoordinates.value.latitude,
      activeCoordinates.value.longitude,
      weather.value?.place?.name || 'Current location',
    )
  }
}

function formatLocalClock() {
  if (!weather.value) return ''

  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: weather.value.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(clockNow.value)
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(clockNow.value)
  }
}

function checkWeatherAlerts() {
  if (!weather.value) return

  const daily = weather.value.daily
  if (!daily?.time?.length) return

  weatherAlerts.value = []

  for (let index = 0; index < daily.time.length; index++) {
    const probability = daily.precipitation_probability_max?.[index] ?? 0
    const code = daily.weather_code?.[index]

    if (probability <= 50) continue

    const isStorm = code >= 95
    const isRain = code >= 51 && code <= 82
    if (!isStorm && !isRain) continue

    const date = daily.time[index]
    const place = weather.value.place?.name || 'Your location'
    const stormWarning = isStorm
      ? 'Storm prediction'
      : 'Rain prediction'
    const tag = `weather-alert-${place}-${date}-${isStorm ? 'storm' : 'rain'}`

    weatherAlerts.value.push({
      tag,
      title: `${stormWarning} — ${place}`,
      body: `${probability}% chance${isStorm ? ' with possible storms' : ''}. Weather for ${formatDay(date)}.`,
    })
  }
}

onMounted(() => {
  useLocation()
  clockTimer = window.setInterval(() => {
    clockNow.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (clockTimer) window.clearInterval(clockTimer)
})
</script>

<template>
  <div class="weather-app">
    <header class="topbar">
      <div class="brand"><span class="brand-mark">W</span><span>Weatherly</span></div>
      <div class="header-actions">
        <div class="unit-toggle" aria-label="Temperature unit">
          <button type="button" :class="{ active: unit === 'celsius' }" @click="setUnit('celsius')">°C</button>
          <button type="button" :class="{ active: unit === 'fahrenheit' }" @click="setUnit('fahrenheit')">°F</button>
        </div>
      </div>
    </header>

    <main>
      <form class="search-row" @submit.prevent="searchCity()">
        <label class="search-box">
          <span aria-hidden="true">⌕</span>
          <input v-model="query" type="search" placeholder="Search city..." aria-label="City name" />
        </label>
        <button class="search-button" type="submit" :disabled="loading">{{ loading ? 'Searching' : 'Search' }}</button>
        <button class="location-button" type="button" :disabled="loading" aria-label="Use current location" title="Use current location" @click="useLocation">◎</button>
      </form>

      <div v-if="recent.length" class="recent">
        <span>Recent</span>
        <button v-for="place in recent" :key="place.name" type="button" @click="searchCity(place.name)">{{ place.name }}</button>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <section v-if="weather" class="dashboard" :class="{ 'is-loading': loading }">
        <article class="current-card" :class="isNight ? 'night-current-card' : 'day-current-card'">
          <div v-if="isNight" class="current-card-stars" aria-hidden="true"><span>✦</span><span>·</span><span>✧</span><span>•</span></div>
          <div class="current-heading">
            <div>
              <p class="overline">Current weather</p>
              <h1>{{ weather.place.name }}<span v-if="weather.place.country">, {{ weather.place.countryCode || weather.place.country }}</span></h1>
              <p class="date">
                <span>{{ new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()) }}</span>
                <strong class="digital-clock">{{ formatLocalClock() }}</strong>
              </p>
            </div>
            <span class="weather-icon sky-icon">{{ skyIcon }}</span>
          </div>

          <div class="temperature-row">
            <strong>{{ temperature }}°</strong>
            <div><b>{{ condition[0] }}</b><span>Feels like {{ apparent }}°</span></div>
          </div>

          <div class="metrics">
            <div><span class="metric-icon">💧</span><p><small>Humidity</small><b>{{ weather.current.relative_humidity_2m }}%</b></p></div>
            <div><span class="metric-icon">↗</span><p><small>Wind</small><b>{{ Math.round(weather.current.wind_speed_10m) }} km/h</b></p></div>
            <div><span class="metric-icon">🌧</span><p><small>Rain</small><b>{{ weather.current.rain || 0 }} mm</b></p></div>
            <div><span class="metric-icon">☀</span><p><small>UV index</small><b>{{ Math.round(weather.daily.uv_index_max[0] || 0) }}</b></p></div>
          </div>
        </article>

        <aside class="sun-card">
          <p class="overline">Sun cycle</p>
          <div class="sun-path"><span class="sun-dot">☀</span></div>
          <div class="sun-times">
            <div><small>Sunrise</small><b>{{ formatTime(weather.daily.sunrise[0]) }}</b></div>
            <div><small>Sunset</small><b>{{ formatTime(weather.daily.sunset[0]) }}</b></div>
          </div>
        </aside>

        <article class="forecast-card">
          <div class="section-heading"><div><p class="overline">Next 14 days</p><h2>Forecast</h2></div></div>
          <div class="forecast-grid">
            <div v-for="(day, index) in weather.daily.time.slice(0, 14)" :key="day" class="forecast-day" :class="{ today: index === 0 }">
              <b>{{ index === 0 ? 'Today' : formatDay(day) }}</b>
              <span class="forecast-icon">{{ weatherCodes[weather.daily.weather_code[index]]?.[1] || '🌡️' }}</span>
              <strong>{{ convertTemp(weather.daily.temperature_2m_max[index]) }}° <small>{{ convertTemp(weather.daily.temperature_2m_min[index]) }}°</small></strong>
              <span class="rain-chance">💧 {{ weather.daily.precipitation_probability_max[index] ?? 0 }}%</span>
            </div>
          </div>
        </article>
      </section>

      <section v-else-if="!loading && !error" class="empty-state">
        <span>🌤️</span><h2>Search for a city</h2><p>View the current weather and 14-day forecast.</p>
      </section>
    </main>

    <div v-if="showWeatherAlerts && weatherAlerts.length" class="weather-alerts">
      <div v-for="alert in weatherAlerts" :key="alert.tag" class="weather-alert">
        <strong>{{ alert.title }}</strong>
        <p>{{ alert.body }}</p>
        <button class="close-alert" @click="showWeatherAlerts = false">✖</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Legacy starter styles are intentionally disabled; responsive styles are in src/assets/main.css. */
/*
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap');

:root {
  --section-gap: 1.5rem;
  --border-radius: 0.5rem;
  --shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: 'Inter', sans-serif;
  background: linear-gradient(135deg, #e2e2e2 25%, transparent 25%) -50% 0,
              linear-gradient(225deg, #e2e2e2 25%, transparent 25%) -50% 0,
              linear-gradient(315deg, #e2e2e2 25%, transparent 25%),
              linear-gradient(45deg, #ffffff 25%, transparent 25%);
  background-size: 50% 50%, 50% 50%, 50% 50%, 50% 50%;
}

h1, h2, h3, h4, h5, h6 {
  margin: 0;
}

p {
  margin: 0.5rem 0;
}

a {
  color: inherit;
  text-decoration: none;
}

ul {
  padding-left: 1.5rem;
}

button {
  cursor: pointer;
  border: none;
  background: none;
  padding: 0;
}

.weather-app {
  max-width: 40rem;
  margin: 0 auto;
  padding: var(--section-gap);
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand {
  display: flex;
  align-items: center;
}

.brand-mark {
  display: inline-block;
  width: 2rem;
  height: 2rem;
  background: linear-gradient(135deg, #6dd5ed, #2193b0);
  border-radius: 50%;
  margin-right: 0.5rem;
}

.header-actions {
  display: flex;
  align-items: center;
}

.notification-button {
  padding: 0.5rem;
  border-radius: var(--border-radius);
  margin-right: 0.5rem;
  background: #f0f0f0;
  transition: background 0.3s;
}

.notification-button.active {
  background: #2193b0;
  color: white;
}

.unit-toggle {
  display: flex;
  align-items: center;
}

.unit-toggle button {
  padding: 0.5rem 1rem;
  border-radius: var(--border-radius);
  margin-left: 0.5rem;
  background: #f0f0f0;
  transition: background 0.3s;
}

.unit-toggle button.active {
  background: #2193b0;
  color: white;
}

.search-row {
  display: flex;
  margin-top: var(--section-gap);
}

.search-box {
  flex: 1;
  position: relative;
}

.search-box span {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}

.search-box input {
  width: 100%;
  padding: 0.75rem 0.75rem 0.75rem 3rem;
  border: 1px solid #ccc;
  border-radius: var(--border-radius);
  font-size: 1rem;
}

.search-button, .location-button {
  padding: 0.75rem 1rem;
  border-radius: var(--border-radius);
  margin-left: 0.5rem;
  background: #2193b0;
  color: white;
  transition: background 0.3s;
}

.search-button:disabled, .location-button:disabled {
  background: #ccc;
}

.recent {
  margin-top: var(--section-gap);
}

.recent span {
  font-weight: 600;
}

.recent button {
  padding: 0.5rem 1rem;
  border-radius: var(--border-radius);
  margin-right: 0.5rem;
  background: #f0f0f0;
  transition: background 0.3s;
}

.recent button:hover {
  background: #e0e0e0;
}

.error {
  margin-top: var(--section-gap);
  padding: 0.75rem;
  border-radius: var(--border-radius);
  background: #ffdddd;
  color: #d8000c;
  border: 1px solid #d8000c;
}

.dashboard {
  margin-top: var(--section-gap);
  padding: var(--section-gap);
  border-radius: var(--border-radius);
  background: white;
  box-shadow: var(--shadow);
  position: relative;
}

.dashboard.is-loading {
  pointer-events: none;
  opacity: 0.6;
}

.current-card {
  position: relative;
}

.current-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.overline {
  font-size: 0.875rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.date {
  font-size: 0.875rem;
  color: #999;
}

.weather-icon {
  font-size: 2rem;
}

.temperature-row {
  display: flex;
  align-items: baseline;
  margin-bottom: 1rem;
}

.temperature-row strong {
  font-size: 2.5rem;
  line-height: 1;
}

.temperature-row div {
  margin-left: 1rem;
  font-size: 1.125rem;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

.metric-icon {
  display: inline-block;
  width: 2rem;
  height: 2rem;
  text-align: center;
  line-height: 2rem;
  border-radius: 50%;
  background: #f0f0f0;
}

.sun-card {
  margin-top: var(--section-gap);
  padding: var(--section-gap);
  border-radius: var(--border-radius);
  background: #fff3cd;
  box-shadow: var(--shadow);
}

.sun-path {
  position: relative;
  height: 4rem;
  margin-bottom: 1rem;
}

.sun-dot {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  font-size: 2rem;
}

.sun-times {
  display: flex;
  justify-content: space-between;
}

.forecast-card {
  margin-top: var(--section-gap);
  padding: var(--section-gap);
  border-radius: var(--border-radius);
  background: #e2f0cb;
  box-shadow: var(--shadow);
}

.section-heading {
  margin-bottom: 1rem;
}

.forecast-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1rem;
}

.forecast-day {
  padding: 1rem;
  border-radius: var(--border-radius);
  background: white;
  text-align: center;
  box-shadow: var(--shadow);
}

.forecast-day.today {
  background: #d1e7dd;
}

.rain-chance {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #666;
}

.empty-state {
  text-align: center;
  margin-top: var(--section-gap);
}

.empty-state span {
  font-size: 3rem;
}

.empty-state h2 {
  margin-top: 0.5rem;
  font-size: 1.5rem;
}

.empty-state p {
  color: #666;
}

.weather-alerts {
  position: fixed;
  top: 1rem;
  right: 1rem;
  max-width: 300px;
  width: 100%;
  background: #fff3cd;
  border: 1px solid #ffeeba;
  border-radius: var(--border-radius);
  padding: 1rem;
  box-shadow: var(--shadow);
  z-index: 1000;
}

.weather-alert {
  margin-bottom: 0.5rem;
}

.weather-alert:last-child {
  margin-bottom: 0;
}

.close-alert {
  background: none;
  border: none;
  color: #666;
  cursor: pointer;
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  font-size: 1.25rem;
}

.night-theme {
  background-color: #121212;
  color: #e0e0e0;
}

.day-theme {
  background-color: #f0f0f0;
  color: #121212;
}

.night-stars {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 2rem;
  color: rgba(255, 255, 255, 0.7);
}

.night-stars span {
  animation: twinkle 3s infinite alternate;
}

@keyframes twinkle {
  from { opacity: 0.5; }
  to { opacity: 1; }
}
*/
</style>
