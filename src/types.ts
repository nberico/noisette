export type Feeding = 'exclusif' | 'partiel' | 'tirage' | 'non'
export type Activity = 'calme' | 'leger' | 'actif' | 'tres'
/** 'date' : le déficit découle du poids visé et de targetDate. */
export type Pace = 'maintien' | 'doux' | 'modere' | 'date'
export type Tone = 'douce' | 'drole' | 'directe'
export type Slot = 'Petit-déj' | 'Déjeuner' | 'Collation' | 'Dîner'
export const SLOTS: Slot[] = ['Petit-déj', 'Déjeuner', 'Collation', 'Dîner']

export interface Profile {
  name: string
  goal: 'perdre' | 'stabiliser' | 'mieux'
  age: number
  height: number
  weight: number
  target: number
  babyBirth: string
  feeding: Feeding
  /** Tétées directes par jour, en allaitement partiel. */
  feeds: number
  /** Elle tire son lait : affiche le suivi des tirages. */
  pumps: boolean
  activity: Activity
  obstacles: string[]
  pace: Pace
  move?: MovePlan
  /** Correction de la dépense apprise de ses pesées, en kcal par jour. */
  adjust?: number
  /** Minimum conseillé par sa sage-femme : ne peut que relever celui de l'app. */
  minKcal?: number
  /** Jeûne de nuit, après sevrage : durée et heure du premier repas. */
  fast?: { hours: number; start: number }
  targetDate?: string
  diet: string[]
  allergies: string
  tone: Tone
  pet: string
}

export interface Food { name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number }
export interface Meal { id: string; date: string; slot: Slot; title: string; items: Food[]; photo?: string; note?: string; tip?: string; demo?: boolean }
export interface Weight { date: string; kg: number; photo?: string }
/** stock : lait tiré en plus de ce que boit bébé (congélateur, don). */
export interface Pump { id: string; date: string; ml: number; stock: boolean }

export interface Recipe {
  id: string; title: string; minutes: number; people: number
  ingredients: { name: string; qty: string; have: boolean }[]
  steps: string[]
  /** Pour une portion. */
  per: { grams: number; kcal: number; protein: number; carbs: number; fat: number }
  ai: boolean
}
/** Séance pratiquée. */
export interface Move { id: string; date: string; kind: string; minutes: number }
export interface Remind { water: boolean; meals: boolean; weigh: boolean }
/** Programme de la semaine. */
export interface MovePlan { kind: string; minutes: number; days: number; steps: number }
export interface Buy { id: string; name: string; qty: string; done: boolean }

export interface Data {
  profile: Profile | null
  meals: Meal[]
  weights: Weight[]
  water: Record<string, number>
  pumps: Pump[]
  fridge: string[]
  /** Dernières idées affichées. */
  ideas: Recipe[]
  saved: Recipe[]
  shopping: Buy[]
  moves: Move[]
  steps: Record<string, number>
  /** Pas, séances et pesées lus dans Santé Connect. */
  autoSteps: boolean
  /** Séances importées puis supprimées : ne pas les remettre. */
  ignored: string[]
  remind: Remind
  /** Activité et allaitement en cours, et depuis quand. */
  sig: string
  since: string
  adjustedOn: string
  /** Dernière sauvegarde, ou dernier « Plus tard ». */
  backedUp: string
  /** Fêtes déjà vues. null : les noisettes n'ont pas encore été présentées. */
  cheered: string[] | null
  /** Tenue portée par l'écureuil. */
  wear: string
}
export const EMPTY: Data = { profile: null, meals: [], weights: [], water: {}, pumps: [], fridge: [], ideas: [], saved: [], shopping: [], moves: [], steps: {}, autoSteps: false, ignored: [], remind: { water: false, meals: false, weigh: false }, sig: '', since: '', adjustedOn: '', backedUp: '', cheered: null, wear: '' }
