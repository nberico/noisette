import { plannedKcal } from './move'
import type { Activity, Food, Profile, Pump, Weight } from './types'

/**
 * Coût complet du lait en allaitement exclusif (EFSA 2013 : 670 kcal/jour).
 * Le « + 500 » habituel a déjà retiré 170 kcal prises sur les réserves :
 * y ajouter notre déficit compterait la perte de poids deux fois.
 */
const MILK_EXCLUSIVE = 670
/** Après 6 mois, avec la diversification (FAO/OMS 2001 : 460 kcal/jour). */
const MILK_AFTER_6_MONTHS = 460
/** Ordre de grandeur : 670 kcal pour 8 séances environ. */
const KCAL_PER_FEED = 80
/** Lait à 0,67 kcal/ml, produit avec 80 % d'efficacité (FAO/OMS 2001). */
const KCAL_PER_ML = 0.84
/** Fourchettes FAO/OMS : 1,40-1,69 peu active, 1,70-1,99 active. Le choix dans la fourchette est le nôtre. */
const ACTIVITY: Record<Activity, number> = { calme: 1.4, leger: 1.5, actif: 1.7, tres: 1.9 }

/** Choix prudents de l'app, à valider avec un professionnel de santé. */
const FLOOR_FEEDING = 1800
const FLOOR = 1400
const RECOVERY_WEEKS = 8
export const maxDeficit = (feeding: boolean) => (feeding ? 300 : 450)
/**
 * Effort total, repas et activité ensemble. En allaitement : 500 kcal/jour, comme l'essai
 * de Lovelady (2000, femmes en surpoids). Sinon 550, soit 0,5 kg par semaine.
 */
export const maxTotal = (feeding: boolean) => (feeding ? 500 : 550)
/** Énergie d'un kilo de poids corporel : approximation courante. */
const KCAL_PER_KG = 7700

export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  return isoDate(new Date(y, m - 1, d + n))
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2
/** Poids le plus bas que l'app accepte comme objectif (IMC 18,5). */
export const minTarget = (cm: number) => Math.ceil(18.5 * (cm / 100) ** 2 * 10) / 10

const underSixMonths = (birth: string, today: string) => !birth || today < addDays(birth, 183)

export function milkKcal(p: Pick<Profile, 'feeding' | 'feeds' | 'babyBirth'>, pumps: Pump[], today = isoDate()): number {
  if (p.feeding === 'non') return 0
  const full = underSixMonths(p.babyBirth, today) ? MILK_EXCLUSIVE : MILK_AFTER_6_MONTHS
  const ml = (stock: boolean) => pumps.filter((x) => x.stock === stock).reduce((s, x) => s + x.ml, 0)
  // En exclusif, le lait tiré que bébé boit est déjà compté dans le forfait.
  const baby =
    p.feeding === 'exclusif'
      ? full
      : Math.min(MILK_EXCLUSIVE, (p.feeding === 'partiel' ? p.feeds * KCAL_PER_FEED : 0) + ml(false) * KCAL_PER_ML)
  return Math.round(baby + ml(true) * KCAL_PER_ML)
}

export interface Plan {
  kcal: number; maintenance: number; milk: number; deficit: number; weeklyKg: number
  protein: number; carbs: number; fat: number; waterMl: number; recovery: boolean; floored: boolean
  /** Mode date : déficit qu'il faudrait pour tenir la date, avant plafonds. */
  needed: number
  /** Date estimée du poids visé, au déficit réellement appliqué. */
  eta: string | null
  /** Activité prévue, en moyenne par jour. */
  planned: number
  /** Effort total prévu par jour, repas et activité. */
  total: number
  /** Activité du jour à remanger pour ne pas dépasser l'effort maximal. */
  eatBack: number
  /** Mode date : kcal que l'activité pourrait encore apporter chaque jour. */
  gap: number
  /** Date la plus proche à l'effort total maximal. */
  best: string | null
  /** Mode date : la date choisie est passée ou trop proche. */
  late: boolean
}

