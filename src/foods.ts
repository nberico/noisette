export type Cat = 'Légumes' | 'Fruits' | 'Frais' | 'Viandes et poissons' | 'Placard'
export const CATS: Cat[] = ['Légumes', 'Fruits', 'Frais', 'Viandes et poissons', 'Placard']
/** Aliment courant. Valeurs approchées pour 100 g, tel qu'on l'achète. */
export interface Base {
  name: string
  cat: Cat
  /** kcal, protéines, glucides, lipides */
  n: [number, number, number, number]
  /** Autres mots reconnus à la voix. */
  alias: string[]
  /** Allergènes et régimes. */
  tags: string[]
}

const f = (cat: Cat, name: string, kcal: number, p: number, c: number, l: number, alias = '', tags = ''): Base =>
  ({ name, cat, n: [kcal, p, c, l], alias: alias ? alias.split('|') : [], tags: tags ? tags.split(' ') : [] })
export const FOODS: Base[] = [
  f('Légumes', 'Tomate', 19, 0.9, 3, 0.2, 'tomate cerise'),
  f('Légumes', 'Courgette', 17, 1.2, 2, 0.3),
  f('Légumes', 'Carotte', 38, 0.8, 7, 0.3),
  f('Légumes', 'Oignon', 38, 1.1, 7, 0.2, 'échalote|oignon rouge'),
  f('Légumes', 'Ail', 130, 6, 23, 0.4),
  f('Légumes', 'Pomme de terre', 80, 2, 17, 0.1, 'patate'),
  f('Légumes', 'Patate douce', 80, 1.6, 17, 0.1),
  f('Légumes', 'Poivron', 27, 1, 5, 0.3),
  f('Légumes', 'Brocoli', 33, 2.8, 3, 0.4),
  f('Légumes', 'Chou-fleur', 25, 2, 3, 0.3),
  f('Légumes', 'Épinards', 23, 2.8, 1.5, 0.4),
  f('Légumes', 'Salade', 15, 1.3, 1.5, 0.2, 'laitue|mâche|roquette'),
  f('Légumes', 'Concombre', 13, 0.7, 2, 0.1),
  f('Légumes', 'Champignons', 25, 2.6, 2, 0.4, 'champignon de paris'),
  f('Légumes', 'Haricots verts', 30, 1.9, 4, 0.2),
  f('Légumes', 'Poireau', 27, 1.4, 4, 0.3),
  f('Légumes', 'Potiron', 28, 1, 5, 0.1, 'courge|potimarron|butternut|citrouille'),
  f('Légumes', 'Avocat', 170, 1.8, 3, 16),
  f('Légumes', 'Aubergine', 24, 1, 4, 0.2),
  f('Légumes', 'Petits pois', 75, 5, 11, 0.5),
  f('Fruits', 'Pomme', 54, 0.3, 12, 0.2),
  f('Fruits', 'Banane', 90, 1.1, 20, 0.3),
  f('Fruits', 'Citron', 28, 0.7, 3, 0.3),
  f('Fruits', 'Orange', 46, 0.9, 9, 0.2, 'clémentine|mandarine'),
  f('Fruits', 'Poire', 55, 0.4, 12, 0.2),
  f('Fruits', 'Fraises', 35, 0.7, 6, 0.3),
  f('Fruits', 'Fruits rouges', 45, 1, 8, 0.4, 'framboise|myrtille'),
  f('Fruits', 'Kiwi', 58, 1, 11, 0.6),
  f('Frais', 'Œufs', 140, 12.7, 0.3, 9.8, '', 'oeuf'),
  f('Frais', 'Lait', 46, 3.3, 4.8, 1.5, '', 'lait'),
  f('Frais', 'Yaourt nature', 60, 4, 5, 2.5, 'yaourt|yaourt grec', 'lait'),
  f('Frais', 'Fromage blanc', 75, 7.5, 4, 3, 'faisselle|skyr', 'lait'),
  f('Frais', 'Emmental râpé', 380, 28, 0.5, 29, 'emmental|gruyère|fromage râpé|comté|fromage', 'lait'),
  f('Frais', 'Mozzarella', 240, 18, 1.5, 18, '', 'lait'),
  f('Frais', 'Feta', 265, 15, 1, 22, '', 'lait'),
  f('Frais', 'Chèvre', 290, 18, 1.5, 23, 'fromage de chèvre|bûche de chèvre', 'lait'),
  f('Frais', 'Crème fraîche', 290, 2.4, 3, 30, 'crème|crème liquide', 'lait'),
  f('Frais', 'Beurre', 745, 0.7, 0.7, 82, '', 'lait'),
  f('Frais', 'Tofu', 145, 15, 2, 8.5, '', 'soja'),
  f('Viandes et poissons', 'Poulet', 121, 24, 0, 2.5, 'blanc de poulet|escalope de poulet|dinde', 'viande'),
  f('Viandes et poissons', 'Steak haché', 200, 19, 0, 14, 'bœuf haché|viande hachée|steak|bœuf', 'viande'),
  f('Viandes et poissons', 'Jambon', 115, 20, 1, 3.5, 'jambon blanc', 'viande porc'),
  f('Viandes et poissons', 'Lardons', 270, 16, 1, 22, '', 'viande porc'),
  f('Viandes et poissons', 'Saumon', 200, 20, 0, 13, 'pavé de saumon', 'viande poisson'),
  f('Viandes et poissons', 'Poisson blanc', 80, 18, 0, 0.8, 'cabillaud|colin|merlu', 'viande poisson'),
  f('Viandes et poissons', 'Thon en boîte', 115, 26, 0, 1, 'thon', 'viande poisson'),
  f('Viandes et poissons', 'Sardines', 200, 24, 0, 11, 'sardine en boîte', 'viande poisson'),
  f('Viandes et poissons', 'Crevettes', 90, 20, 0, 1, '', 'viande crustace'),
  f('Placard', 'Pâtes', 355, 12, 71, 1.5, 'spaghetti|coquillette|tagliatelle', 'gluten'),
  f('Placard', 'Riz', 350, 7, 78, 0.8, 'riz basmati'),
  f('Placard', 'Semoule', 355, 12, 72, 1.5, 'couscous', 'gluten'),
  f('Placard', 'Quinoa', 360, 14, 58, 6),
  f('Placard', 'Lentilles', 325, 25, 49, 1.5, 'lentille verte|lentille corail'),
  f('Placard', 'Pois chiches', 120, 7, 16, 2.5),
  f('Placard', 'Haricots rouges', 105, 7.5, 14, 0.6),
  f('Placard', 'Tomates concassées', 25, 1.2, 4, 0.2, 'sauce tomate|tomate en boîte|tomate pelée|coulis de tomate'),
  f('Placard', 'Maïs', 95, 3, 17, 1.5),
  f('Placard', 'Pain', 265, 9, 53, 1.8, 'baguette|pain complet|pain de mie', 'gluten'),
  f('Placard', 'Farine', 350, 10, 73, 1, '', 'gluten'),
  f('Placard', "Flocons d'avoine", 370, 13, 59, 7, 'avoine|muesli', 'gluten'),
  f('Placard', 'Galettes de blé', 310, 8, 51, 7.5, 'tortilla|wrap', 'gluten'),
  f('Placard', 'Amandes', 620, 22, 8, 53, 'noix|noisette|noix de cajou', 'coque'),
  f('Placard', 'Beurre de cacahuète', 610, 25, 14, 50, 'cacahuète', 'arachide'),
  f('Placard', 'Lait de coco', 190, 1.8, 3, 19, 'crème de coco'),
  f('Placard', 'Chocolat noir', 570, 8, 40, 41, 'chocolat', 'lait soja'),
  f('Placard', 'Miel', 325, 0.4, 81, 0),
  f('Placard', "Huile d'olive", 900, 0, 0, 100, 'huile'),
]
export const byName = new Map(FOODS.map((x) => [x.name, x]))

