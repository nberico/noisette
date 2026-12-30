import { useEffect, useRef, useState } from 'react'
import type { Open, Update } from './App'
import { slotNow } from './MealEditor'
import { aiRecipes } from './ai'
import { listen, shareText } from './device'
import { CATS, FOODS, key, parseFoods, same } from './foods'
import { isoDate } from './nutrition'
import { localRecipes, type Want } from './recipes'
import type { Buy, Data, Recipe } from './types'
import { nf, Pet, Sheet } from './ui'

const merge = (list: string[], add: string[]) => [...list, ...add.filter((a) => !list.some((x) => key(x) === key(a)))]

/** Le frigo a pu changer depuis la recherche. */
const missing = (r: Recipe, fridge: string[]) => r.ingredients.filter((i) => !i.have && !fridge.some((n) => same(n, i.name)))

/** Dictée continue : Android s'arrête à chaque silence, on relance jusqu'à ce qu'elle touche le bouton. */
function useDictation(onSegment: (t: string) => void) {
  const [on, setOn] = useState(false)
  const [live, setLive] = useState('')
  const [err, setErr] = useState('')
  const active = useRef(false)
  const stop = useRef<() => void>(() => {})
  const flush = useRef<() => void>(() => {})
  const cb = useRef(onSegment)
  cb.current = onSegment

  const round = async (silent: number) => {
    let heard = ''
    let done = false
    flush.current = () => {
      if (done) return
      done = true
      setLive('')
      if (heard) cb.current(heard)
      if (!active.current) return
      if (!heard && silent >= 1) { active.current = false; setOn(false); return }
      stop.current()
      void round(heard ? 0 : silent + 1)
    }
    const finish = flush.current
    try {
      // Le texte final arrive parfois juste après le signal de fin.
      const s = await listen((t) => { if (!done) { heard = t; setLive(t) } }, () => setTimeout(finish, 900))
      if (active.current) stop.current = s
      else s()
    } catch (e) {
      done = true
      active.current = false
      setOn(false)
      setErr(e instanceof Error ? e.message : 'Dictée indisponible.')
    }
  }
  const toggle = () => {
    if (active.current) {
      active.current = false
      setOn(false)
      stop.current()
      setTimeout(flush.current, 900)
      return
    }
    setErr('')
    active.current = true
    setOn(true)
    void round(0)
  }
  useEffect(() => () => { active.current = false; stop.current() }, [])
  return { on, live, err, toggle }
}

