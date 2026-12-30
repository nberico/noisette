import { dayKcal } from './move'
import { addDays, bmi, isoDate, latestWeight, losingFast, plan, sum } from './nutrition'
import type { Data, Meal, Profile } from './types'

export const planFor = (d: Data, date: string, p: Profile = d.profile!) => {
  const kg = latestWeight(d.weights.filter((w) => w.date <= date), p.weight)
  return plan(p, kg, d.pumps.filter((x) => x.date === date), date, dayKcal(d.moves.filter((m) => m.date === date), d.steps[date] ?? 0, kg, p.activity))
}
const days = (from: string, to: string) => { const r: string[] = []; for (let x = from; x <= to; x = addDays(x, 1)) r.push(x); return r }
const eaten = (d: Data, date: string) => sum(d.meals.filter((m) => m.date === date && !m.demo).flatMap((m) => m.items))
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length

/** Ce qui change le modèle : une correction apprise avant ne vaut plus après. */
export const signature = (p: Profile) => [p.activity, p.feeding, p.feeds].join('|')

/**
 * Ajustement selon la perte réelle. Des repas oubliés font croire à une dépense trop basse :
 * on n'applique donc que la moitié de l'écart, et la baisse est bien plus limitée que la hausse.
 */
const DOWN = -100, UP = 250
export type Tuning = { need: string } | { real: number; adjust: number; before: number; after: number } | null
export function tuning(d: Data, today = isoDate()): Tuning {
  const p = d.profile!
  if (d.adjustedOn && today < addDays(d.adjustedOn, 14)) return null
  const from = [addDays(today, -28), d.since, p.babyBirth && addDays(p.babyBirth, 28)].sort().pop()!
  const ws = d.weights.filter((w) => w.date >= from && w.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const at = (iso: string) => Date.parse(iso) / 86400000
  const span = ws.length ? at(ws[ws.length - 1].date) - at(ws[0].date) : 0
  if (ws.length < 4 || span < 20 || ws[ws.length - 1].date < addDays(today, -7)) return { need: 'Il me faut 4 pesées réparties sur 3 semaines pour ajuster ton objectif.' }
  const all = days(ws[0].date, addDays(today, -1))
  const logged = all.filter((x) => eaten(d, x).kcal >= 1000)
  if (logged.length < all.length * 0.7) return { need: 'Il me faut des repas notés au moins 7 jours sur 10 pour ajuster ton objectif.' }
  const mx = mean(ws.map((w) => at(w.date))), my = mean(ws.map((w) => w.kg))
  const slope = ws.reduce((s, w) => s + (at(w.date) - mx) * (w.kg - my), 0) / ws.reduce((s, w) => s + (at(w.date) - mx) ** 2, 0)
  const spent = mean(logged.map((x) => eaten(d, x).kcal)) - slope * 7700
  const model = mean(logged.map((x) => {
    const kg = latestWeight(d.weights.filter((w) => w.date <= x), p.weight)
    return planFor(d, x, { ...p, adjust: 0 }).maintenance + dayKcal(d.moves.filter((m) => m.date === x), d.steps[x] ?? 0, kg, p.activity)
  }))
  const now = p.adjust ?? 0
  let adjust = Math.min(UP, Math.max(DOWN, Math.round((spent - model) / 20) * 10))
  if (slope * 7 < -0.5 || losingFast(d.weights, p.babyBirth, today)) adjust = Math.max(adjust, now)
  const before = planFor(d, today).kcal, after = planFor(d, today, { ...p, adjust }).kcal
  return Math.abs(after - before) < 50 ? null : { real: slope * 7, adjust, before, after }
}

/** Bilan des 7 jours terminés hier, avec deux conseils au plus. */
export function review(d: Data, today = isoDate()) {
  const p = d.profile!
  const week = days(addDays(today, -7), addDays(today, -1))
  const logged = week.filter((x) => eaten(d, x).kcal > 0)
  const goals = logged.map((x) => planFor(d, x)), eat = logged.map((x) => eaten(d, x))
  const drank = week.filter((x) => d.water[x])
  const minutes = d.moves.filter((m) => week.includes(m.date)).reduce((s, m) => s + m.minutes, 0)
  const r = {
    logged: logged.length, minutes,
    kcal: logged.length ? mean(eat.map((e) => e.kcal)) : 0, goal: logged.length ? mean(goals.map((g) => g.kcal)) : 0,
    protein: logged.length ? mean(eat.map((e) => e.protein)) : 0, proteinGoal: logged.length ? mean(goals.map((g) => g.protein)) : 0,
    water: drank.length ? mean(drank.map((x) => d.water[x])) : 0, tips: [] as string[],
  }
  if (r.logged < 3) return { ...r, tips: ['Note tes repas au moins 3 jours dans la semaine pour un vrai bilan.'] }
  const t = r.tips
  if (r.kcal < r.goal - 250) t.push(`Si tout est noté, tu manges nettement moins que prévu. Ajoute une collation${p.feeding !== 'non' ? ', ton corps en a besoin pour le lait' : ''}.`)
  if (r.protein < r.proteinGoal * 0.8) t.push('Ajoute une source de protéines à un repas : œufs, poisson, légumineuses, yaourt ou tofu, selon ton régime.')
  if (drank.length >= 3 && r.water < planFor(d, today).waterMl * 0.75) t.push(`Garde une bouteille d'eau à portée${p.feeding === 'non' ? '' : ', surtout pendant les tétées'}.`)
  if (r.kcal > r.goal + 200) t.push('Un peu au-dessus de ton objectif cette semaine. Une assiette à moitié de légumes suffit souvent à revenir.')
  if (p.move && !minutes) t.push('Aucune activité notée. Une seule petite marche suffit pour reprendre.')
  if (!t.length) t.push('Belle semaine. Continue comme ça.')
  return { ...r, tips: t.slice(0, 2) }
}

/** Repas à refaire d'un geste : les plus fréquents des 60 derniers jours, puis les plus récents. */
export function usual(meals: Meal[], today = isoDate(), max = 5): Meal[] {
  const by = new Map<string, { n: number; m: Meal }>()
  for (const m of meals) {
    const k = m.title.trim().toLowerCase()
    if (m.demo || !k || !m.items.length || m.date < addDays(today, -60)) continue
    const old = by.get(k)
    by.set(k, { n: (old?.n ?? 0) + 1, m: old && old.m.date > m.date ? old.m : m })
  }
  return [...by.values()].sort((a, b) => b.n - a.n || b.m.date.localeCompare(a.m.date)).slice(0, max).map((x) => x.m)
}

/** Tout est sur le téléphone : un rappel par mois, à partir de deux semaines d'usage. */
export function needsBackup(d: Data, today = isoDate()): boolean {
  if (d.backedUp) return d.backedUp <= addDays(today, -30)
  const first = [...d.meals, ...d.weights].map((x) => x.date).sort()[0]
  return !!first && first <= addDays(today, -14)
}

/** Jeûne de nuit : jamais pendant l'allaitement, la récupération ou en poids trop bas. */
export const canFast = (d: Data, today = isoDate()) => {
  const p = d.profile!
  return p.feeding === 'non' && !planFor(d, today).recovery && bmi(latestWeight(d.weights, p.weight), p.height) >= 18.5
}
export function fastNow(f: { hours: number; start: number }, hour = new Date().getHours()) {
  const end = f.start + 24 - f.hours
  return hour >= f.start && hour < end ? { eating: true, at: end } : { eating: false, at: f.start }
}
