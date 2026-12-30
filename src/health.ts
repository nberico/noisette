import { Capacitor } from '@capacitor/core'
import { Health } from '@capgo/capacitor-health'
import { addDays, isoDate } from './nutrition'

/** Absent des APK avant la 0.5. */
export const canCountSteps = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Health')

export async function connectSteps(): Promise<void> {
  if (!(await Health.isAvailable()).available) throw new Error('Santé Connect manque sur ce téléphone. Installe-le ou mets-le à jour depuis le Play Store.')
  const r = await Health.requestAuthorization({ read: ['steps'], write: [] })
  if (!r.readAuthorized.includes('steps')) throw new Error("Accès aux pas refusé. Tu peux l'autoriser dans Santé Connect.")
}

/** Pas des 7 derniers jours. */
export async function readSteps(): Promise<Record<string, number>> {
  const [y, m, d] = addDays(isoDate(), -6).split('-').map(Number)
  const { samples } = await Health.queryAggregated({ dataType: 'steps', startDate: new Date(y, m - 1, d).toISOString(), endDate: new Date().toISOString(), bucket: 'day', aggregation: 'sum' })
  const out: Record<string, number> = {}
  for (const x of samples) {
    // Midi : évite de changer de jour aux changements d'heure.
    const day = isoDate(new Date(Date.parse(x.startDate) + 12 * 3600_000))
    if (x.value > 0) out[day] = Math.round(x.value)
  }
  return out
}