function Fridge({ d, update, left, open }: { d: Data; update: Update; left: () => { kcal: number; protein: number }; open: (o: Open) => void }) {
  const [text, setText] = useState('')
  const [want, setWant] = useState<Want>({ people: 2, minutes: 30, moment: 'repas' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [none, setNone] = useState(false)
  const put = (t: string) => { setNone(false); update((x) => ({ ...x, fridge: merge(x.fridge, parseFoods(t)) })) }
  const mic = useDictation(put)
  const search = async () => {
    setBusy(true); setMsg(''); setNone(false)
    let ideas: Recipe[] | null = null
    try { ideas = await aiRecipes(d.profile!, d.fridge, want, left()) }
    catch (e) { setMsg(`${(e as Error).message} Voici mes recettes de base.`) }
    ideas ??= localRecipes(d.fridge, d.profile!, want)
    update((x) => ({ ...x, ideas: ideas! }))
    setNone(!ideas.length)
    setBusy(false)
  }
  return (
    <>
      <section className="card">
        <button className={'mic big-mic' + (mic.on ? ' on' : '')} onClick={mic.toggle} aria-pressed={mic.on}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          {mic.on ? "J'écoute… touche pour finir" : 'Dicter mon frigo'}
        </button>
        <p className="mute" aria-live="polite">{mic.live ? `« ${mic.live} »` : 'Ouvre le frigo et cite ce que tu vois : « tomates, trois œufs, un reste de poulet ».'}</p>
        {mic.err && <p className="err" role="alert">{mic.err}</p>}
        {!!d.fridge.length && <ul className="chips">{d.fridge.map((n) => (
          <li key={n}>{n}<button aria-label={`Retirer ${n}`} onClick={() => update((x) => ({ ...x, fridge: x.fridge.filter((y) => y !== n) }))}>✕</button></li>
        ))}</ul>}
        <form className="line" onSubmit={(e) => { e.preventDefault(); if (text.trim()) put(text); setText('') }}>
          <input className="field" aria-label="Ajouter un aliment" placeholder="Écrire un aliment" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!text.trim()}>Ajouter</button>
        </form>
        <div className="btns"><button onClick={() => open({ k: 'pick' })}>Choisir dans la liste</button>
          {!!d.fridge.length && <button onClick={() => confirm('Vider le frigo ?') && update((x) => ({ ...x, fridge: [], ideas: [] }))}>Vider</button>}</div>
      </section>
      <section className="card">
        <div className="seg" role="group" aria-label="Moment">{([['repas', 'Repas'], ['leger', 'Petit-déj, collation']] as const).map(([v, t]) => <button key={v} aria-pressed={want.moment === v} onClick={() => setWant({ ...want, moment: v })}>{t}</button>)}</div>
        <div className="seg" role="group" aria-label="Temps maximum">{[15, 30, 60].map((m) => <button key={m} aria-pressed={want.minutes === m} onClick={() => setWant({ ...want, minutes: m })}>{m} min</button>)}</div>
        <div className="seg" role="group" aria-label="Personnes">{[1, 2, 3, 4].map((n) => <button key={n} aria-label={`${n} personne${n > 1 ? 's' : ''}`} aria-pressed={want.people === n} onClick={() => setWant({ ...want, people: n })}>{n} pers.</button>)}</div>
        <button className="cta" disabled={busy || !d.fridge.length} onClick={search}>{busy ? 'Je cherche…' : 'Trouver des idées'}</button>
      </section>
      {busy && <div className="wait" role="status"><Pet mood="think" size={110} /><p>{d.profile!.pet} fouille le frigo…</p></div>}
      {msg && <p className="err" role="alert">{msg}</p>}
      {none && !busy && <p className="card">Rien trouvé avec ces choix. Ajoute un aliment ou laisse plus de temps.</p>}
      {!busy && d.ideas.map((r) => <RecipeCard key={r.id} r={r} fridge={d.fridge} open={open} />)}
    </>
  )
}

function RecipeCard({ r, fridge, open }: { r: Recipe; fridge: string[]; open: (o: Open) => void }) {
  const miss = missing(r, fridge)
  return (
    <button className="card meal" onClick={() => open({ k: 'recipe', recipe: r })}>
      <span><b>{r.title}</b><small>{r.minutes} min · {nf(r.per.kcal)} kcal · {nf(r.per.protein)} g de protéines</small>
        <small className={miss.length ? 'miss' : 'full'}>{miss.length ? `Il manque : ${miss.map((i) => i.name.toLowerCase()).join(', ')}` : 'Tu as tout'}</small></span><strong>›</strong>
    </button>
  )
}

export function RecipeSheet({ recipe: r, d, update, onClose, onEaten }: { recipe: Recipe; d: Data; update: Update; onClose: () => void; onEaten: () => void }) {
  const saved = d.saved.some((x) => x.id === r.id)
  const miss = missing(r, d.fridge)
  const [added, setAdded] = useState(false)
  return (
    <Sheet title={r.title} onClose={onClose}>
      <p className="total"><b>{nf(r.per.kcal)} kcal</b> par portion · P {nf(r.per.protein)} g · G {nf(r.per.carbs)} g · L {nf(r.per.fat)} g</p>
      <p className="mute">{r.minutes} min, pour {r.people} personne{r.people > 1 ? 's' : ''}. Valeurs approchées{r.ai && ', proposées par l’IA'}.</p>
      {d.profile!.allergies && <p className="demo">Allergies notées : {d.profile!.allergies}. Vérifie les étiquettes.</p>}
      <ul className="plain">{r.ingredients.map((i) => { const have = !miss.includes(i); return <li key={i.name}><span className={have ? 'full' : 'miss'}>{have ? '✓' : '+'}<span className="sr">{have ? 'Présent' : 'Manquant'}</span></span>{i.name}<b>{i.qty}</b></li> })}</ul>
      <ol className="steps">{r.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <div className="btns">
        {!!miss.length && <button disabled={added} onClick={() => { update((x) => ({ ...x, shopping: addBuys(x.shopping, miss) })); setAdded(true) }}>{added ? 'Ajouté aux courses' : `Ajouter aux courses (${miss.length})`}</button>}
        <button aria-pressed={saved} onClick={() => update((x) => ({ ...x, saved: saved ? x.saved.filter((y) => y.id !== r.id) : [r, ...x.saved] }))}>{saved ? '♥ Gardée' : '♡ Garder'}</button>
      </div>
      <button className="cta" onClick={() => {
        update((x) => ({ ...x, meals: [...x.meals, { id: crypto.randomUUID(), date: isoDate(), slot: slotNow(), title: r.title, items: [{ name: r.title, ...r.per }] }] }))
        onEaten()
      }}>J'en ai mangé une portion</button>
    </Sheet>
  )
}

export function FoodPicker({ d, update, onClose }: { d: Data; update: Update; onClose: () => void }) {
  return (
    <Sheet title="Dans mon frigo" onClose={onClose}>
      {CATS.map((c) => <div key={c}><h3>{c}</h3><div className="picks">{FOODS.filter((f) => f.cat === c).map((f) => {
        const on = d.fridge.some((x) => same(x, f.name))
        return <button key={f.name} aria-pressed={on} onClick={() => update((x) => ({ ...x, fridge: on ? x.fridge.filter((y) => !same(y, f.name)) : [...x.fridge, f.name] }))}>{f.name}</button>
      })}</div></div>)}
      <button className="cta" onClick={onClose}>Terminé</button>
    </Sheet>
  )
}

const addBuys = (list: Buy[], add: { name: string; qty: string }[]): Buy[] =>
  [...list, ...add.filter((a) => !list.some((x) => !x.done && key(x.name) === key(a.name) && x.qty === a.qty)).map((a) => ({ id: crypto.randomUUID(), name: a.name, qty: a.qty, done: false }))]

function Shopping({ d, update }: { d: Data; update: Update }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const todo = d.shopping.filter((x) => !x.done), done = d.shopping.filter((x) => x.done)
  const send = async () => {
    try {
      if ((await shareText(todo.map((x) => [x.name, x.qty].filter(Boolean).join(' ')).join('\n'))) === 'copié') setMsg('Liste copiée.')
    } catch { setMsg('Envoi annulé.') }
  }
  return (
    <section className="card">
      {!d.shopping.length && <p className="mute">Rien à acheter. Ajoute ce qui manque depuis une recette, ou écris-le ici.</p>}
      <ul className="plain">{[...todo, ...done].map((x) => (
        <li key={x.id} className={x.done ? 'done' : ''}><label className="check"><input type="checkbox" checked={x.done} onChange={() => update((y) => ({ ...y, shopping: y.shopping.map((z) => (z.id === x.id ? { ...z, done: !z.done } : z)) }))} />{x.name}{x.qty && <small>{x.qty}</small>}</label>
          <button className="x" aria-label={`Supprimer ${x.name}`} onClick={() => update((y) => ({ ...y, shopping: y.shopping.filter((z) => z.id !== x.id) }))}>✕</button></li>
      ))}</ul>
      <form className="line" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) update((x) => ({ ...x, shopping: addBuys(x.shopping, t.split(',').map((n) => ({ name: n.trim(), qty: '' })).filter((n) => n.name)) })); setText('') }}>
        <input className="field" aria-label="Ajouter aux courses" placeholder="Lait, couches, pain" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!text.trim()}>Ajouter</button>
      </form>
      {!!done.length && <div className="btns"><button onClick={() => update((x) => ({ ...x, fridge: merge(x.fridge, x.shopping.filter((y) => y.done).map((y) => y.name)), shopping: x.shopping.filter((y) => !y.done) }))}>Ranger au frigo ({done.length})</button>
        <button onClick={() => update((x) => ({ ...x, shopping: x.shopping.filter((y) => !y.done) }))}>Effacer les cochés</button></div>}
      <button className="cta" disabled={!todo.length} onClick={send}>Envoyer la liste</button>
      <p className="mute">Choisis WhatsApp, puis ton groupe Jowzi pour préparer le panier.</p>
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}

export function Kitchen({ d, update, left, open }: { d: Data; update: Update; left: () => { kcal: number; protein: number }; open: (o: Open) => void }) {
  const [view, setView] = useState<'fridge' | 'shop' | 'saved'>('fridge')
  const n = d.shopping.filter((x) => !x.done).length
  return (
    <main>
      <h1>Cuisine</h1>
      <div className="seg top-seg" role="group" aria-label="Partie">{([['fridge', 'Frigo'], ['shop', n ? `Courses (${n})` : 'Courses'], ['saved', 'Gardées']] as const).map(([v, t]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}</div>
      {view === 'fridge' && <Fridge {...{ d, update, left, open }} />}
      {view === 'shop' && <Shopping {...{ d, update }} />}
      {view === 'saved' && (d.saved.length ? d.saved.map((r) => <RecipeCard key={r.id} r={r} fridge={d.fridge} open={open} />) : <p className="card mute">Touche « Garder » dans une recette pour la retrouver ici.</p>)}
    </main>
  )
}