export function plan(p: Profile, kg: number, pumps: Pump[], today = isoDate(), active = 0): Plan {
  const bmr = 10 * kg + 6.25 * p.height - 5 * p.age - 161 // Mifflin-St Jeor, femme
  const base = bmr * ACTIVITY[p.activity] + (p.adjust ?? 0)
  const milk = milkKcal(p, pumps, today)
  const maintenance = base + milk
  const feeding = p.feeding !== 'non'
  const recoveryEnd = p.babyBirth ? addDays(p.babyBirth, RECOVERY_WEEKS * 7) : today
  const recovery = today < recoveryEnd
  const start = recovery ? recoveryEnd : today
  const toLose = p.goal === 'perdre' && bmi(kg, p.height) > 18.5 ? Math.max(0, kg - p.target) : 0
  const max = maxDeficit(feeding)
  const daysLeft = p.targetDate ? daysBetween(start, p.targetDate) : 0
  const needed = p.pace === 'date' && toLose && daysLeft > 0 ? (toLose * KCAL_PER_KG) / daysLeft : 0
  const cap = maxTotal(feeding)
  const planned = Math.min(plannedKcal(p.move, kg, p.activity), cap)
  const pace = { maintien: 0, doux: 150, modere: max, date: daysLeft > 0 ? Math.min(Math.max(0, needed - planned), max) : 150 }[p.pace]
  const wanted = toLose ? pace : 0
  const asked = recovery ? 0 : wanted
  const floor = Math.min(Math.max(feeding ? FLOOR_FEEDING : FLOOR, p.minKcal ?? 0), maintenance)
  const meals = Math.round(Math.max(maintenance - asked, floor) / 10) * 10
  const deficit = Math.max(0, Math.round(maintenance - meals))
  const losing = toLose > 0 && p.pace !== 'maintien'
  // Ce que l'activité peut creuser aujourd'hui ; le surplus se remange.
  const room = losing && !recovery ? cap - Math.min(asked, maintenance - floor) : 0
  const eatBack = Math.round(Math.max(0, active - room) / 10) * 10
  const kcal = meals + eatBack
  const food = Math.min(wanted, maintenance - floor)
  const steady = losing ? Math.min(cap, food + planned) : 0
  const eta = steady >= 10 ? addDays(start, Math.ceil((toLose * KCAL_PER_KG) / steady)) : null
  // EFSA : + 19 g en allaitement complet jusqu'à 6 mois, + 13 g ensuite ou en partiel.
  const protein = Math.round(kg * 1.2 + (!feeding ? 0 : milk >= 500 && underSixMonths(p.babyBirth, today) ? 19 : 13))
  const fat = Math.round((kcal * 0.35) / 9)
  return {
    kcal, maintenance: Math.round(maintenance), milk, deficit, weeklyKg: (steady * 7) / KCAL_PER_KG,
    protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4),
    waterMl: 1600 + Math.round((Math.min(milk, MILK_EXCLUSIVE) / MILK_EXCLUSIVE) * 7) * 100,
    recovery, floored: wanted > 0 && maintenance - wanted < floor,
    needed: Math.round(needed), eta, planned, total: Math.round(steady), eatBack,
    gap: Math.max(0, Math.round(Math.min(needed, cap) - steady)),
    best: losing ? addDays(start, Math.ceil((toLose * KCAL_PER_KG) / cap)) : null,
    late: p.pace === 'date' && toLose > 0 && (daysLeft <= 0 || needed > steady + 1),
  }
}

/**
 * Perte de plus de 0,5 kg par semaine sur 2 à 6 semaines.
 * Le premier mois ne compte pas : le corps élimine surtout de l'eau.
 */
export function losingFast(ws: Weight[], babyBirth: string, today = isoDate()): boolean {
  const s = [...ws].sort((a, b) => a.date.localeCompare(b.date))
  const last = s[s.length - 1]
  if (!last || last.date < addDays(today, -14)) return false
  const first = s.find((w) => w.date >= addDays(last.date, -42) && (!babyBirth || w.date >= addDays(babyBirth, 28)))
  const days = first ? daysBetween(first.date, last.date) : 0
  return days >= 14 && ((first!.kg - last.kg) / days) * 7 > 0.5
}

export const sum = (items: Food[]) =>
  items.reduce(
    (t, i) => ({ kcal: t.kcal + i.kcal, protein: t.protein + i.protein, carbs: t.carbs + i.carbs, fat: t.fat + i.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )

export function rescale(f: Food, grams: number): Food {
  if (f.grams <= 0) return { ...f, grams }
  const k = grams / f.grams
  const r = (n: number) => Math.round(n * k * 10) / 10
  return { ...f, grams, kcal: Math.round(f.kcal * k), protein: r(f.protein), carbs: r(f.carbs), fat: r(f.fat) }
}

export const latestWeight = (ws: Weight[], fallback: number) =>
  ws.length ? [...ws].sort((a, b) => a.date.localeCompare(b.date))[ws.length - 1].kg : fallback
