import { byName, baseOf, key, type Base } from './foods'
import type { Profile, Recipe } from './types'

export interface Want { people: number; minutes: number; moment: 'repas' | 'leger' }

/** Une place dans la recette : un aliment ou ses remplaçants, en grammes par personne. */
type Part = [names: string, grams: number, optional?: 1]
interface Card { t: string; min: number; light?: 1; parts: Part[]; steps: string[] }

const FRUIT = 'Banane|Pomme|Poire|Fruits rouges|Fraises|Kiwi|Orange'
const OIL: Part = ["Huile d'olive", 8]
const BOOK: Card[] = [
  { t: 'Omelette aux légumes', min: 15, parts: [['Œufs', 130], ['Courgette|Champignons|Épinards|Tomate|Poivron|Poireau', 150], ['Emmental râpé|Chèvre|Feta', 20, 1], OIL],
    steps: ['Coupe les légumes en petits morceaux et fais-les revenir 6 à 8 minutes dans l’huile.', 'Bats les œufs avec un peu de sel et de poivre, puis verse-les sur les légumes.', 'Ajoute le fromage si tu en as. Cuis à feu moyen jusqu’à ce que l’omelette soit prise.'] },
  { t: 'Pâtes tomate et thon', min: 15, parts: [['Pâtes', 80], ['Tomates concassées|Tomate', 150], ['Thon en boîte|Sardines', 70], ['Oignon', 30, 1], OIL],
    steps: ['Fais cuire les pâtes selon le paquet.', 'Pendant ce temps, fais mijoter la tomate avec l’oignon et l’huile 8 minutes.', 'Ajoute le poisson égoutté, puis les pâtes. Mélange et sers.'] },
  { t: 'Riz sauté complet', min: 25, parts: [['Riz', 70], ['Poulet|Crevettes|Tofu|Œufs', 120], ['Carotte|Poivron|Brocoli|Petits pois|Haricots verts|Courgette', 150], ['Oignon', 30, 1], OIL],
    steps: ['Fais cuire le riz.', 'Coupe le reste en petits morceaux. Fais-le revenir dans l’huile, à cœur pour la viande.', 'Ajoute le riz égoutté et fais sauter 2 minutes.'] },
  { t: 'Dahl de lentilles au coco', min: 30, parts: [['Lentilles', 70], ['Lait de coco', 80], ['Tomates concassées|Tomate', 100, 1], ['Oignon', 40, 1], ['Riz', 40, 1]],
    steps: ['Rince les lentilles. Fais revenir l’oignon si tu en as.', 'Ajoute les lentilles, la tomate, le lait de coco et deux verres d’eau.', 'Laisse mijoter jusqu’à ce que ce soit fondant. Sers avec du riz.'] },
  { t: 'Poisson et légumes au four', min: 40, parts: [['Saumon|Poisson blanc', 130], ['Pomme de terre|Patate douce', 200], ['Brocoli|Haricots verts|Courgette|Poireau|Tomate', 180], ['Citron', 20, 1], OIL],
    steps: ['Préchauffe le four à 200 °C. Coupe les pommes de terre en petits cubes et enfourne-les 15 minutes avec l’huile.', 'Ajoute les autres légumes et le poisson.', 'Poursuis 15 minutes, jusqu’à ce que le poisson soit cuit à cœur.'] },
  { t: 'Salade de pois chiches', min: 10, parts: [['Pois chiches', 130], ['Concombre|Tomate|Poivron|Salade', 150], ['Feta|Mozzarella|Chèvre', 40, 1], ['Citron', 20, 1], OIL],
    steps: ['Rince et égoutte les pois chiches.', 'Lave bien les légumes et coupe-les en dés.', 'Mélange avec l’huile, le citron et le fromage.'] },
  { t: 'Wrap garni', min: 15, parts: [['Galettes de blé', 70], ['Poulet|Thon en boîte|Jambon|Œufs|Pois chiches', 90], ['Salade|Tomate|Concombre|Carotte', 70], ['Avocat|Fromage blanc', 50, 1]],
    steps: ['Cuis à cœur la viande ou les œufs si besoin.', 'Lave et coupe les légumes. Étale l’avocat ou le fromage blanc sur la galette.', 'Garnis, roule bien serré : ça se mange d’une main.'] },
  { t: 'Chili express', min: 25, parts: [['Steak haché', 110], ['Haricots rouges', 130], ['Tomates concassées|Tomate', 150], ['Oignon', 40, 1], ['Riz', 40, 1]],
    steps: ['Fais dorer la viande émiettée avec l’oignon jusqu’à ce qu’elle soit bien cuite.', 'Ajoute la tomate et les haricots rincés.', 'Laisse mijoter 15 minutes. Sers avec du riz.'] },
  { t: 'Soupe de légumes', min: 30, parts: [['Potiron|Carotte|Poireau|Courgette', 250], ['Pomme de terre|Lentilles', 60], ['Oignon', 40, 1], ['Crème fraîche', 15, 1]],
    steps: ['Coupe tout en morceaux et couvre d’eau.', 'Cuis 20 minutes, jusqu’à ce que ce soit tendre.', 'Mixe, puis ajoute la crème.'] },
  { t: 'Gratin de légumes', min: 40, parts: [['Chou-fleur|Brocoli|Courgette|Pomme de terre', 250], ['Crème fraîche', 40], ['Emmental râpé', 30], ['Jambon|Œufs', 60, 1]],
    steps: ['Précuis les légumes 10 minutes à l’eau, puis égoutte bien.', 'Mets-les dans un plat avec le reste, et le fromage dessus.', 'Enfourne 20 minutes à 200 °C.'] },
  { t: 'Pomme de terre garnie', min: 20, parts: [['Pomme de terre|Patate douce', 300], ['Thon en boîte|Jambon|Pois chiches|Haricots rouges', 80], ['Fromage blanc|Crème fraîche|Yaourt nature', 60], ['Salade', 40, 1]],
    steps: ['Pique les pommes de terre et cuis-les 8 à 12 minutes au micro-ondes.', 'Ouvre-les et écrase un peu la chair.', 'Garnis avec le reste.'] },
  { t: 'Semoule aux légumes et pois chiches', min: 25, parts: [['Semoule', 70], ['Pois chiches', 100], ['Courgette|Carotte|Poivron|Aubergine', 180], ['Tomates concassées|Tomate', 80, 1], OIL],
    steps: ['Fais revenir les légumes en dés dans l’huile 10 minutes.', 'Ajoute la tomate, les pois chiches et un verre d’eau. Laisse mijoter 10 minutes.', 'Fais gonfler la semoule à l’eau bouillante et sers.'] },
  { t: 'Œufs à la tomate (shakshuka)', min: 25, parts: [['Œufs', 120], ['Tomates concassées|Tomate', 250], ['Poivron|Oignon|Aubergine', 80, 1], ['Pain', 60, 1], OIL],
    steps: ['Fais revenir les légumes dans l’huile, puis ajoute la tomate.', 'Laisse réduire 10 minutes.', 'Creuse des puits, casse les œufs dedans, couvre et cuis jusqu’à ce qu’ils soient pris.'] },
  { t: 'Croque au four', min: 15, parts: [['Pain', 90], ['Jambon|Tomate|Champignons', 60], ['Emmental râpé|Mozzarella|Chèvre', 35], ['Salade', 40, 1]],
    steps: ['Garnis la moitié du pain, ajoute le fromage et referme.', 'Dore 8 minutes au four ou à la poêle.', 'Sers avec la salade.'] },
  { t: 'Bol complet', min: 20, parts: [['Quinoa|Riz|Lentilles', 65], ['Tofu|Œufs|Pois chiches|Poulet', 120], ['Avocat|Carotte|Concombre|Épinards|Tomate', 120], OIL],
    steps: ['Fais cuire la céréale ou les lentilles.', 'Cuis les protéines à cœur dans un peu d’huile.', 'Assemble avec les légumes lavés et coupés.'] },
  { t: 'Poêlée de pommes de terre', min: 30, parts: [['Pomme de terre', 250], ['Lardons|Jambon|Œufs|Steak haché', 70], ['Champignons|Oignon|Poireau|Épinards', 120], OIL],
    steps: ['Coupe les pommes de terre en petits dés. Fais-les dorer 15 minutes dans l’huile, à couvert.', 'Ajoute les légumes et cuis 5 minutes.', 'Ajoute le reste et poursuis jusqu’à cuisson complète.'] },
  { t: 'Porridge aux fruits', min: 8, light: 1, parts: [["Flocons d'avoine", 50], ['Lait|Lait de coco', 150], [FRUIT, 120], ['Amandes|Beurre de cacahuète', 15, 1]],
    steps: ['Chauffe les flocons avec le lait 4 à 5 minutes en remuant.', 'Ajoute un peu d’eau si c’est trop épais.', 'Garnis de fruits lavés et coupés.'] },
  { t: 'Bol de yaourt croquant', min: 5, light: 1, parts: [['Yaourt nature|Fromage blanc', 180], [FRUIT, 120], ["Flocons d'avoine|Amandes", 25], ['Miel', 8, 1]],
    steps: ['Verse le yaourt dans un bol.', 'Ajoute les fruits lavés et coupés, puis le croquant.'] },
  { t: 'Tartines avocat et œuf', min: 10, light: 1, parts: [['Pain', 80], ['Avocat', 70], ['Œufs', 60], ['Citron', 5, 1]],
    steps: ['Fais cuire l’œuf 9 à 10 minutes dans l’eau bouillante.', 'Écrase l’avocat sur le pain grillé.', 'Ajoute l’œuf en tranches et un trait de citron.'] },
  { t: 'Pancakes à la banane', min: 15, light: 1, parts: [['Banane', 120], ['Œufs', 60], ["Flocons d'avoine|Farine", 40]],
    steps: ['Écrase la banane, puis mélange avec l’œuf et les flocons.', 'Cuis de petites louches 2 à 3 minutes par face.'] },
  { t: 'Fruit et poignée d’amandes', min: 2, light: 1, parts: [[FRUIT, 150], ['Amandes|Beurre de cacahuète', 20]],
    steps: ['Lave et coupe le fruit. C’est prêt.'] },
]

