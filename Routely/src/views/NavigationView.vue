<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MapView from '../components/MapView.vue'
import PlaceSearchField from '../components/PlaceSearchField.vue'
import TravelModeToggle from '../components/TravelModeToggle.vue'
import StatusBanner from '../components/StatusBanner.vue'
import RouteSummary from '../components/RouteSummary.vue'
import { useNavigationStore, type Place, type TravelMode } from '../stores/navigation'
import { usePlaceSearch } from '../composables/usePlaceSearch'
import { useNavigationApi } from '../composables/useNavigationApi'
import { useGeolocation } from '../composables/useGeolocation'
import { useNetworkStatus } from '../composables/useNetworkStatus'
import PwaStatus from '../components/PwaStatus.vue'
import { usePwa } from '../composables/usePwa'
import { useNavigation } from '../composables/useNavigation'
import GuidancePanel from '../components/GuidancePanel.vue'
import { useGuidanceVoice } from '../composables/useGuidanceVoice'
import { formatManeuverInstruction, haversineMeters, type TypedRoute } from '../services/routingService'
import TrafficControls from '../components/TrafficControls.vue'
import { useTraffic } from '../composables/useTraffic'
import { useHistoryStore } from '../stores/history'
import { useSettingsStore } from '../stores/settings'

const navigation = useNavigationStore()
const mapView = ref<InstanceType<typeof MapView> | null>(null)
const originQuery = ref('')
const destinationQuery = ref('')
const originSearch = usePlaceSearch()
const destinationSearch = usePlaceSearch()
const api = useNavigationApi()
const geolocation = useGeolocation()
const network = useNetworkStatus()
const pwa = usePwa()
const simulatorMode = ref(false)
const traffic = useTraffic((enabled, key) => mapView.value?.setTrafficEnabled(enabled, key))
const routeQuery = useRoute()
const history = useHistoryStore()
const settings = useSettingsStore()

async function calculateRoute() {
  if (!navigation.origin || !navigation.destination) return
  try {
    navigation.route = await api.calculateRoute(navigation.origin, navigation.destination, navigation.mode)
    await history.add({ name: navigation.destination.name, lat: navigation.destination.lat, lon: navigation.destination.lon })
  } catch {
    navigation.route = null
  }
}

function selectPlace(place: Place, field: 'origin' | 'destination') {
  if (field === 'origin') {
    navigation.origin = place
    originQuery.value = place.name
    originSearch.clear()
  } else {
    navigation.destination = place
    destinationQuery.value = place.name
    destinationSearch.clear()
  }
  if (navigation.origin && navigation.destination) void calculateRoute()
}

function clearPlace(field: 'origin' | 'destination') {
  if (field === 'origin') {
    navigation.origin = null
    originQuery.value = ''
  } else {
    navigation.destination = null
    destinationQuery.value = ''
  }
  navigation.route = null
}

function swapPlaces() {
  const oldOrigin = navigation.origin
  navigation.origin = navigation.destination
  navigation.destination = oldOrigin
  const oldQuery = originQuery.value
  originQuery.value = destinationQuery.value
  destinationQuery.value = oldQuery
  if (navigation.origin && navigation.destination) void calculateRoute()
}

async function reverseGeocode(lat: number, lon: number) {
  const place = await api.reverseGeocode(lat, lon)
  navigation.destination = place
  destinationQuery.value = place.name
  if (navigation.origin) void calculateRoute()
}

function locateMe() {
  geolocation.locate((position) => {
    const place: Place = { name: 'My location', lat: position.coords.latitude, lon: position.coords.longitude }
    navigation.origin = place
    originQuery.value = place.name
    mapView.value?.locate(place.lat, place.lon)
    if (navigation.destination) void calculateRoute()
  })
}

function setMode(mode: TravelMode) {
  navigation.setMode(mode)
  void settings.save({ preferredMode: mode })
  if (navigation.origin && navigation.destination) void calculateRoute()
}

const guidance = useNavigation(async (position) => {
  if (!navigation.destination) return
  const origin: Place = { name: 'Current location', lat: position[0], lon: position[1] }
  navigation.origin = origin
  try {
    navigation.route = await api.calculateRoute(origin, navigation.destination, navigation.mode)
  } catch {
    guidance.routeError.value = 'Unable to reroute. Please try again.'
  }
})