const plain = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
/** Forme sans accent ni pluriel, pour comparer « Tomates » et « tomate ». */
export const key = (s: string) => plain(s).split(' ').map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ')

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const LEX = FOODS.flatMap((b) => [b.name, ...b.alias].map((label) => ({ b, label: cap(label), words: key(label).split(' ') })))
  .sort((a, z) => z.words.length - a.words.length)

const LINK = new Set(['de', 'd', 'a', 'au', 'aux', 'en'])
const BREAK = new Set('et puis un une des du le la les plus avec ou aussi deux trois quatre cinq six sept huit neuf dix douze'.split(' '))
const FILL = new Set('j ai je il me m reste rester restes y encore dans mon ma mes nous on peu petit petite petits bout morceau morceaux quelques plein paquet paquets boite boites pot pots sachet sachets tranche tranches bouteille brique barquette tete botte gousse gousses kilo kilos kg gramme grammes g litre litres l demi moitie frigo placard congelateur alors euh donc voila que qui est c s'.split(' '))

/**
 * Extrait les aliments d'une dictée, même sans virgules.
 * Un mot inconnu est gardé : elle le retire d'un geste s'il est faux.
 */
export function parseFoods(text: string): string[] {
  const out: string[] = []
  const add = (n: string) => { if (!out.some((x) => key(x) === key(n))) out.push(n) }
  for (const seg of text.toLowerCase().split(/[,;.\n]+/)) {
    const raw = seg.replace(/[’'-]/g, ' ').split(/\s+/).filter((t) => plain(t))
    const w = raw.map(key), pl = raw.map(plain)
    let rest: string[] = []
    const flush = () => {
      while (rest.length && LINK.has(plain(rest[rest.length - 1]))) rest.pop()
      const s = rest.join(' ')
      if (s.length > 2) add(cap(s))
      rest = []
    }
    for (let i = 0; i < w.length; ) {
      // « pâté » et « pâte feuilletée » ne sont pas des pâtes.
      const hit = w[i] === 'pate' && pl[i] !== 'pates' ? undefined : LEX.find((l) => l.words.every((x, j) => w[i + j] === x))
      if (hit) { flush(); add(hit.label); i += hit.words.length; continue }
      if (BREAK.has(pl[i]) || /^\d+$/.test(w[i])) flush()
      else if (LINK.has(pl[i])) { if (rest.length) rest.push(raw[i]) }
      else if (!FILL.has(pl[i])) rest.push(raw[i])
      i++
    }
    flush()
  }
  return out
}

/** « Fromage râpé » et « Emmental râpé » désignent le même aliment. */
export const same = (a: string, b: string) => key(a) === key(b) || (!!baseOf(a) && baseOf(a) === baseOf(b))

/** Famille connue d'un aliment saisi, pour le relier aux recettes. */
export function baseOf(name: string): Base | undefined {
  const k = key(name)
  return LEX.find((l) => l.words.join(' ') === k)?.b
}
