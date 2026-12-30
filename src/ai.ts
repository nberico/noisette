import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { get, set } from './store'
import type { Want } from './recipes'
import type { Food, Profile, Recipe } from './types'

const MODEL = 'claude-sonnet-5-6'

const Result = z.object({
  title: z.string().describe('Nom court du plat, en français'),
  items: z.array(
    z.object({
      name: z.string(),
      grams: z.number().describe('Poids consommé, en grammes'),
      kcal: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
    }),
  ),
  tip: z.string().describe('Un conseil ou encouragement, une phrase'),
  question: z.string().describe("La précision qui réduirait le plus l'incertitude, ou chaîne vide"),
})
export type Analysis = z.infer<typeof Result> & { demo?: boolean }

const TONES = { douce: 'doux et rassurant', drole: 'drôle et complice', directe: 'direct et concis' }

const system = (p: Profile) => `Tu estimes la valeur nutritionnelle de repas pour une application personnelle, en français.
- Liste chaque aliment séparément, avec le poids réellement dans l'assiette et les valeurs pour ce poids.
- Compte les matières grasses de cuisson et les sauces probables comme des aliments séparés.
- Les précisions de l'utilisatrice (poids, huile, ingrédients) priment toujours sur la photo.
- S'il n'y a aucun aliment, renvoie une liste vide et explique-le dans "tip".
- Conseil au ton ${TONES[p.tone]}, sans culpabiliser, sans jamais suggérer de sauter un repas.
${p.feeding !== 'non' ? "- Elle allaite : signale dans le conseil l'alcool ou un excès de caféine s'il y en a." : ''}
${p.diet.length ? `- Régime : ${p.diet.join(', ')}.` : ''}
${p.allergies ? `- Allergies déclarées : ${p.allergies}. Si le plat semble en contenir, dis-le en premier dans le conseil.` : ''}`

const DEMO: Analysis = {
  demo: true,
  title: 'Exemple : poulet, riz, brocoli',
  items: [
    { name: 'Blanc de poulet', grams: 130, kcal: 215, protein: 40, carbs: 0, fat: 4.7 },
    { name: 'Riz cuit', grams: 150, kcal: 195, protein: 4, carbs: 42, fat: 0.5 },
    { name: 'Brocoli', grams: 100, kcal: 35, protein: 2.4, carbs: 7, fat: 0.4 },
    { name: "Huile d'olive", grams: 10, kcal: 88, protein: 0, carbs: 0, fat: 10 },
  ],
  tip: 'Analyse fictive : ajoute la clé API dans Profil pour analyser tes vrais plats.',
  question: '',
}

/** Tarif de Sonnet 5.6, en dollars par million de jetons. */
const PRICE = { in: 2, out: 10 }
export interface Spent { month: string; n: number; usd: number }
const month = () => new Date().toISOString().slice(0, 7)
export async function spent(): Promise<Spent> {
  const s = await get<Spent>('spent')
  return s?.month === month() ? s : { month: month(), n: 0, usd: 0 }
}
async function count(u: { input_tokens: number; output_tokens: number }) {
  const s = await spent()
  await set('spent', { ...s, n: s.n + 1, usd: s.usd + (u.input_tokens * PRICE.in + u.output_tokens * PRICE.out) / 1e6 })
}

function explain(e: unknown): Error {
  if (e instanceof Anthropic.AuthenticationError) return new Error('Clé API refusée. Vérifie-la dans Profil.')
  if (e instanceof Anthropic.RateLimitError) return new Error('Trop de demandes. Réessaie dans une minute.')
  if (e instanceof Anthropic.APIConnectionError) return new Error('Pas de connexion.')
  if (e instanceof Anthropic.APIError && /credit balance/i.test(e.message)) return new Error("Plus de crédit API sur ce compte. Vérifie que les crédits du forfait sont bien reliés à l'organisation de la clé.")
  if (e instanceof Anthropic.APIError && e.status) return new Error(`Service indisponible (${e.status}). Réessaie plus tard.`)
  return new Error('Réponse incomplète. Réessaie.')
}

