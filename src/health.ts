import { Capacitor } from '@capacitor/core'
import { Health } from '@capgo/capacitor-health'
import { addDays, isoDate } from './nutrition'
import type { Data, Move } from './types'

/** Absent des anciens APK. */
export const canCountSteps = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Health')

export async function connectHealth(): Promise<void> {
  if (!(await Health.isAvailable()).available) throw new Error('Santé Connect manque sur ce téléphone. Installe-le ou mets-le à jour depuis le Play Store.')
  const r = await Health.requestAuthorization({ read: ['steps', 'workouts', 'weight'], write: [] })
  if (!r.readAuthorized.length) throw new Error("Accès refusé. Tu peux l'autoriser dans Santé Connect.")
}

const KIND: Record<string, string> = {
  walking: 'marche', hiking: 'rando', running: 'course', runningTreadmill: 'course', cycling: 'velo', bikingStationary: 'velo-int', elliptical: 'velo-int',
  swimming: 'natation', swimmingPool: 'natation', swimmingOpenWater: 'natation', waterFitness: 'aquagym', yoga: 'yoga', flexibility: 'yoga', stretching: 'yoga',
  pilates: 'pilates', strengthTraining: 'renfo', traditionalStrengthTraining: 'renfo', functionalStrengthTraining: 'renfo', weightlifting: 'renfo', coreTraining: 'renfo', calisthenics: 'renfo', gymnastics: 'renfo',
  dance: 'danse', dancing: 'danse', socialDance: 'danse', cardioDance: 'fitness', mixedCardio: 'fitness', stepTraining: 'fitness', exerciseClass: 'fitness', bootCamp: 'fitness', highIntensityIntervalTraining: 'fitness',
  badminton: 'badminton', tennis: 'tennis', squash: 'tennis', racquetball: 'tennis', tableTennis: 'pingpong', soccer: 'ballon', basketball: 'ballon', handball: 'ballon', volleyball: 'volley', rowing: 'rameur', rowingMachine: 'rameur',
}
export interface FromHealth { steps: Record<string, number>; moves: Move[]; weights: { date: string; kg: number }[] }
const day = (iso: string) => isoDate(new Date(iso))

/** Pas, séances et pesées des 7 derniers jours. Une partie refusée n'empêche pas les autres. */
export async function readHealth(): Promise<FromHealth> {
  const [y, m, d] = addDays(isoDate(), -6).split('-').map(Number)
  const range = { startDate: new Date(y, m - 1, d).toISOString(), endDate: new Date().toISOString() }
  const [s, w, k] = await Promise.all([
    Health.queryAggregated({ ...range, dataType: 'steps', bucket: 'day', aggregation: 'sum' }).then((r) => r.samples, () => []),
    Health.queryWorkouts({ ...range, limit: 50 }).then((r) => r.workouts, () => []),
    Health.readSamples({ ...range, dataType: 'weight', limit: 50, ascending: true }).then((r) => r.samples, () => []),
  ])
  return {
    // Midi : évite de changer de jour aux changements d'heure.
    steps: Object.fromEntries(s.filter((x) => x.value > 0).map((x) => [isoDate(new Date(Date.parse(x.startDate) + 12 * 3600_000)), Math.round(x.value)])),
    moves: w.flatMap((x) => {
      const minutes = Math.round((Date.parse(x.endDate) - Date.parse(x.startDate)) / 60000)
      const kind = KIND[x.workoutType]
      return kind && minutes >= 5 && minutes <= 600 ? [{ id: 'sc:' + (x.platformId ?? x.startDate), date: day(x.startDate), kind, minutes }] : []
    }),
    weights: k.filter((x) => x.value >= 35 && x.value <= 250).map((x) => ({ date: day(x.startDate), kg: Math.round(x.value * 10) / 10 })),
  }
}

/** Ce qu'elle a noté elle-même passe toujours avant. */
export function mergeHealth(d: Data, h: FromHealth): Data {
  const moves = h.moves.filter((m) => !d.ignored.includes(m.id) && !d.moves.some((x) => x.id === m.id || (!x.id.startsWith('sc:') && x.date === m.date && x.kind === m.kind)))
  const byDay = new Map(h.weights.map((w) => [w.date, w]))
  const weights = [...byDay.values()].filter((w) => !d.weights.some((x) => x.date === w.date))
  return { ...d, steps: { ...d.steps, ...h.steps }, moves: [...d.moves, ...moves], weights: [...d.weights, ...weights] }
}
