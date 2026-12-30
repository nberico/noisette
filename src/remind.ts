import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Remind } from './types'

export const canRemind = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications')

export function planning(r: Remind, pet: string) {
  const at = (id: number, hour: number, minute: number, body: string, weekday?: number) =>
    ({ id, title: pet, body, schedule: { on: { hour, minute, ...(weekday && { weekday }) }, allowWhileIdle: true } })
  return [
    ...(r.water ? [at(1, 10, 0, "Un verre d'eau ?"), at(2, 15, 0, "Pense à boire un verre d'eau."), at(3, 18, 0, "Encore un petit verre d'eau ?")] : []),
    ...(r.meals ? [at(4, 13, 0, 'Tu me racontes ton déjeuner ?'), at(5, 20, 0, 'Et ce dîner, il y avait quoi ?')] : []),
    ...(r.weigh ? [at(6, 8, 0, 'Petite pesée de la semaine, si tu en as envie.', 2)] : []),
  ]
}

/** Remplace tous les rappels. Demande l'autorisation seulement si un rappel est actif. */
export async function applyReminders(r: Remind, pet: string): Promise<void> {
  const list = planning(r, pet)
  if (list.length && (await LocalNotifications.requestPermissions()).display !== 'granted') throw new Error('Notifications refusées. Autorise-les dans les réglages Android de Noisette.')
  await LocalNotifications.cancel({ notifications: [1, 2, 3, 4, 5, 6].map((id) => ({ id })) })
  if (list.length) await LocalNotifications.schedule({ notifications: list })
}