/** Petit appel réel : vérifie la clé, le modèle et le crédit. */
export async function testKey(apiKey: string): Promise<void> {
  try {
    const r = await new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 30_000, maxRetries: 1 }).messages.create({
      model: MODEL, max_tokens: 200, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Réponds : ok' }] })
    await count(r.usage)
  } catch (e) { throw explain(e) }
}

async function ask<T extends z.ZodType>(apiKey: string, schema: T, system: string, content: Anthropic.ContentBlockParam[]): Promise<z.infer<T>> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000, maxRetries: 1 })
  try {
    const r = await client.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      system,
      output_config: { effort: 'low', format: zodOutputFormat(schema) },
      messages: [{ role: 'user', content }],
    })
    await count(r.usage).catch(() => {})
    if (r.stop_reason !== 'end_turn' || !r.parsed_output) throw new Error('incomplete')
    return r.parsed_output as z.infer<T>
  } catch (e) {
    throw explain(e)
  }
}

export async function analyse(p: Profile, input: { photo?: string; note: string; previous?: Food[] }): Promise<Analysis> {
  const apiKey = await get<string>('apiKey')
  if (!apiKey) {
    await new Promise((r) => setTimeout(r, 900))
    return DEMO
  }
  const text = [
    input.photo ? 'Analyse ce repas.' : "Analyse ce repas d'après la description.",
    input.previous && `Estimation actuelle, à corriger selon les précisions : ${JSON.stringify(input.previous)}`,
    input.note && `Précisions de l'utilisatrice : ${input.note}`,
  ].filter(Boolean).join('\n')
  return ask(apiKey, Result, system(p), [
    ...(input.photo ? [{ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: input.photo.split(',')[1] } }] : []),
    { type: 'text' as const, text },
  ])
}

const Ideas = z.object({
  recipes: z.array(
    z.object({
      title: z.string(),
      minutes: z.number(),
      ingredients: z.array(z.object({ name: z.string(), qty: z.string().describe('Quantité pour toutes les personnes'), have: z.boolean().describe('Vrai si présent dans le frigo ou basique : eau, sel, poivre, huile') })),
      steps: z.array(z.string()),
      per: z.object({ grams: z.number(), kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number() }).describe('Valeurs pour UNE portion'),
    }),
  ),
})

/** Trois idées de l'IA, ou null sans clé : l'app utilise alors ses recettes intégrées. */
export async function aiRecipes(p: Profile, fridge: string[], want: Want, left: { kcal: number; protein: number }): Promise<Recipe[] | null> {
  const apiKey = await get<string>('apiKey')
  if (!apiKey) return null
  const r = await ask(apiKey, Ideas, `Tu proposes des recettes maison simples, en français, pour une application personnelle.
- Exactement 3 recettes différentes, faisables en ${want.minutes} minutes maximum, pour ${want.people} personne(s).
- Pars des aliments disponibles. Au moins une recette doit se faire sans rien acheter si c'est possible ; ailleurs, 3 achats maximum, marqués have: false.
- La liste vient d'une dictée : ignore les mots qui ne sont pas des aliments.
- Étapes courtes, viandes, poissons et œufs bien cuits.
- Portions normales et rassasiantes : ne réduis pas la recette pour économiser des calories.
${p.feeding !== 'non' ? '- Elle allaite : aucun alcool, même cuit.\n' : ''}${p.obstacles.includes('temps') || p.obstacles.includes('fatigue') ? '- Peu de vaisselle et peu de gestes.\n' : ''}${p.diet.length ? `- Régime à respecter strictement : ${p.diet.join(', ')}.\n` : ''}${p.allergies ? `- Allergies, exclusion stricte y compris traces évidentes : ${p.allergies}.\n` : ''}`,
    [{ type: 'text', text: `Disponible : ${fridge.join(', ')}.\nMoment : ${want.moment === 'repas' ? 'déjeuner ou dîner' : 'petit-déjeuner ou collation'}.\nPour information, il lui reste ${left.kcal} kcal et ${left.protein} g de protéines sur la journée.` }])
  return r.recipes.map((x) => ({ ...x, id: 'ia:' + crypto.randomUUID(), people: want.people, ai: true }))
}
