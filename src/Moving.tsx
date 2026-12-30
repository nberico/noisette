import { useState } from 'react'
import { type Open, planFor, type Update } from './App'
import { canCountSteps, connectHealth, mergeHealth, readHealth } from './health'
import { dayKcal, parseMove, sessionKcal, sport, SPORTS, walkMinutes } from './move'
import { addDays, isoDate, latestWeight, plan, type Plan } from './nutrition'
import type { Data, MovePlan, Profile } from './types'
import { dayMonthYear, longDate, nf, Num, Sheet, Voice } from './ui'

const weightOf = (d: Data) => latestWeight(d.weights, d.profile!.weight)
export const PRESETS: { t: string; s: string; e: string; v: string; m?: MovePlan }[] = [
  { v: 'non', t: 'Pas pour le moment', s: "J'agis seulement sur les repas", e: '🌙' },
  { v: 'doux', t: 'En douceur', s: '20 min de poussette, 5 fois par semaine', e: '👶', m: { kind: 'poussette', minutes: 20, days: 5, steps: 5000 } },
  { v: 'regulier', t: 'Régulièrement', s: '45 min de poussette, 5 fois par semaine', e: '🚶‍♀️', m: { kind: 'poussette', minutes: 45, days: 5, steps: 7000 } },
]
export const presetOf = (m?: MovePlan) => (!m ? 'non' : PRESETS.find((x) => JSON.stringify(x.m) === JSON.stringify(m))?.v ?? 'perso')

/** Ce que l'activité change à la date. */
export function MoveAdvice({ p, r, kg }: { p: Profile; r: Plan; kg: number }) {
  if (p.goal !== 'perdre' || !r.eta) return null
  const more = p.pace === 'date' && r.late && r.gap >= 10
  return (
    <div className="tip" role="status">
      <p>Effort prévu : <b>{nf(r.total)} kcal par jour</b>, dont {nf(Math.min(r.planned, r.total))} en bougeant. Arrivée estimée le <b>{dayMonthYear(r.eta)}</b>, au plus tôt.</p>
      {p.pace === 'date' && !r.late && r.planned >= 10 && <p>Ta date est tenue. Bouger te permet de moins te restreindre à table.</p>}
      {more && <p>Avec {walkMinutes(r.gap, kg)} min de poussette en plus chaque jour, ce serait vers le <b>{dayMonthYear(r.needed > r.total + r.gap ? r.best! : p.targetDate!)}</b>.</p>}
      {p.pace === 'date' && r.late && r.gap < 10 && <p>C'est l'effort maximal que je propose{p.feeding !== 'non' && " pendant l'allaitement"} : ta date est trop proche.</p>}
    </div>
  )
}

export function Caution({ p, kind }: { p: Profile; kind?: string }) {
  if (kind && !sport(kind).impact) return null
  return <p className="demo">{kind ? 'Course et sauts : ' : 'Marche douce dès que tu te sens bien. Sport plus intense : '}attends la fin de ta rééducation du périnée et l'accord de ta sage-femme{!kind && p.babyBirth && ', souvent 6 à 8 semaines après la naissance'}. Arrête en cas de douleur, fuite, lourdeur ou malaise.</p>
}