/** Ce qu'on suppose toujours présent. */
const STAPLES = new Set(["Huile d'olive"])

const ALLERGY: [RegExp, string][] = [
  [/aplv|lait|lactose|vache|fromage/, 'lait'], [/gluten|ble|coeliaque/, 'gluten'], [/oeuf/, 'oeuf'], [/poisson/, 'poisson'],
  [/crustace|crevette|mer/, 'crustace'], [/coque|noi|amande|cajou/, 'coque'], [/arachide|cacahuete/, 'arachide'], [/soja/, 'soja'],
]
const DIET: Record<string, string> = { végétarien: 'viande', 'sans porc': 'porc', 'sans gluten': 'gluten', 'sans lactose': 'lait' }

function allowed(p: Pick<Profile, 'diet' | 'allergies'>) {
  const said = key(p.allergies)
  const banned = new Set([...p.diet.map((d) => DIET[d]), ...ALLERGY.filter(([r]) => r.test(said)).map(([, t]) => t)])
  const words = said.split(' ').filter((w) => w.length > 3)
  return (b: Base) => !b.tags.some((t) => banned.has(t)) && !key(b.name).split(' ').some((w) => words.includes(w))
}

const qty = (b: Base, g: number) =>
  b.name === 'Œufs' ? String(Math.max(1, Math.round(g / 60))) : b.name === "Huile d'olive" ? `${Math.max(1, Math.round(g / 10))} c. à soupe` : `${g < 20 ? Math.round(g) : Math.round(g / 10) * 10} g`