const guidanceSteps = computed(() => navigation.route?.steps ?? [])
const guidanceVoice = useGuidanceVoice(guidanceSteps, guidance.distanceAlong, guidance.isArrived)

watch(guidanceSteps, () => guidanceVoice.resetAnnouncements(), { deep: true })

function toggleVoice() {
  guidanceVoice.toggle()
  void settings.save({ voiceEnabled: guidanceVoice.voiceEnabled.value })
}

const statusMessage = ref('')
watch([network.isOffline, api.error, geolocation.error, originSearch.error, destinationSearch.error, guidance.isOffRoute, guidance.isArrived, guidance.routeError], () => {
  statusMessage.value = network.isOffline.value
    ? 'You are offline. Map tiles and saved routes may be unavailable.'
    : api.error.value || geolocation.error.value || originSearch.error.value || destinationSearch.error.value || guidance.routeError.value
      || (guidance.isArrived.value ? 'You have arrived.' : guidance.isOffRoute.value ? 'Off route. A new route is being calculated.' : '')
})

function toggleTracking() {
  simulatorMode.value = false
  if (geolocation.isTracking.value) geolocation.stop()
  else void geolocation.start()
}

function startSimulator() {
  const path: [number, number][] = [
    [51.5074, -0.1278], [51.5078, -0.1271], [51.5083, -0.1262],
    [51.5089, -0.1254], [51.5095, -0.1245], [51.5101, -0.1236],
    [51.5107, -0.1227], [51.5112, -0.1218], [51.5118, -0.1209],
  ]

  const cumulativeDistances = [0]
  for (let index = 1; index < path.length; index += 1) {
    const previous = path[index - 1]!
    const current = path[index]!
    cumulativeDistances.push(cumulativeDistances[index - 1]! + haversineMeters(previous, current))
  }

  const total = cumulativeDistances.at(-1) ?? 0
  navigation.origin = { name: 'Simulator start', lat: path[0]![0], lon: path[0]![1] }
  navigation.destination = { name: 'Simulator destination', lat: path.at(-1)![0], lon: path.at(-1)![1] }
  navigation.route = {
    coordinates: path,
    path,
    cumulativeDistances,
    distance: total,
    duration: 180,
    steps: [
      { instruction: formatManeuverInstruction('depart', undefined, undefined, 'Demo Avenue'), maneuver: 'depart', distance: cumulativeDistances[Math.floor(path.length / 3)]! ?? 0, duration: 60, startDistance: 0 },
      { instruction: formatManeuverInstruction('turn', 'right', undefined, 'East Street'), maneuver: 'turn', modifier: 'right', name: 'East Street', distance: cumulativeDistances[Math.floor(path.length * 2 / 3)]! - cumulativeDistances[Math.floor(path.length / 3)]!, duration: 60, startDistance: cumulativeDistances[Math.floor(path.length / 3)]! },
      { instruction: formatManeuverInstruction('roundabout', 'straight', 2, 'North Road'), maneuver: 'roundabout', modifier: 'straight', exit: 2, name: 'North Road', distance: total - cumulativeDistances[Math.floor(path.length * 2 / 3)]!, duration: 45, startDistance: cumulativeDistances[Math.floor(path.length * 2 / 3)]! },
      { instruction: formatManeuverInstruction('arrive'), maneuver: 'arrive', distance: 0, duration: 15, startDistance: total },
    ],
  }

  guidance.reset()
  guidanceVoice.resetAnnouncements()
  simulatorMode.value = true
  geolocation.startSimulator(path.map(([lat, lon]) => ({ lat, lon, timestamp: Date.now() })), 700, (pointIndex) => {
    if (!traffic.enabled.value) return 700
    if (pointIndex < 14) return 700
    if (pointIndex < 28) return 1400
    return 2200
  })
}

watch([() => geolocation.position.value, () => navigation.route], ([value]) => {
  if (!value) return
  mapView.value?.panTo([value.lat, value.lon])
  if (navigation.route) {
    const typedRoute = {
      path: navigation.route.path?.length ? navigation.route.path : navigation.route.coordinates,
      cumulativeDistances: navigation.route.cumulativeDistances?.length ? navigation.route.cumulativeDistances : [0, navigation.route.distance],
      steps: navigation.route.steps ?? [],
      distance: navigation.route.distance,
      duration: navigation.route.duration,
    }
    guidance.update([value.lat, value.lon], typedRoute, geolocation.speed.value)
  }
})

