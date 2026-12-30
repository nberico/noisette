import { expect, test } from 'vitest'
import { addDays } from './nutrition'
import { cheers, ledger, monday, OUTFITS, remember, trail } from './reward'
import { type Data, EMPTY, type Profile } from './types'

const today = '2026-12-30' // mercredi
const p = { goal: 'perdre', weight: 72, target: 66, babyBirth: '', height: 165 } as Profile
const on = (ns: number[], o: Partial<Data> = {}): Data => ({ ...EMPTY, profile: p, moves: ns.map((n) => ({ id: 'm' + n, date: addDays(today, -n), kind: 'marche', minutes: 10 })), ...o })
const meal = (n: number, demo = false) => ({ id: 'r' + n, date: today, slot: 'Dîner' as const, title: '', items: [], demo })

test('4 gestes, sans démo', () => {
  const d = on([0], { meals: [meal(1), meal(2), meal(3)], water: { [today]: 1500 } })
  expect(ledger(d, today).total).toBe(4)
  expect(ledger({ ...EMPTY, meals: [meal(1, true)] }, today).total).toBe(0)
  expect(ledger({ ...EMPTY, steps: { [today]: 5000, '2026-12-29': 4000 } }, today).total).toBe(1)
})
test('série : un jour manqué passe, deux non, aujourd’hui ne compte pas contre elle', () => {
  expect(ledger(on([0, 1, 3, 4]), today).streak).toBe(4)
  expect(ledger(on([1, 2]), today).streak).toBe(2)
  expect(ledger(on([0, 3, 4]), today).streak).toBe(1)
  expect(ledger(on([]), today).streak).toBe(0)
})
test('semaine dorée : 5 jours du lundi au dimanche', () => {
  expect(monday(today)).toBe('2026-12-28'); expect(monday('2027-01-03')).toBe('2026-12-28')
  const l = ledger(on([3, 4, 5, 6, 7]), today)
  expect(l.golden).toEqual(['2026-12-21']); expect(l.total).toBe(10)
})
test('chemin : étapes acquises même si le poids remonte', () => {
  const w = (...kg: number[]) => on([], { weights: kg.map((k, i) => ({ date: addDays(today, i * 14 - 60), kg: k })) })
  expect(trail(w(72))).toMatchObject({ steps: 6, reached: 0, at: 0 })
  expect(trail(w(72, 70, 71))).toMatchObject({ steps: 6, reached: 2 })
  expect(trail(w(72, 66))).toMatchObject({ reached: 6, at: 1, left: 0 })
  expect(trail({ ...w(72), profile: { ...p, goal: 'mieux' } })).toBeNull()
})
test('fêtes : pas de fête pour une perte trop rapide', () => {
  const at = (kg: number) => on([], { weights: [{ date: addDays(today, -21), kg: 72 }, { date: today, kg }] })
  expect(cheers(at(71), today).map((c) => c.id)).toEqual(['etape:66:1'])
  expect(cheers(at(69), today)).toEqual([])
  expect(cheers(on([0, 1, 2, 3, 4, 5, 6]), today)[0].outfit).toBe(OUTFITS[0])
})
test('mémoire des fêtes', () => expect(remember(['jour:2026-12-29', 'serie:7'], ['jour:' + today, 'serie:7'], today)).toEqual(['serie:7', 'jour:' + today]))
