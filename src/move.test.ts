import { expect, test } from 'vitest'
import { dayKcal, parseMove, plannedKcal, sessionKcal, walkMinutes } from './move'
import { plan } from './nutrition'
import type { Move, Profile } from './types'

test.each([
  ["j'ai fait une demi-heure de badminton", 'badminton', 30],
  ['45 minutes de marche avec la poussette', 'poussette', 45],
  ["trois quarts d'heure de vélo", 'velo', 45],
  ['une heure et demie de randonnée', 'rando', 90],
  ['1h15 de natation', 'natation', 75],
  ['1 heure 15 de piscine', 'natation', 75],
  ['deux heures de marche', 'marche', 120],
  ["un quart d'heure de yoga", 'yoga', 15],
  ['vingt-cinq minutes de marche rapide', 'rapide', 25],
  ['quarante cinq minutes de tennis de table', 'pingpong', 45],
  ["vélo d'appartement 20 min", 'velo-int', 20],
  ['une heure de tennis', 'tennis', 60],
  ['une heure et quart de danse', 'danse', 75],
])('dictée : %s', (t, kind, minutes) => expect(parseMove(t)).toEqual({ kind, minutes }))
test('dictée incomplète', () => {
  expect(parseMove('du badminton')).toEqual({ kind: 'badminton', minutes: undefined })
  expect(parseMove('bonjour')).toEqual({ kind: undefined, minutes: undefined })
})
const mv = (kind: string, minutes: number): Move => ({ id: kind, date: '2026-12-30', kind, minutes })
test('dépense nette', () => {
  // (5,5 - 1) x 70 kg x 0,5 h
  expect(sessionKcal('badminton', 30, 70)).toBeCloseTo(157.5)
  expect(dayKcal([mv('badminton', 30)], 0, 70, 'calme')).toBe(158)
  expect(walkMinutes(200, 70)).toBe(65)
})
test('les pas d’une marche notée ne comptent pas deux fois, ni les pas habituels', () => {
  const walk = dayKcal([mv('marche', 30)], 0, 70, 'calme')
  expect(dayKcal([mv('marche', 30)], 6000, 70, 'calme')).toBe(walk)
  expect(dayKcal([], 6000, 70, 'calme')).toBe(walk)
  expect(dayKcal([], 3000, 70, 'calme')).toBe(0)
})
const p: Profile = {
  name: 'T', goal: 'perdre', age: 30, height: 165, weight: 72, target: 62, babyBirth: '2026-09-01', feeding: 'exclusif', feeds: 2,
  pumps: false, activity: 'calme', obstacles: [], pace: 'modere', diet: [], allergies: '', tone: 'douce', pet: 'N',
}
const day = '2026-12-30'
const prog = { kind: 'poussette', minutes: 45, days: 5, steps: 0 }
test('le programme avance la date sans baisser les repas', () => {
  const a = plan(p, 72, [], day), b = plan({ ...p, move: prog }, 72, [], day)
  expect(plannedKcal(prog, 72, 'calme')).toBe(108)
  expect(b.kcal).toBe(a.kcal)
  expect(b.eta! < a.eta!).toBe(true)
})
test('plafond : 500 kcal en tout en allaitement', () => {
  const r = plan({ ...p, move: { ...prog, minutes: 120, days: 7 } }, 72, [], day)
  expect(r.total).toBe(500)
  expect(r.weeklyKg).toBeLessThan(0.5)
})
test('activité du jour : au-delà du plafond, à remanger', () => {
  const a = plan(p, 72, [], day)
  expect(plan(p, 72, [], day, 150).kcal).toBe(a.kcal)
  expect(plan(p, 72, [], day, 400).eatBack).toBe(200)
  expect(plan(p, 72, [], day, 400).kcal - a.kcal).toBe(200)
})
test('récupération ou stabilisation : toute l’activité est à remanger', () => {
  expect(plan({ ...p, babyBirth: '2026-12-15' }, 72, [], day, 100).eatBack).toBe(100)
  expect(plan({ ...p, goal: 'stabiliser' } as Profile, 72, [], day, 100).eatBack).toBe(100)
})
test('date : l’activité couvre d’abord l’effort, puis les repas', () => {
  const x: Profile = { ...p, target: 67, pace: 'date', targetDate: '2027-12-30' }
  const a = plan(x, 72, [], day), b = plan({ ...x, move: prog }, 72, [], day)
  expect(b.kcal).toBeGreaterThan(a.kcal)
  expect(b.late).toBe(false)
})
test('date trop proche : indique ce que l’activité peut encore gagner', () => {
  const r = plan({ ...p, pace: 'date', targetDate: '2027-06-01' }, 72, [], day)
  expect(r.late).toBe(true)
  expect(r.gap).toBe(200)
  // 77 000 / 500 = 154 jours
  expect(r.best).toBe('2027-06-02')
})