onMounted(() => {
  void settings.load().then(() => navigation.setMode(settings.preferredMode))
  void history.load()

  const lat = Number(routeQuery.query.lat)
  const lon = Number(routeQuery.query.lon)
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    navigation.destination = { name: String(routeQuery.query.name || 'Recent destination'), lat, lon }
    destinationQuery.value = String(routeQuery.query.name || 'Recent destination')
  }
})
</script>

<template>
  <main class="navigation-app">
    <section class="map-area">
      <TrafficControls :enabled="traffic.enabled.value" :has-key="traffic.hasKey.value" :simulator-mode="simulatorMode" @toggle="traffic.toggle" />
      <MapView ref="mapView" :origin="navigation.origin" :destination="navigation.destination" :route="navigation.route" :vehicle-position="geolocation.position.value" :vehicle-heading="geolocation.heading.value" :vehicle-trail="geolocation.trail.value" :traffic-enabled="traffic.enabled.value" :simulated-traffic="!traffic.hasKey.value && simulatorMode" @map-click="reverseGeocode" />
    </section>
    <aside class="panel">
      <header class="brand-row">
        <div class="brand"><div class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 29S6.5 21.1 6.5 12.8A9.5 9.5 0 0 1 16 3.3a9.5 9.5 0 0 1 9.5 9.5C25.5 21.1 16 29 16 29Z"/><circle cx="16" cy="13" r="3.7"/></svg></div><span>Routely</span></div>
        <div class="header-actions">
          <button class="mode-button" type="button" :aria-pressed="geolocation.isTracking.value" @click="toggleTracking">{{ geolocation.isTracking.value ? 'Stop' : 'Track' }}</button>
          <button class="mode-button" type="button" @click="startSimulator">Demo</button>
          <button v-if="pwa.canInstall.value" class="install-button" type="button" @click="pwa.install">Install app</button>
          <button class="icon-button" type="button" aria-label="Use my current location" @click="locateMe"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg></button>
        </div>
      </header>

      <StatusBanner :message="statusMessage" @dismiss="statusMessage = ''" />

      <section class="search-section">
        <TravelModeToggle :mode="navigation.mode" @change="setMode" />
        <div class="journey">
          <div class="route-line" aria-hidden="true"><span></span><i></i><b></b></div>
          <div class="fields">
            <PlaceSearchField id="origin-location" v-model="originQuery" label="Starting point" placeholder="Choose starting point" :results="originSearch.results.value" :error="originSearch.error.value" @search="originSearch.search" @select="selectPlace($event, 'origin')" @clear="clearPlace('origin')" />
            <PlaceSearchField id="destination-location" v-model="destinationQuery" label="Destination" placeholder="Where do you want to go?" :results="destinationSearch.results.value" :error="destinationSearch.error.value" @search="destinationSearch.search" @select="selectPlace($event, 'destination')" @clear="clearPlace('destination')" />
          </div>
          <button class="swap-button" type="button" aria-label="Swap starting point and destination" @click="swapPlaces"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-3 3 3 3M5 10h12M16 17l3-3-3-3M19 14H7"/></svg></button>
        </div>
        <button class="route-button" type="button" :disabled="!navigation.origin || !navigation.destination || api.isLoadingRoute.value" @click="calculateRoute">{{ api.isLoadingRoute.value ? 'Finding route…' : 'Start navigation' }}</button>
      </section>

      <RouteSummary v-if="navigation.route" :route="navigation.route" :mode="navigation.mode" />
      <GuidancePanel v-if="navigation.route?.steps?.length" :steps="guidanceSteps" :distance-along="guidance.distanceAlong.value" :arrived="guidance.isArrived.value" :voice-enabled="guidanceVoice.voiceEnabled.value" @toggle-voice="toggleVoice" />

      <section v-else class="empty-state"><span class="empty-icon"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 25 13 8l6 12 7-5"/><circle cx="13" cy="8" r="2"/><circle cx="26" cy="15" r="2"/></svg></span><h2>Plan your next trip</h2><p>Enter a start and destination, or tap anywhere on the map.</p></section>

      <PwaStatus :updateAvailable="pwa.updateAvailable.value" @reload="pwa.reloadForUpdate" />
    </aside>
  </main>
