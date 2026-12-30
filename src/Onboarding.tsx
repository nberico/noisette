import { type ReactNode, useState } from 'react'
import { addDays, bmi, isoDate, minTarget, type Plan, plan } from './nutrition'
import { Caution, MoveAdvice, PRESETS, presetOf } from './Moving'
import type { Profile } from './types'
import { dayMonthYear, monthYear, nf, Num, Pet } from './ui'

const START: Profile = {
  name: '', goal: 'perdre', age: 30, height: 165, weight: 70, target: 63, babyBirth: '', feeding: 'exclusif', feeds: 2,
  pumps: false, activity: 'leger', obstacles: [], pace: 'doux', diet: [], allergies: '', tone: 'douce', pet: 'Noisette',
}

type Opt<T> = { v: T; t: string; s?: string; e?: string }
export function Choices<T extends string>({ opts, value, onPick }: { opts: Opt<T>[]; value: T | T[]; onPick: (v: T) => void }) {
  const has = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v)
  return (
    <div className="choices">
      {opts.map((o) => (
        <button key={o.v} className={'choice' + (has(o.v) ? ' on' : '')} aria-pressed={has(o.v)} onClick={() => onPick(o.v)}>
          {o.e && <span className="emo" aria-hidden="true">{o.e}</span>}
          <span><b>{o.t}</b>{o.s && <small>{o.s}</small>}</span>
        </button>
      ))}
    </div>
  )
}

export const FEEDING: Opt<Profile['feeding']>[] = [
  { v: 'exclusif', t: 'Exclusif', s: 'Bébé ne boit que mon lait, au sein ou tiré', e: '🤱' },
  { v: 'partiel', t: 'Partiel', s: 'Quelques tétées par jour, avec autre chose', e: '🍼' },
  { v: 'tirage', t: 'Tirage uniquement', s: 'Compté selon les quantités tirées', e: '🥛' },
  { v: 'non', t: "Je n'allaite pas / plus", e: '🌿' },
]
const RHYTHM = { doux: { t: 'Tout doux', e: '🐌' }, modere: { t: 'Modéré', e: '🐿️' }, maintien: { t: 'Pas tout de suite', e: '🌙' } }
const inMonths = (n: number) => {
  const d = new Date()
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return isoDate(d)
}

function DateAdvice({ r, onUse }: { r: Plan; onUse: (d: string) => void }) {
  if (!r.late) return <p className="tip" role="status">C'est jouable : un effort d'environ {nf(r.needed)} kcal par jour{r.planned > 0 && ', repas et activité ensemble'}{r.recovery && ', une fois les 8 semaines passées'}. Je recalcule à chaque pesée.</p>
  return (
    <div className="tip" role="status">
      <p>{r.needed ? `Il faudrait un effort de ${nf(r.needed)} kcal par jour : c'est trop${r.gap >= 10 ? ' avec ce programme' : ''}.` : 'Cette date tombe pendant ta récupération.'}{r.eta ? ` Sans rien changer, ce serait vers le ${dayMonthYear(r.eta)}.` : " Pour l'instant, je ne peux pas proposer de déficit sans descendre trop bas."}</p>
      {r.eta && <button className="link" onClick={() => onUse(r.eta!)}>Prendre cette date</button>}
    </div>
  )
}
const toggle = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v])