/** Recettes intégrées, sans IA, triées par ce qui manque le moins. */
export function localRecipes(fridge: string[], p: Pick<Profile, 'diet' | 'allergies'>, want: Want, max = 5): Recipe[] {
  const ok = allowed(p)
  const mine = new Map<string, string>()
  for (const n of fridge) { const b = baseOf(n); if (b && !mine.has(b.name)) mine.set(b.name, n) }
  const found: { r: Recipe; missing: number; used: number }[] = []
  for (const c of BOOK) {
    if (c.min > want.minutes || !!c.light !== (want.moment === 'leger')) continue
    let missing = 0, used = 0, grams = 0, dead = false
    const n = [0, 0, 0, 0]
    const ingredients: Recipe['ingredients'] = []
    for (const [names, g, optional] of c.parts) {
      const opts = names.split('|').map((x) => byName.get(x)!).filter(ok)
      const have = opts.find((b) => mine.has(b.name))
      const b = have ?? opts[0]
      if (!b) { if (!optional && !STAPLES.has(names)) dead = true; continue }
      const staple = STAPLES.has(b.name)
      if (!have && optional) continue
      if (have && !staple) used++
      else if (!staple) missing++
      grams += g
      b.n.forEach((v, i) => (n[i] += (v * g) / 100))
      ingredients.push({ name: mine.get(b.name) ?? b.name, qty: qty(b, g * want.people), have: !!have || staple })
    }
    if (dead || !used) continue
    const r1 = (x: number) => Math.round(x * 10) / 10
    found.push({
      missing, used,
      r: { id: 'base:' + key(c.t), title: c.t, minutes: c.min, people: want.people, ingredients, steps: c.steps, ai: false,
        per: { grams: Math.round(grams), kcal: Math.round(n[0]), protein: r1(n[1]), carbs: r1(n[2]), fat: r1(n[3]) } },
    })
  }
  return found.sort((a, b) => a.missing - b.missing || b.used - a.used).slice(0, max).map((x) => x.r)
}
