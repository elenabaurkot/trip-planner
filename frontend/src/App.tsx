import { useState } from 'react'
import ReactMarkdown from 'react-markdown'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/** Extract content from "Trip Summary" onwards, skipping reasoning/contenders. */
function extractFromTripSummary(raw: string): string {
  if (!raw?.trim()) return raw
  const lower = raw.toLowerCase()
  const tripSummaryIdx = lower.indexOf('trip summary')
  const tripPlanIdx = lower.indexOf('## trip plan')
  const separatorIdx = raw.indexOf('---')
  // Prefer "Trip Summary", then "## Trip Plan", then content after ---
  const startIdx =
    tripSummaryIdx >= 0
      ? tripSummaryIdx
      : tripPlanIdx >= 0
        ? tripPlanIdx
        : separatorIdx >= 0
          ? separatorIdx + 3
          : 0
  return raw.slice(startIdx).trim()
}

const TRIP_TYPES = [
  'Adventure',
  'Relaxing',
  'Cultural',
  'Beach',
  'Road trip',
  'Nature',
  'City break',
  'Food & wine',
]

const WEATHER_OPTIONS = [
  'Sunny & warm',
  'Mild & pleasant',
  'Cool & crisp',
  'Tropical',
  'Any',
]

type LocationMode = 'anywhere' | 'region' | 'country'

interface TripFormData {
  number_of_days: string
  type_of_trip: string
  type_of_weather: string
  location: string
}

interface TripResponse {
  trip?: {
    content?: string
    title?: string
    destination?: string
    days?: string[]
    tips?: string[]
    [key: string]: unknown
  }
  error?: string
}

function App() {
  const [form, setForm] = useState<TripFormData>({
    number_of_days: '3',
    type_of_trip: '',
    type_of_weather: '',
    location: '',
  })
  const [locationMode, setLocationMode] = useState<LocationMode>('anywhere')
  const [locationValue, setLocationValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TripResponse | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    const location =
      locationMode === 'anywhere' ? 'anywhere' : locationValue.trim() || 'anywhere'

    const payload: TripFormData = {
      number_of_days: form.number_of_days,
      type_of_trip: form.type_of_trip || 'any',
      type_of_weather: form.type_of_weather || 'any',
      location,
    }

    try {
      const res = await fetch(`${API_URL}/api/trips/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data: TripResponse = await res.json()

      if (!res.ok) {
        setResult({ error: data.error || 'Something went wrong' })
        return
      }
      setResult(data)
    } catch (err) {
      setResult({
        error: err instanceof Error ? err.message : 'Failed to connect to the server',
      })
    } finally {
      setLoading(false)
    }
  }

  const renderTripContent = (trip: NonNullable<TripResponse['trip']>) => {
    if (trip.content) {
      const displayContent = extractFromTripSummary(trip.content)
      return (
        <article className="space-y-4 text-gray-700 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900 [&_h2]:mt-6 [&_h2]:mb-2 [&_p]:leading-relaxed [&_p]:mb-3 [&_ul]:list-disc [&_ul]:list-inside [&_ul]:space-y-1 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:list-inside [&_ol]:space-y-1 [&_ol]:my-3 [&_strong]:font-semibold [&_strong]:text-gray-900">
          <ReactMarkdown>{displayContent}</ReactMarkdown>
        </article>
      )
    }
    return (
      <div className="space-y-4">
        {trip.title && (
          <h3 className="text-xl font-semibold text-gray-900">{trip.title}</h3>
        )}
        {trip.destination && (
          <p className="text-gray-700">
            <span className="font-medium text-gray-900">Destination:</span>{' '}
            {trip.destination}
          </p>
        )}
        {trip.days && trip.days.length > 0 && (
          <div>
            <h4 className="mb-2 font-medium text-gray-900">Day-by-day</h4>
            <ul className="list-inside list-disc space-y-1 text-gray-700">
              {trip.days.map((day, i) => (
                <li key={i}>{day}</li>
              ))}
            </ul>
          </div>
        )}
        {trip.tips && trip.tips.length > 0 && (
          <div>
            <h4 className="mb-2 font-medium text-gray-900">Tips</h4>
            <ul className="list-inside list-disc space-y-1 text-gray-700">
              {trip.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  const inputClass =
    'w-full rounded border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900'

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="mb-2 text-center text-3xl font-bold text-black">
          Trip Generator
        </h1>
        <p className="mb-10 text-center text-gray-600">
          Tell us what you're looking for and we'll plan your perfect trip
        </p>

        <form
          onSubmit={handleSubmit}
          className="mb-10 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div className="space-y-6">
            <div>
              <label
                htmlFor="days"
                className="mb-2 block text-sm font-medium text-gray-900"
              >
                Number of days
              </label>
              <select
                id="days"
                value={form.number_of_days}
                onChange={(e) =>
                  setForm((f) => ({ ...f, number_of_days: e.target.value }))
                }
                className={inputClass}
              >
                {[1, 2, 3, 4, 5, 7, 10, 14].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'day' : 'days'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="trip-type"
                className="mb-2 block text-sm font-medium text-gray-900"
              >
                Type of trip
              </label>
              <select
                id="trip-type"
                value={form.type_of_trip}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type_of_trip: e.target.value }))
                }
                className={inputClass}
              >
                <option value="">Any</option>
                {TRIP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="weather"
                className="mb-2 block text-sm font-medium text-gray-900"
              >
                Weather preference
              </label>
              <select
                id="weather"
                value={form.type_of_weather}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type_of_weather: e.target.value }))
                }
                className={inputClass}
              >
                <option value="">Any</option>
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-gray-900">
                Where do you want to go?
              </span>
              <div className="mb-3 flex gap-4">
                {(['anywhere', 'region', 'country'] as const).map((mode) => (
                  <label
                    key={mode}
                    className="flex cursor-pointer items-center gap-2 text-gray-700"
                  >
                    <input
                      type="radio"
                      name="locationMode"
                      checked={locationMode === mode}
                      onChange={() => setLocationMode(mode)}
                      className="h-4 w-4 accent-black"
                    />
                    <span className="capitalize">{mode}</span>
                  </label>
                ))}
              </div>
              {(locationMode === 'region' || locationMode === 'country') && (
                <input
                  type="text"
                  placeholder={
                    locationMode === 'region'
                      ? 'e.g. Mediterranean, Southeast Asia'
                      : 'e.g. Japan, Italy'
                  }
                  value={locationValue}
                  onChange={(e) => setLocationValue(e.target.value)}
                  className={inputClass}
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-8 w-full rounded-2xl border border-slate-500 bg-slate-500 px-6 py-3 font-semibold text-white transition hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Generating your trip...' : 'Generate my trip'}
          </button>
        </form>

        {result?.error && (
          <div className="rounded-lg border border-gray-300 bg-gray-50 p-6 text-gray-800">
            {result.error}
          </div>
        )}

        {result?.trip && (
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-black">
              Your trip
            </h2>
            {renderTripContent(result.trip)}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