export default function Onboarding({ initial, onDone, onCancel }: { initial?: Profile; onDone: (p: Profile) => void; onCancel?: () => void }) {
  const [p, setP] = useState<Profile>(initial ?? START)
  const [i, setI] = useState(initial ? 1 : 0)
  const up = (x: Partial<Profile>) => setP((o) => ({ ...o, ...x }))
  const low = minTarget(p.height)
  const r = plan(p, p.weight, [])

  const steps: { q: string; h?: string; ok?: boolean; cta?: string; body: ReactNode }[] = [
    { q: 'Coucou, moi c’est ton écureuil !', h: 'Je note tes repas avec toi, sans jugement. Deux minutes pour faire connaissance ?', cta: "C'est parti", body: <Pet size={210} /> },
    { q: "Comment tu t'appelles ?", ok: !!p.name.trim(), body: <input className="big" aria-label="Prénom" value={p.name} placeholder="Ton prénom" onChange={(e) => up({ name: e.target.value })} /> },
    { q: "Qu'est-ce qui te ferait plaisir ?", body: <Choices value={p.goal} onPick={(goal) => up({ goal })} opts={[
      { v: 'perdre', t: 'Perdre du poids', s: 'Tranquillement, à mon rythme', e: '🎯' },
      { v: 'stabiliser', t: 'Rester stable', e: '⚖️' },
      { v: 'mieux', t: 'Mieux manger', e: '🥕' }]} /> },
    { q: 'Quel âge as-tu ?', body: <Num key="age" label="Âge" unit="ans" min={18} max={60} value={p.age} onChange={(age) => up({ age })} /> },
    { q: 'Tu mesures combien ?', body: <Num key="h" label="Taille" unit="cm" min={130} max={210} value={p.height} onChange={(height) => up({ height })} /> },
    { q: "Et aujourd'hui, la balance dit ?", h: 'Un simple point de départ.', body: <Num key="w" label="Poids actuel" unit="kg" step={0.5} min={35} max={250} value={p.weight} onChange={(weight) => up({ weight })} /> },
    ...(p.goal === 'perdre' ? [{
      q: 'Quel poids te ferait du bien ?', ok: p.target >= low && p.target < p.weight,
      h: p.target < low ? `Pour ta taille, je ne descends pas sous ${nf(low, 1)} kg : en dessous, c'est une maigreur (IMC 18,5).`
        : p.target >= p.weight ? 'Choisis un poids inférieur à ton poids actuel.'
        : `Soit ${nf(p.weight - p.target, 1)} kg en moins. IMC visé : ${nf(bmi(p.target, p.height), 1)}.`,
      body: <Num key="t" label="Poids visé" unit="kg" step={0.5} min={35} max={250} value={p.target} onChange={(target) => up({ target })} />,
    }] : []),
    { q: 'Quand est né ton bébé ?', h: 'Les 8 premières semaines, je ne propose aucun déficit : ton corps récupère.', ok: !!p.babyBirth && p.babyBirth <= isoDate(),
      body: <input className="big" type="date" aria-label="Date de naissance" max={isoDate()} value={p.babyBirth} onChange={(e) => up({ babyBirth: e.target.value })} /> },
    { q: 'Tu allaites en ce moment ?', h: "Fabriquer du lait demande de l'énergie : j'ajuste tes calories. Modifiable à tout moment.", body: <Choices value={p.feeding} opts={FEEDING}
      onPick={(feeding) => up({ feeding, pumps: feeding === 'tirage' ? true : feeding === 'non' ? false : p.pumps })} /> },
    ...(p.feeding === 'partiel' ? [{ q: 'Combien de tétées par jour ?', h: 'Au sein, en moyenne.', body: <Num key="f" label="Tétées" unit="par jour" min={0} max={12} value={p.feeds} onChange={(feeds) => up({ feeds })} /> }] : []),
    ...(p.feeding === 'exclusif' || p.feeding === 'partiel' ? [{ q: 'Tu tires aussi ton lait ?', body: <Choices value={p.pumps ? 'oui' : 'non'} onPick={(v) => up({ pumps: v === 'oui' })}
      opts={[{ v: 'oui', t: 'Oui', s: 'Je noterai les quantités', e: '🥛' }, { v: 'non', t: 'Non', e: '🙅' }]} /> }] : []),
    { q: 'Tes journées, plutôt…', h: 'Sans compter le sport : tu le noteras à part.', body: <Choices value={p.activity} onPick={(activity) => up({ activity })} opts={[
      { v: 'calme', t: 'Calmes', s: 'Surtout assise ou allongée', e: '🛋️' },
      { v: 'leger', t: 'Un peu actives', s: 'Maison, poussette, petites marches', e: '🚶‍♀️' },
      { v: 'actif', t: 'Actives', s: 'Debout ou en mouvement une bonne partie du temps', e: '🏃‍♀️' },
      { v: 'tres', t: 'Très actives', s: 'Travail physique ou toujours en mouvement', e: '🔥' }]} /> },
    { q: "Qu'est-ce qui complique les choses ?", h: 'Plusieurs réponses possibles.', body: <Choices value={p.obstacles} onPick={(v) => up({ obstacles: toggle(p.obstacles, v) })} opts={[
      { v: 'temps', t: 'Pas le temps de cuisiner', e: '⏱️' }, { v: 'fatigue', t: 'La fatigue', e: '😴' },
      { v: 'grignotage', t: 'Le grignotage', e: '🍪' }, { v: 'idees', t: "Le manque d'idées", e: '💡' }]} /> },
    { q: 'Tu veux bouger aussi ?', h: "Bouger t'aide à avancer sans manger moins. Tu pourras tout ajuster ensuite.", body: <>
      <Choices value={presetOf(p.move)} onPick={(v) => up({ move: v === 'perso' ? p.move : PRESETS.find((x) => x.v === v)!.m })}
        opts={presetOf(p.move) === 'perso' ? [...PRESETS, { v: 'perso', t: 'Mon programme actuel', s: 'Réglé dans Bouger', e: '⭐' }] : PRESETS} />
      {p.move && <Caution p={p} />}</> },
    ...(p.goal === 'perdre' ? [
      { q: 'On avance comment ?', h: `Objectif : ${nf(p.target, 1)} kg.`, body: <Choices value={p.pace === 'date' ? 'date' : 'rythme'}
        onPick={(v) => up(v === 'date' ? { pace: 'date', targetDate: p.targetDate ?? inMonths(6) } : { pace: p.pace === 'date' ? 'doux' : p.pace })} opts={[
          { v: 'rythme', t: 'À un rythme régulier', s: "Je choisis l'effort, tu me dis quand j'arrive", e: '🐿️' },
          { v: 'date', t: 'Pour une date', s: "Je choisis la date, tu calcules l'effort", e: '📅' }]} /> },
      p.pace === 'date'
        ? { q: `${nf(p.target, 1)} kg, pour quand ?`, ok: !!p.targetDate && p.targetDate > isoDate(), body: <>
            <input className="big" type="date" aria-label="Date cible" min={addDays(isoDate(), 1)} value={p.targetDate ?? ''} onChange={(e) => up({ targetDate: e.target.value })} />
            <div className="btns">{[3, 6, 9, 12].map((m) => <button key={m} aria-pressed={p.targetDate === inMonths(m)} onClick={() => up({ targetDate: inMonths(m) })}>{m === 12 ? '1 an' : `${m} mois`}</button>)}</div>
            {p.targetDate && p.targetDate > isoDate() && <DateAdvice r={r} onUse={(targetDate) => up({ targetDate })} />}
            {r.late && r.gap >= 10 && <MoveAdvice p={p} r={r} kg={p.weight} />}
          </> }
        : { q: 'À quel rythme ?', body: <Choices value={p.pace} onPick={(pace) => up({ pace })} opts={(['doux', 'modere', 'maintien'] as const).map((pace) => {
            const x = plan({ ...p, pace }, p.weight, [])
            return { v: pace, ...RHYTHM[pace], s: pace === 'maintien' ? "Je prends d'abord l'habitude de noter"
              : x.eta ? `Environ ${nf(x.weeklyKg * 1000)} g par semaine, vers ${monthYear(x.eta)}` : 'Pas de déficit possible sans descendre trop bas' }
          })} /> },
    ] : []),
    { q: 'Tu manges de tout ?', h: 'Sélectionne seulement ce qui te concerne.', body: <>
      <Choices value={p.diet} onPick={(v) => up({ diet: toggle(p.diet, v) })} opts={[
        { v: 'végétarien', t: 'Végétarien', e: '🥬' }, { v: 'sans porc', t: 'Sans porc', e: '🥓' },
        { v: 'sans gluten', t: 'Sans gluten', e: '🌾' }, { v: 'sans lactose', t: 'Sans lactose', e: '🧀' }]} />
      <input className="field" aria-label="Allergies" placeholder="Allergies (toi ou bébé)" value={p.allergies} onChange={(e) => up({ allergies: e.target.value })} /></> },
    { q: 'Je te parle comment ?', body: <Choices value={p.tone} onPick={(tone) => up({ tone })} opts={[
      { v: 'douce', t: 'Avec douceur', s: '« Chaque petit pas compte. »', e: '🧸' },
      { v: 'drole', t: 'Avec humour', s: '« Ce gratin ? Un chef-d’œuvre. »', e: '🤪' },
      { v: 'directe', t: 'Sans détour', s: '« 40 g de protéines. Bien. »', e: '🎯' }]} /> },
    { q: 'Et mon petit nom ?', ok: !!p.pet.trim(), body: <><Pet size={150} mood="cheer" /><input className="big" aria-label="Nom de l'écureuil" value={p.pet} onChange={(e) => up({ pet: e.target.value })} /></> },
    { q: `Ton plan est prêt, ${p.name.trim()} !`, cta: initial ? 'Enregistrer' : 'Commencer', body: (
      <div className="card plan">
        <p className="huge">{nf(r.kcal)}<small> kcal par jour</small></p>
        <dl>
          <div><dt>Dépense estimée</dt><dd>{nf(r.maintenance - r.milk)} kcal</dd></div>
          {r.milk > 0 && <div><dt>Allaitement</dt><dd>+ {nf(r.milk)} kcal</dd></div>}
          {r.deficit >= 10 && <div><dt>Déficit</dt><dd>− {nf(r.deficit)} kcal</dd></div>}
          {r.planned > 0 && <div><dt>En bougeant</dt><dd>environ {nf(r.planned)} kcal</dd></div>}
          <div><dt>Eau</dt><dd>{nf(r.waterMl / 1000, 1)} L</dd></div>
        </dl>
        {r.eta && <p>{nf(p.target, 1)} kg vers le <b>{dayMonthYear(r.eta)}</b>, soit environ {nf(r.weeklyKg * 1000)} g par semaine. C'est une estimation : souvent, c'est plus long.</p>}
        {r.late && <p>C'est plus tard que ta date : je garde un effort raisonnable.</p>}
        {r.recovery && <p>Période de récupération : aucun déficit pour l'instant.</p>}
        {r.floored && <p>J'ai limité le déficit pour ne pas descendre trop bas.</p>}
        {p.feeding === 'tirage' && <p>Le lait tiré s'ajoutera au fil de la journée.</p>}
        {p.feeding !== 'non' && <p>Jeûne intermittent en pause pendant l'allaitement.</p>}
        <p className="fine">Estimation générale, à faire valider par ta sage-femme ou ton médecin.</p>
      </div>) },
  ]
  const s = steps[Math.min(i, steps.length - 1)]
  const last = i >= steps.length - 1
  return (
    <main className="onb">
      <div className="onb-top">
        <button className="round" aria-label="Retour" style={{ visibility: i === 0 ? 'hidden' : 'visible' }}
          onClick={() => (initial && i === 1 ? onCancel?.() : setI(i - 1))}>←</button>
        <div className="bar" role="progressbar" aria-label="Progression" aria-valuenow={i + 1} aria-valuemax={steps.length}><i style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      </div>
      <section key={s.q.length + '-' + i}>
        <h1>{s.q}</h1>
        {s.h && <p className="hint">{s.h}</p>}
        <div className="onb-body">{s.body}</div>
      </section>
      <button className="cta" disabled={s.ok === false} onClick={() => (last ? onDone({ ...p, name: p.name.trim(), pet: p.pet.trim() }) : setI(i + 1))}>{s.cta ?? 'Continuer'}</button>
    </main>
  )
}
