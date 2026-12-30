import { addDays, isoDate, latestWeight, losingFast } from './nutrition'
import type { Data } from './types'

/**
 * Les noisettes récompensent des gestes, jamais le fait de manger peu.
 * Tout se recalcule depuis le carnet : rien à tenir à jour, une correction se répercute seule.
 */
export const GESTURES = [
  { k: 'meal', t: 'Un repas noté' }, { k: 'three', t: '3 repas notés' }, { k: 'water', t: "1,5 L d'eau" }, { k: 'move', t: 'Bouger un peu' },
] as const
export type Gesture = (typeof GESTURES)[number]['k']
const WATER = 1500, STEPS = 5000
const WEEK_DAYS = 5, WEEK_NUTS = 5

export interface Outfit { k: string; t: string; at: number }
export const OUTFITS: Outfit[] = [
  { k: 'fleur', t: 'La fleur', at: 5 }, { k: 'echarpe', t: "L'écharpe", at: 20 }, { k: 'lunettes', t: 'Les lunettes', at: 45 },
  { k: 'noeud', t: 'Le nœud', at: 80 }, { k: 'bonnet', t: 'Le bonnet', at: 130 }, { k: 'paille', t: 'Le chapeau de paille', at: 200 },
  { k: 'cape', t: 'La cape', at: 280 }, { k: 'ailes', t: 'Les ailes', at: 380 }, { k: 'couronne', t: 'La couronne', at: 500 },
]

export const monday = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return addDays(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7))
}

export interface Ledger { days: Map<string, Set<Gesture>>; total: number; streak: number; week: { date: string; n: number }[]; golden: string[] }
export function ledger(d: Data, today = isoDate()): Ledger {
  const days = new Map<string, Set<Gesture>>()
  const add = (date: string, g: Gesture) => { if (date <= today) days.set(date, (days.get(date) ?? new Set()).add(g)) }
  const count = new Map<string, number>()
  for (const m of d.meals) if (!m.demo) count.set(m.date, (count.get(m.date) ?? 0) + 1)
  for (const [date, n] of count) { add(date, 'meal'); if (n >= 3) add(date, 'three') }
  for (const [date, ml] of Object.entries(d.water)) if (ml >= WATER) add(date, 'water')
  for (const m of d.moves) add(m.date, 'move')
  for (const [date, n] of Object.entries(d.steps)) if (n >= STEPS) add(date, 'move')

  const weeks = new Map<string, number>()
  for (const date of days.keys()) weeks.set(monday(date), (weeks.get(monday(date)) ?? 0) + 1)
  const golden = [...weeks].filter(([, n]) => n >= WEEK_DAYS).map(([w]) => w).sort()

  // Un jour manqué ne casse pas la série, deux de suite oui. Aujourd'hui n'est pas encore manqué.
  let streak = 0, missed = 0
  for (let x = today; missed < 2; x = addDays(x, -1)) {
    if (days.has(x)) { streak++; missed = 0 } else if (x !== today) missed++
  }
  const start = monday(today)
  return {
    days, streak, golden, total: [...days.values()].reduce((s, g) => s + g.size, 0) + golden.length * WEEK_NUTS,
    week: Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((date) => ({ date, n: days.get(date)?.size ?? 0 })),
  }
}

/** Chemin vers le poids visé, en petites étapes. Une étape atteinte le reste. */
export function trail(d: Data) {
  const p = d.profile!
  const ws = [...d.weights].sort((a, b) => a.date.localeCompare(b.date))
  const start = ws[0]?.kg ?? p.weight, total = start - p.target
  if (p.goal !== 'perdre' || total <= 0) return null
  const now = latestWeight(ws, p.weight), best = Math.min(start, ...ws.map((w) => w.kg))
  const steps = Math.min(12, Math.max(3, Math.ceil(total)))
  const reached = Math.min(steps, Math.floor(((start - best) / total) * steps + 1e-6))
  const left = now - (start - ((reached + 1) * total) / steps)
  return { steps, reached, at: Math.min(1, Math.max(0, (start - now) / total)), left: reached < steps ? Math.max(0, left) : 0 }
}

const STREAKS = [3, 7, 14, 30, 60, 100, 180, 365]
export interface Cheer { id: string; title: string; text: string; outfit?: Outfit; small?: boolean }
/** Ce qui se fête, le plus important d'abord. */
export function cheers(d: Data, today = isoDate()): Cheer[] {
  const l = ledger(d, today), t = trail(d), r: Cheer[] = []
  // Une perte trop rapide ne se fête pas.
  if (t && t.reached && !losingFast(d.weights, d.profile!.babyBirth, today)) {
    const goal = t.reached === t.steps
    r.push(goal ? { id: 'but:' + d.profile!.target, title: 'Tu es arrivée au grand chêne !', text: 'Ton poids visé est atteint. Quel chemin parcouru, bravo.' }
      : { id: `etape:${d.profile!.target}:${t.reached}`, title: `Étape ${t.reached} sur ${t.steps} !`, text: 'Un pas de plus sur ton chemin.' })
  }
  for (const o of [...OUTFITS].reverse()) if (l.total >= o.at) r.push({ id: 'tenue:' + o.k, title: `${o.t}, pour moi ?`, text: `${o.at} noisettes récoltées : nouvelle tenue débloquée.`, outfit: o })
  if (l.golden.includes(monday(today))) r.push({ id: 'semaine:' + monday(today), title: 'Noisette dorée !', text: `${WEEK_DAYS} jours avec moi cette semaine : + ${WEEK_NUTS} noisettes.` })
  const s = STREAKS.filter((n) => l.streak >= n).pop()
  if (s) r.push({ id: 'serie:' + s, title: `${s} jours ensemble !`, text: 'La régularité compte plus que la perfection.' })
  if (l.days.get(today)?.size === GESTURES.length) r.push({ id: 'jour:' + today, title: 'Journée complète !', text: 'Les 4 noisettes sont dans le panier.', small: true })
  return r
}
/** Les journées passées n'ont pas besoin d'être retenues. */
export const remember = (seen: string[], ids: string[], today = isoDate()) =>
  [...new Set([...seen, ...ids])].filter((x) => !x.startsWith('jour:') || x === 'jour:' + today)
