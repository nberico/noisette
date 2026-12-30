import { expect, test } from 'vitest'
import { baseOf, byName, parseFoods } from './foods'
import { localRecipes } from './recipes'
import type { Profile } from './types'

test('dictée sans virgules', () => {
  expect(parseFoods('tomates courgettes trois œufs un reste de poulet et du fromage râpé')).toEqual(['Tomate', 'Courgette', 'Œufs', 'Poulet', 'Fromage râpé'])
})
test('le nom le plus long gagne', () => {
  expect(parseFoods("j'ai des patates douces du lait de coco et des haricots rouges")).toEqual(['Patate douce', 'Lait de coco', 'Haricots rouges'])
})
test('inconnus gardés avec accents, doublons retirés, pâté ≠ pâtes', () => {
  expect(parseFoods('du pâté de campagne, tomates, tomate, un gratin de courgettes et des pâtes')).toEqual(['Pâté de campagne', 'Tomate', 'Gratin', 'Courgette', 'Pâtes'])
})
test('phrase de remplissage', () => {
  expect(parseFoods('euh il me reste encore')).toEqual([])
  expect(parseFoods('')).toEqual([])
})
test('famille', () => {
  expect(baseOf('Cabillaud')?.name).toBe('Poisson blanc')
  expect(baseOf('oeufs')).toBe(byName.get('Œufs'))
})

const p = { diet: [] as string[], allergies: '' } as Profile
const o = { people: 2, minutes: 60, moment: 'repas' as const }
test('recettes : la plus complète d’abord, manques signalés', () => {
  const r = localRecipes(['Œufs', 'Courgette', 'Fromage râpé'], p, o)
  expect(r[0].title).toBe('Omelette aux légumes')
  expect(r[0].ingredients.every((i) => i.have)).toBe(true)
  expect(r[0].per.kcal).toBeGreaterThan(200)
  expect(r.length).toBeGreaterThan(1)
})
test('recettes : frigo vide ou inconnu, rien', () => {
  expect(localRecipes([], p, o)).toEqual([])
  expect(localRecipes(['Pâté de campagne'], p, o)).toEqual([])
})
const all = [...byName.keys()]
test('recettes : régimes et allergies respectés', () => {
  const tags = (x: Partial<Profile>) => localRecipes(all, { ...p, ...x }, o, 99).flatMap((r) => r.ingredients.flatMap((i) => baseOf(i.name)?.tags ?? []))
  expect(tags({ diet: ['végétarien'] })).not.toContain('viande')
  expect(tags({ diet: ['sans porc'] })).not.toContain('porc')
  expect(tags({ diet: ['sans gluten'] })).not.toContain('gluten')
  expect(tags({ diet: ['sans lactose'] })).not.toContain('lait')
  expect(tags({ allergies: 'APLV pour bébé, œufs' })).not.toContain('lait')
  expect(tags({ allergies: 'APLV pour bébé, œufs' })).not.toContain('oeuf')
  expect(tags({ allergies: 'fruits à coque' })).not.toContain('coque')
  expect(localRecipes(all, { ...p, allergies: 'tomate' }, o, 99).flatMap((r) => r.ingredients.map((i) => i.name)).filter((n) => /tomate/i.test(n))).toEqual([])
})
test('recettes : temps et moment', () => {
  expect(localRecipes(all, p, { ...o, minutes: 15 }, 99).every((r) => r.minutes <= 15)).toBe(true)
  expect(localRecipes(all, p, { ...o, moment: 'leger' }, 99).map((r) => r.title)).toContain('Porridge aux fruits')
})