export function Moving({ d, update, open }: { d: Data; update: Update; open: (o: Open) => void }) {
  const p = d.profile!, kg = weightOf(d), today = isoDate()
  const [msg, setMsg] = useState('')
  const g = planFor(d, today)
  const mine = d.moves.filter((m) => m.date === today)
  const steps = d.steps[today] ?? 0
  const goal = p.move?.steps ?? 6000
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((date) => ({ date, min: d.moves.filter((m) => m.date === date).reduce((t, m) => t + m.minutes, 0) }))
  const done = week.reduce((t, x) => t + x.min, 0), aim = p.move ? p.move.minutes * p.move.days : 0
  const top = Math.max(60, ...week.map((x) => x.min))
  const connect = async () => {
    setMsg('')
    try {
      await connectHealth()
      const h = await readHealth()
      update((x) => ({ ...mergeHealth(x, h), autoSteps: true }))
      if (!Object.keys(h.steps).length) setMsg("Connecté, mais aucun pas trouvé. Dans Samsung Health : Paramètres, Santé Connect, autorise l'écriture des pas.")
    } catch (e) { setMsg((e as Error).message) }
  }
  return (
    <main>
      <h1>Bouger</h1>
      <section className="card">
        <h2>Aujourd'hui</h2>
        <p className="huge">{nf(steps)}<small> / {nf(goal)} pas</small></p>
        <div className="bar"><i style={{ width: Math.min(100, (steps / goal) * 100) + '%' }} /></div>
        <p className="mute">Environ {nf(dayKcal(mine, steps, kg, p.activity))} kcal dépensées en bougeant, en plus de tes journées habituelles.</p>
        {g.eatBack > 0 && <p>J'ai ajouté <b>{nf(g.eatBack)} kcal</b> à tes repas du jour, pour que tu gardes assez d'énergie.</p>}
        <ul className="plain">{mine.map((m) => (
          <li key={m.id}><span aria-hidden="true">{sport(m.kind).emoji}</span>{sport(m.kind).name}, {nf(m.minutes)} min<b>{nf(sessionKcal(m.kind, m.minutes, kg))} kcal</b><button className="x" aria-label={`Supprimer ${sport(m.kind).name}`} onClick={() => update((x) => ({ ...x, moves: x.moves.filter((y) => y.id !== m.id), ignored: m.id.startsWith('sc:') ? [...x.ignored, m.id] : x.ignored }))}>✕</button></li>
        ))}</ul>
        <button className="cta" onClick={() => open({ k: 'move' })}>+ Activité</button>
        <div className="btns">
          {!d.autoSteps && <button onClick={() => open({ k: 'steps' })}>Noter mes pas</button>}
          {canCountSteps() && !d.autoSteps && <button onClick={connect}>Relier Santé Connect</button>}
        </div>
        {d.autoSteps && <p className="mute">Pas, séances et pesées lus dans Santé Connect. <button className="link" onClick={() => update((x) => ({ ...x, autoSteps: false }))}>Arrêter</button></p>}
        {msg && <p className="err" role="alert">{msg}</p>}
      </section>
      <section className="card">
        <h2>Ces 7 jours</h2>
        <p><b>{nf(done)} min</b>{aim > 0 && ` sur ${nf(aim)} prévues`}</p>
        <div className="week" role="img" aria-label={`${done} minutes d'activité en 7 jours`}>{week.map((x) => <div key={x.date}><div className="col short"><i style={{ height: (x.min / top) * 100 + '%', left: 0, right: 0 }} /></div><small>{longDate(x.date).slice(0, 1).toUpperCase()}</small></div>)}</div>
      </section>
      <section className="card">
        <div className="head"><h2>Mon programme</h2><button className="link" onClick={() => open({ k: 'program' })}>Modifier</button></div>
        <p>{p.move ? <>{sport(p.move.kind).name}, {nf(p.move.minutes)} min, {nf(p.move.days)} fois par semaine. {nf(p.move.steps)} pas par jour.</> : 'Pas encore de programme. En bougeant, tu avances plus vite sans manger moins.'}</p>
        <MoveAdvice p={p} r={g} kg={kg} />
        <Caution p={p} />
      </section>
    </main>
  )
}

function Picks({ value, onPick }: { value?: string; onPick: (k: string) => void }) {
  return <div className="picks">{SPORTS.map((x) => <button key={x.id} aria-pressed={value === x.id} onClick={() => onPick(x.id)}><span aria-hidden="true">{x.emoji}</span> {x.name}</button>)}</div>
}

