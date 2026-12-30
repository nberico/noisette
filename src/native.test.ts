import { expect, test } from 'vitest'
import { mergeHealth } from './health'
import { planning } from './remind'
import { toFood } from './scan'
import { EMPTY } from './types'

const day = '2026-12-30'
const none = { steps: {}, moves: [], weights: [] }
test('Santé Connect : ajoute sans doublon ni écrasement', () => {
  const d = { ...EMPTY, ignored: ['sc:9'], moves: [{ id: 'a', date: day, kind: 'badminton', minutes: 30 }], weights: [{ date: day, kg: 70 }] } as typeof EMPTY
  const h = { steps: { [day]: 4000 }, weights: [{ date: day, kg: 71 }, { date: '2026-12-29', kg: 70.4 }, { date: '2026-12-29', kg: 70.2 }],
    moves: [{ id: 'sc:1', date: day, kind: 'badminton', minutes: 32 }, { id: 'sc:2', date: day, kind: 'marche', minutes: 20 }, { id: 'sc:9', date: day, kind: 'yoga', minutes: 20 }] }
  const r = mergeHealth(d, h)
  expect(r.moves.map((m) => m.id)).toEqual(['a', 'sc:2'])
  expect(r.weights.map((w) => w.kg)).toEqual([70, 70.2])
  expect(r.steps[day]).toBe(4000)
  expect(mergeHealth(r, h)).toEqual(r)
  expect(mergeHealth(r, none)).toEqual(r)
})
test('rappels', () => {
  expect(planning({ water: false, meals: false, weigh: false }, 'N')).toEqual([])
  const all = planning({ water: true, meals: true, weigh: true }, 'N')
  expect(new Set(all.map((x) => x.id)).size).toBe(6)
  expect(all[5].schedule.on).toEqual({ hour: 8, minute: 0, weekday: 2 })
})
test('produit scanné', () => {
  const nutriments = { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 }
  expect(toFood({ product: { product_name: 'Pâte', brands: 'A,B', serving_quantity: '15', nutriments } })).toEqual({ name: 'Pâte, A', grams: 15, kcal: 81, protein: 0.9, carbs: 8.6, fat: 4.6 })
  expect(toFood({ product: { product_name: 'Eau', nutriments: { energy_100g: 418.4 } } })?.kcal).toBe(100)
  expect(toFood({ product: { product_name: 'X', nutriments: {} } })).toBeNull()
  expect(toFood({})).toBeNull()
})
