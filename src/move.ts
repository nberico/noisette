import type { Activity, Move, MovePlan } from './types'

export interface Sport {
  id: string; name: string; emoji: string
  /** Compendium 2024 des activités physiques (pacompendium.com). */
  met: number
  /** Pas par minute, pour ne pas compter deux fois une séance et ses pas. Ordre de grandeur. */
  cadence: number
  /** Sauts ou course : après la rééducation du périnée. */
  impact?: boolean
  alias: string[]
}
const s = (id: string, name: string, emoji: string, met: number, cadence: number, alias: string, impact = false): Sport =>
  ({ id, name, emoji, met, cadence, impact, alias: alias.split('|') })
export const SPORTS: Sport[] = [
  s('marche', 'Marche', '🚶‍♀️', 3.5, 100, 'marche|marcher|balade|promenade|promenee|a pied'),
  s('poussette', 'Marche avec poussette', '👶', 3.8, 100, 'poussette'),
  s('rapide', 'Marche rapide', '👟', 4.8, 120, 'marche rapide|marche active|marche nordique|marche sportive'),
  s('rando', 'Randonnée', '🥾', 6, 100, 'randonnee|rando'),
  s('course', 'Course à pied', '🏃‍♀️', 7.5, 150, 'course|courir|couru|jogging|footing|running', true),
  s('velo', 'Vélo', '🚲', 5.8, 0, 'velo|bicyclette|vtt'),
  s('velo-int', "Vélo d'appartement", '🚴‍♀️', 5, 0, 'velo d appartement|velo appartement|velo elliptique|elliptique|home trainer'),
  s('natation', 'Natation', '🏊‍♀️', 5.3, 0, 'natation|piscine|nage|nager|brasse|crawl'),
  s('aquagym', 'Aquagym', '💧', 5.5, 0, 'aquagym|aqua gym|aquabike'),
  s('yoga', 'Yoga', '🧘‍♀️', 2.3, 0, 'yoga|etirement|etirements|stretching'),
  s('pilates', 'Pilates', '🤸‍♀️', 2.8, 0, 'pilates'),
  s('renfo', 'Renforcement musculaire', '💪', 3.5, 0, 'renforcement|renforcement musculaire|musculation|muscu|gainage|gym|gymnastique'),
  s('danse', 'Danse', '💃', 3.8, 60, 'danse|danser|danse'),
  s('fitness', 'Fitness, zumba', '🎵', 4.8, 60, 'fitness|zumba|aerobic|cardio|step|circuit', true),
  s('badminton', 'Badminton', '🏸', 5.5, 60, 'badminton|bad', true),
  s('tennis', 'Tennis', '🎾', 6.8, 60, 'tennis|padel|squash', true),
  s('pingpong', 'Tennis de table', '🏓', 4, 20, 'tennis de table|ping pong|pingpong'),
  s('ballon', 'Foot, basket, hand', '⚽', 6, 60, 'foot|football|basket|handball|hand', true),
  s('volley', 'Volley', '🏐', 3, 30, 'volley|volleyball', true),
  s('rameur', 'Rameur', '🚣‍♀️', 5, 0, 'rameur|aviron'),
  s('jardin', 'Jardinage', '🌱', 3.8, 0, 'jardinage|jardin|jardiner'),
]
export const sport = (id: string) => SPORTS.find((x) => x.id === id) ?? SPORTS[0]

/** Énergie en plus du repos : on retire 1 MET, déjà compté dans la dépense de base. */
export const sessionKcal = (kind: string, minutes: number, kg: number) => ((sport(kind).met - 1) * kg * minutes) / 60

/** Pas déjà compris dans le niveau d'activité choisi au départ : choix de l'app. */
const BASE_STEPS: Record<Activity, number> = { calme: 3000, leger: 5000, actif: 8000, tres: 10000 }
/** 100 pas par minute à 3,5 MET. */
const stepKcal = (steps: number, kg: number) => ((3.5 - 1) * kg * (steps / 100)) / 60

function energy(sessions: { kind: string; minutes: number }[], steps: number, kg: number, level: Activity) {
  const inSessions = sessions.reduce((t, m) => t + m.minutes * sport(m.kind).cadence, 0)
  return Math.round(sessions.reduce((t, m) => t + sessionKcal(m.kind, m.minutes, kg), 0) + stepKcal(Math.max(0, steps - BASE_STEPS[level] - inSessions), kg))
}
export const dayKcal = (moves: Move[], steps: number, kg: number, level: Activity) => energy(moves, steps, kg, level)
/** Moyenne par jour si elle tient son programme. */
export const plannedKcal = (m: MovePlan | undefined, kg: number, level: Activity) =>
  m ? energy([{ kind: m.kind, minutes: (m.minutes * m.days) / 7 }], m.steps, kg, level) : 0
/** Minutes de marche avec poussette pour dépenser tant de kcal. */
export const walkMinutes = (kcal: number, kg: number) => Math.ceil(kcal / sessionKcal('poussette', 1, kg) / 5) * 5

const NUM: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 }
const plain = (t: string) => ' ' + t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '

/** « une demi-heure de badminton » donne badminton, 30 minutes. */
export function parseMove(text: string): { kind?: string; minutes?: number } {
  const t = plain(text)
  let kind: string | undefined, best = 0
  for (const x of SPORTS) for (const a of [plain(x.name), ...x.alias.map(plain)]) if (a.length > best && t.includes(a)) { kind = x.id; best = a.length }
  const n = t.replace(/quatre vingt dix/g, '90').replace(/soixante quinze/g, '75').replace(/[a-z]+/g, (w) => (w in NUM ? String(NUM[w]) : w))
    .replace(/\b([2-6]0) (?:et )?([1-9])\b/g, (_, a, b) => String(+a + +b))
  let m: RegExpMatchArray | null, minutes: number | undefined
  if ((m = n.match(/(\d+) ?h(?:eures?)?(?: et)? (demie?|(?:1 )?quart|3 quarts)/))) minutes = +m[1] * 60 + (m[2].startsWith('demi') ? 30 : m[2].startsWith('3') ? 45 : 15)
  else if (/3 quarts? d heure/.test(n)) minutes = 45
  else if (/demie? heure/.test(n)) minutes = 30
  else if (/quart d heure/.test(n)) minutes = 15
  else if ((m = n.match(/(\d+) ?h(?:eures?)?(?: ?(\d+))?(?= |m)/))) minutes = +m[1] * 60 + +(m[2] ?? 0)
  else if ((m = n.match(/(\d+) ?(?:mn|min|minutes?)\b/))) minutes = +m[1]
  return { kind, minutes: minutes && minutes <= 600 ? minutes : undefined }
}