export function MoveSheet({ d, date, update, onClose }: { d: Data; date: string; update: Update; onClose: () => void }) {
  const [text, setText] = useState('')
  const [kind, setKind] = useState<string>()
  const [min, setMin] = useState(30)
  const [heard, setHeard] = useState(0)
  const say = (t: string) => {
    setText(t)
    const r = parseMove(t)
    if (r.kind) setKind(r.kind)
    if (r.minutes) { setMin(r.minutes); setHeard((n) => n + 1) }
  }
  const recent = [...new Map([...d.moves].reverse().map((m) => [m.kind + m.minutes, m])).values()].slice(0, 3)
  return (
    <Sheet title="Qu'as-tu fait ?" onClose={onClose}>
      <Voice value={text} onChange={say} placeholder="« Une demi-heure de badminton »" />
      {!!recent.length && <div className="picks">{recent.map((m) => <button key={m.id} onClick={() => { setKind(m.kind); setMin(m.minutes); setHeard((n) => n + 1) }}>↻ {sport(m.kind).name}, {m.minutes} min</button>)}</div>}
      {/* Num garde son texte : une nouvelle durée dictée le recrée. */}
      <Num key={heard} label="Durée" unit="min" step={5} min={1} max={600} value={min} onChange={setMin} />
      <Picks value={kind} onPick={setKind} />
      {kind && <p className="total"><b>{nf(sessionKcal(kind, min, weightOf(d)))} kcal</b> environ</p>}
      {kind && <Caution p={d.profile!} kind={kind} />}
      <button className="cta" disabled={!kind} onClick={() => { update((x) => ({ ...x, moves: [...x.moves, { id: crypto.randomUUID(), date, kind: kind!, minutes: min }] })); onClose() }}>{kind ? 'Enregistrer' : 'Choisis une activité'}</button>
    </Sheet>
  )
}

export function StepsSheet({ d, date, update, onClose }: { d: Data; date: string; update: Update; onClose: () => void }) {
  const [n, setN] = useState(d.steps[date] ?? 5000)
  return (
    <Sheet title="Mes pas du jour" onClose={onClose}>
      <p className="mute">Recopie le total affiché par Samsung Health.</p>
      <Num label="Pas" unit="pas" step={500} min={0} max={60000} value={n} onChange={setN} />
      <button className="cta" onClick={() => { update((x) => ({ ...x, steps: { ...x.steps, [date]: Math.round(n) } })); onClose() }}>Enregistrer</button>
    </Sheet>
  )
}

export function ProgramSheet({ d, update, onClose }: { d: Data; update: Update; onClose: () => void }) {
  const p = d.profile!, kg = weightOf(d)
  const [m, setM] = useState<MovePlan>(p.move ?? PRESETS[1].m!)
  const q = { ...p, move: m }
  return (
    <Sheet title="Mon programme" onClose={onClose}>
      <h3>Une séance</h3>
      <Num label="Durée d'une séance" unit="min" step={5} min={5} max={180} value={m.minutes} onChange={(minutes) => setM({ ...m, minutes })} />
      <h3>Combien de fois par semaine</h3>
      <Num label="Séances par semaine" unit="fois" min={1} max={7} value={m.days} onChange={(days) => setM({ ...m, days: Math.round(days) })} />
      <h3>Pas par jour, séances comprises</h3>
      <Num label="Pas par jour" unit="pas" step={500} min={1000} max={20000} value={m.steps} onChange={(steps) => setM({ ...m, steps })} />
      <MoveAdvice p={q} r={plan(q, kg, [])} kg={kg} />
      <h3>Activité</h3>
      <Picks value={m.kind} onPick={(kind) => setM({ ...m, kind })} />
      <Caution p={p} kind={m.kind} />
      <button className="cta" onClick={() => { update((x) => ({ ...x, profile: { ...x.profile!, move: m } })); onClose() }}>Enregistrer</button>
      {p.move && <div className="btns"><button onClick={() => { update((x) => ({ ...x, profile: { ...x.profile!, move: undefined } })); onClose() }}>Retirer le programme</button></div>}
    </Sheet>
  )
}