</template>

<style scoped>
.navigation-app { height: 100dvh; display: grid; grid-template-columns: 1fr; grid-template-rows: 48% 52%; background: var(--background); overflow: hidden; }
.map-area { position: relative; }
.panel { grid-row: 2; position: relative; z-index: 500; display: flex; flex-direction: column; min-height: 0; background: var(--surface); border-bottom: 1px solid var(--border); box-shadow: 0 8px 24px rgba(20, 22, 30, 0.08); }
.brand-row { height: 58px; flex: 0 0 58px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-bottom: 1px solid var(--border); }
.brand { display: flex; align-items: center; gap: 8px; font-size: 19px; font-weight: 800; letter-spacing: -0.5px; color: var(--text); }
.brand-mark { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 11px; background: var(--accent); }
.brand-mark svg { width: 23px; fill: var(--surface); }.brand-mark circle { fill: var(--accent); }
.icon-button { width: 40px; height: 40px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: var(--muted); cursor: pointer; display: grid; place-items: center; }
.icon-button svg { width: 21px; fill: none; stroke: currentColor; stroke-width: 1.7; }
.header-actions { display: flex; align-items: center; gap: 8px; }
.mode-button { height: 40px; padding: 0 9px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text); font-size: 12px; font-weight: 800; cursor: pointer; }
.install-button { height: 40px; padding: 0 10px; border: 1px solid var(--accent-border); border-radius: 10px; background: var(--accent-soft); color: var(--accent); font-size: 12px; font-weight: 800; cursor: pointer; }
.install-button:disabled { background: var(--border); color: var(--muted); cursor: not-allowed; }
.search-section { padding: 10px 16px; }
.journey { position: relative; display: grid; grid-template-columns: 1fr 40px; align-items: center; }
.fields { display: grid; gap: 8px; }.route-line { position: absolute; left: -14px; top: 22px; bottom: 22px; width: 10px; z-index: 2; }
.route-line span { position: absolute; top: 0; left: 2px; width: 8px; height: 8px; border-radius: 50%; border: 2px solid var(--accent); background: var(--surface); }
.route-line i { position: absolute; top: 10px; bottom: 10px; left: 5px; border-left: 1px dashed var(--muted); }.route-line b { position: absolute; bottom: 0; left: 2px; width: 8px; height: 8px; border-radius: 2px 2px 50% 50%; background: #ef6262; }
.swap-button { justify-self: end; width: 36px; height: 36px; border: 1px solid var(--border); border-radius: 50%; background: var(--surface); color: var(--muted); cursor: pointer; }
.swap-button svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.route-button { width: 100%; height: 44px; margin-top: 8px; border: 0; border-radius: 12px; background: var(--accent); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
.route-button:disabled { background: var(--border); color: var(--muted); cursor: not-allowed; }
.empty-state { display: none; }.map-area { min-width: 0; min-height: 0; grid-row: 1; }
.nav-link { height: 36px; display: inline-flex; align-items: center; padding: 0 8px; border: 1px solid var(--border); border-radius: 9px; color: var(--text); text-decoration: none; font-size: 12px; font-weight: 700; }
@media (min-width: 761px) { .navigation-app { grid-template-columns: 360px 1fr; grid-template-rows: 1fr; }.panel { grid-row: 1; min-height: 100dvh; border-right: 1px solid var(--border); border-bottom: 0; }.brand-row { height: 78px; flex-basis: 78px; padding: 0 28px; }.brand { gap: 10px; font-size: 21px; }.brand-mark { width: 36px; height: 36px; }.search-section { padding: 22px 28px 18px; }.route-line { left: -16px; top: 26px; bottom: 26px; }.route-button { height: 52px; margin-top: 14px; }.empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; text-align: center; color: var(--muted); }.empty-icon { width: 64px; height: 64px; display: grid; place-items: center; margin-bottom: 14px; border-radius: 22px; background: var(--accent-soft); }.empty-icon svg { width: 36px; fill: none; stroke: var(--accent); stroke-width: 1.6; }.empty-state h2 { color: var(--text); font-size: 18px; margin-bottom: 6px; }.empty-state p { max-width: 250px; font-size: 13px; }.map-area { grid-row: auto; } }
</style>
