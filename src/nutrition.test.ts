import { expect, test } from 'vitest'
import { addDays, losingFast, milkKcal, minTarget, plan, rescale } from './nutrition'
import type { Profile, Pump } from './types'

const base: Profile = {
  name: 'Test', goal: 'perdre', age: 30, height: 165, weight: 72, target: 62, babyBirth: '2026-09-01',
  feeding: 'exclusif', feeds: 2, pumps: true, activity: 'leger', obstacles: [], pace: 'modere', diet: [],
  allergies: '', tone: 'douce', pet: 'Noisette',
}
const today = '2026-12-30'
const pump = (ml: number, stock: boolean): Pump => ({ id: 'x', date: today, ml, stock })

test('exclusif : 670 kcal, le tirage bu par bébé ne compte pas deux fois', () => {
  expect(milkKcal(base, [], today)).toBe(670)
  expect(milkKcal(base, [pump(200, false)], today)).toBe(670)
  expect(milkKcal(base, [pump(200, true)], today)).toBe(838)
})
test('partiel : tétées + tirages, plafonné à 670 hors stock', () => {
  const p: Profile = { ...base, feeding: 'partiel' }
  expect(milkKcal(p, [], today)).toBe(160)
  expect(milkKcal(p, [pump(100, false)], today)).toBe(244)
  expect(milkKcal(p, [pump(2000, false)], today)).toBe(670)
})
test('tirage seul et arrêt', () => {
  expect(milkKcal({ ...base, feeding: 'tirage' }, [pump(400, false)], today)).toBe(336)
  expect(milkKcal({ ...base, feeding: 'non' }, [pump(400, true)], today)).toBe(0)
})
test('après 6 mois : 460 kcal et + 13 g de protéines', () => {
  const p: Profile = { ...base, babyBirth: '2026-06-01' }
  expect(milkKcal(p, [], today)).toBe(460)
  expect(plan(base, 72, [], today).protein - plan(p, 72, [], today).protein).toBe(6)
})
test('un seul déficit : il part du coût complet du lait', () => {
  const r = plan(base, 72, [], today)
  expect(r.maintenance - r.milk).toBe(2160)
  expect(Math.abs(r.deficit - 300)).toBeLessThanOrEqual(5)
})
test('perte trop rapide', () => {
  const w = (date: string, kg: number) => ({ id: date, date, kg })
  expect(losingFast([w('2026-12-09', 72), w('2026-12-30', 70)], '2026-09-01', today)).toBe(true)
  expect(losingFast([w('2026-12-09', 72), w('2026-12-30', 71)], '2026-09-01', today)).toBe(false)
  // Moins de deux semaines, premier mois, pesées anciennes : pas d'alerte.
  expect(losingFast([w('2026-12-24', 72), w('2026-12-30', 70)], '2026-09-01', today)).toBe(false)
  expect(losingFast([w('2026-12-09', 72), w('2026-12-30', 68)], '2026-12-01', today)).toBe(false)
  expect(losingFast([w('2026-10-09', 72), w('2026-10-30', 68)], '2026-08-01', today)).toBe(false)
  expect(losingFast([], '', today)).toBe(false)
})
test('objectif = maintien - déficit', () => {
  const r = plan(base, 72, [], today)
  // BMR 1440,25 x 1,5 + 670 = 2830 ; - 300
  expect(r.maintenance).toBe(2830)
  expect(r.kcal).toBe(2530)
})
test('aucun déficit dans les 8 semaines après la naissance', () => {
  const r = plan({ ...base, babyBirth: '2026-12-01' }, 72, [], today)
  expect(r.recovery).toBe(true)
  expect(r.deficit).toBeLessThan(6)
})
test('plancher de 1800 kcal en allaitement', () => {
  const r = plan({ ...base, feeding: 'partiel', activity: 'calme', target: 55 }, 60, [], today)
  expect(r.kcal).toBe(1800)
  expect(r.floored).toBe(true)
})
test('pas de déficit une fois le poids visé atteint', () => {
  expect(plan(base, 62, [], today).deficit).toBeLessThan(6)
})
test('IMC minimal, proportion et dates', () => {
  expect(minTarget(165)).toBe(50.4)
  expect(rescale({ name: 'riz', grams: 100, kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }, 200).kcal).toBe(260)
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
})

const dated = (targetDate: string, x: Partial<Profile> = {}): Profile => ({ ...base, pace: 'date', targetDate, ...x })
test('date cible tenable : le déficit découle du poids et de la durée', () => {
  // 5 kg x 7700 / 365 jours = 105 kcal/jour
  const r = plan(dated('2027-12-30', { target: 67 }), 72, [], today)
  expect(r.needed).toBe(105)
  expect(Math.abs(r.deficit - 105)).toBeLessThanOrEqual(5)
  expect(r.late).toBe(false)
  expect(r.eta).toBe('2027-12-30')
})
test('date trop proche : plafond gardé et date réaliste proposée', () => {
  const r = plan(dated('2027-02-28'), 72, [], today)
  expect(r.late).toBe(true)
  expect(r.deficit).toBeLessThanOrEqual(305)
  // 10 kg x 7700 / 300 = 257 jours
  expect(r.eta).toBe(addDays(today, 257))
})
test('le déficit se recalcule après une pesée en avance', () => {
  const p = dated('2027-12-30', { target: 67 })
  expect(plan(p, 70, [], today).needed).toBeLessThan(plan(p, 72, [], today).needed)
})
test('date passée : rythme doux, signalé', () => {
  const r = plan(dated('2026-12-01'), 72, [], today)
  expect(r.late).toBe(true)
  expect(Math.abs(r.deficit - 150)).toBeLessThanOrEqual(5)
})
test('récupération : le compte à rebours démarre après les 8 semaines', () => {
  const r = plan(dated('2027-12-30', { target: 67, babyBirth: '2026-12-16' }), 72, [], today)
  expect(r.recovery).toBe(true)
  expect(r.deficit).toBeLessThan(6)
  expect(r.eta).toBe('2027-12-30')
})
test('une fois le poids visé atteint, plus de date estimée', () => {
  const r = plan(dated('2027-12-30'), 62, [], today)
  expect([r.eta, r.late, r.needed]).toEqual([null, false, 0])
})
