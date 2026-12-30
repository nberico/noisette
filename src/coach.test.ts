import { expect, test } from 'vitest'
import { canFast, fastNow, needsBackup, planFor, review, tuning, usual } from './coach'
import { addDays } from './nutrition'
import { type Data, EMPTY, type Profile } from './types'

const today = '2026-12-30'
const p = { name: 'A', goal: 'perdre', age: 32, height: 165, weight: 75, target: 65, babyBirth: '2026-08-01', feeding: 'exclusif', feeds: 8, pumps: false,
  activity: 'leger', obstacles: [], pace: 'doux', diet: [], allergies: '', tone: 'douce', pet: 'N' } as Profile
const meal = (date: string, kcal: number) => ({ id: date, date, slot: 'Dîner' as const, title: '', items: [{ name: 'x', grams: 1, kcal, protein: 90, carbs: 0, fat: 0 }] })
/** 28 jours de repas à kcal et une perte de perWeek kg par semaine. */
const make = (kcal: number, perWeek: number, o: Partial<Profile> = {}): Data => ({ ...EMPTY, profile: { ...p, ...o },
  weights: [28, 21, 14, 7, 0].map((n) => ({ date: addDays(today, -n), kg: 75 - ((28 - n) / 7) * perWeek })),
  meals: Array.from({ length: 28 }, (_, i) => meal(addDays(today, -1 - i), kcal)) })
const spent = planFor(make(0, 0), today).maintenance

test('ajustement : rien si la perte suit le modèle', () => expect(tuning(make(spent - 220, 0.2), today)).toBeNull())
test('ajustement : hausse quand elle perd plus vite, plafonnée', () => {
  const r = tuning(make(spent, 0.4), today)!
  expect(r).toMatchObject({ adjust: expect.any(Number) })
  if ('adjust' in r) { expect(r.adjust).toBeGreaterThan(150); expect(r.adjust).toBeLessThanOrEqual(250); expect(r.after).toBeGreaterThan(r.before) }
})
test('ajustement : baisse limitée à 100, jamais si la perte est rapide', () => {
  const slow = tuning(make(spent - 700, 0), today)
  expect(slow && 'adjust' in slow && slow.adjust).toBe(-100)
  expect(slow && 'after' in slow && slow.after).toBeGreaterThanOrEqual(1800)
  expect(tuning(make(1100, 0.7), today)).toBeNull()
})
test('ajustement : attend assez de données', () => {
  const d = make(spent, 0.4)
  expect(tuning({ ...d, weights: d.weights.slice(2) }, today)).toHaveProperty('need')
  expect(tuning({ ...d, meals: d.meals.slice(0, 12) }, today)).toHaveProperty('need')
  expect(tuning({ ...d, meals: d.meals.map((m) => ({ ...m, demo: true })) }, today)).toHaveProperty('need')
  expect(tuning({ ...d, since: addDays(today, -10) }, today)).toHaveProperty('need')
  expect(tuning({ ...d, adjustedOn: addDays(today, -5) }, today)).toBeNull()
})
test('minimum de la sage-femme', () => {
  expect(planFor(make(0, 0, { minKcal: 2200 }), today).kcal).toBeGreaterThanOrEqual(Math.min(2200, spent - 5))
  expect(planFor(make(0, 0, { minKcal: 1000 }), today).kcal).toBe(planFor(make(0, 0), today).kcal)
})
test('bilan : deux conseils au plus, manger assez en premier', () => {
  expect(review(EMPTY_WITH, today).tips).toHaveLength(1)
  const low = review({ ...make(1200, 0.2), water: { '2026-12-29': 250, '2026-12-28': 250, '2026-12-27': 250 } }, today)
  expect(low.tips[0]).toMatch(/collation/); expect(low.tips.length).toBeLessThanOrEqual(2)
  expect(review(make(planFor(make(0, 0), today).kcal, 0.2), today).tips[0]).toMatch(/Belle/)
})
const EMPTY_WITH: Data = { ...EMPTY, profile: p }
test('repas habituels : fréquents puis récents, sans doublon ni démo', () => {
  const m = (title: string, n: number, o = {}) => ({ ...meal(addDays(today, -n), 300), title, ...o })
  const r = usual([m('Porridge', 9), m('porridge ', 2), m('Riz', 1), m('Pâtes', 3), m('Démo', 0, { demo: true }), m('Vieux', 70), m('', 1)], today)
  expect(r.map((x) => x.title)).toEqual(['porridge ', 'Riz', 'Pâtes'])
})
test('sauvegarde : après 14 jours, puis chaque mois', () => {
  const at = (n: number, o = {}) => ({ ...EMPTY, meals: [meal(addDays(today, -n), 1)], ...o })
  expect(needsBackup(EMPTY, today)).toBe(false)
  expect(needsBackup(at(5), today)).toBe(false)
  expect(needsBackup(at(14), today)).toBe(true)
  expect(needsBackup(at(90, { backedUp: addDays(today, -10) }), today)).toBe(false)
  expect(needsBackup(at(90, { backedUp: addDays(today, -30) }), today)).toBe(true)
})
test('jeûne : après sevrage seulement', () => {
  expect(canFast(make(0, 0), today)).toBe(false)
  expect(canFast(make(0, 0, { feeding: 'non' }), today)).toBe(true)
  expect(canFast(make(0, 0, { feeding: 'non', babyBirth: '2026-12-01' }), today)).toBe(false)
  expect(fastNow({ hours: 14, start: 10 }, 12)).toEqual({ eating: true, at: 20 })
  expect(fastNow({ hours: 14, start: 10 }, 20)).toEqual({ eating: false, at: 10 })
  expect(fastNow({ hours: 12, start: 8 }, 7)).toEqual({ eating: false, at: 8 })
})
