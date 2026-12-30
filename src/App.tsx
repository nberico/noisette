import { App as Native } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { FoodPicker, Kitchen, RecipeSheet } from './Kitchen'
import MealEditor, { slotNow } from './MealEditor'
import { Moving, MoveSheet, ProgramSheet, StepsSheet } from './Moving'
import { installApk, newApk } from './apk'
import { canCountSteps, mergeHealth, readHealth } from './health'
import { Basket, Count, Party, Trail, Wardrobe } from './Rewards'
import { applyReminders, canRemind } from './remind'
import { canScan } from './scan'
import { spent, type Spent, testKey } from './ai'
import { canFast, fastNow, needsBackup, planFor, review, signature, tuning, usual } from './coach'
import { sport, walkMinutes } from './move'
import { applyUpdate, type Check, checkUpdate, type Release, VERSION } from './update'
import Onboarding, { Choices, FEEDING } from './Onboarding'
import { shareBackup } from './device'
import { addDays, isoDate, latestWeight, losingFast, sum } from './nutrition'
import { del, exportAll, get, importAll, savePhoto, set, useData } from './store'
import { type Data, type Meal, type Profile, type Recipe, SLOTS } from './types'
import { dayMonthYear, longDate, nf, Num, Pet, Photo, PhotoButton, Sheet, Wear } from './ui'

export type Update = (f: (d: Data) => Data) => void
export type Open =
  | { k: 'recipe'; recipe: Recipe } | { k: 'pick' } | { k: 'nuts' }
  | { k: 'move' } | { k: 'steps' } | { k: 'program' }
  | { k: 'add' } | { k: 'weight' } | { k: 'pump' } | { k: 'feeding' }
  | { k: 'meal'; photo?: string; meal?: Meal; manual?: boolean; scan?: boolean }

export { planFor }

function message(p: Profile, eaten: number, target: number, meals: number, water: number, waterGoal: number, today: boolean) {
  const say = (douce: string, drole: string, directe: string) => ({ douce, drole, directe })[p.tone]
  if (!today) return 'Tu peux compléter cette journée quand tu veux.'
  if (!meals) return say(`Coucou ${p.name}, on commence par quoi ?`, 'Mon carnet est vide. Mon ventre aussi.', 'Aucun repas noté. On commence ?')
  if (eaten > target * 1.1) return say("Une journée plus gourmande, et c'est très bien ainsi.", 'Journée généreuse ! Demain, on repart tranquille.', "Au-dessus de l'objectif. Rien à rattraper demain.")
  if (new Date().getHours() >= 20 && eaten < target * 0.7)
    return p.feeding !== 'non' ? "Tu as peu mangé aujourd'hui. Ton corps fabrique du lait : une vraie collation ?" : "Tu as peu mangé aujourd'hui. Une collation ?"
  if (water < waterGoal * 0.4) return say("Un petit verre d'eau avec moi ?", 'Même les écureuils boivent. À toi !', "Pense à boire un verre d'eau.")
  return say('Tu avances bien, un repas à la fois.', "Beau carnet ! Je range ça avec mes noisettes.", 'Bon suivi. Continue.')
}

/** Petites phrases quand on touche l'écureuil. */
const CHAT = ['Hé, ça chatouille !', 'Une caresse, une noisette ? Marché conclu.', 'Je veille sur ton carnet.', 'Tu fais du bon travail, vraiment.', "J'ai caché une noisette. J'ai oublié où.",
  'Une journée moyenne reste une belle journée.', 'Tu as pensé à souffler deux minutes ?', 'Petit pas, grand chêne.', "Bébé dort ? Alors on ne fait pas de bruit.", 'Moi aussi, je mange toutes les deux heures.', 'Je suis fier de nous.', 'La queue en panache, le moral aussi.']

function Today({ d, update, date, setDate, open }: { d: Data; update: Update; date: string; setDate: (s: string) => void; open: (o: Open) => void }) {
  const p = d.profile!
  const g = planFor(d, date)
  const meals = d.meals.filter((m) => m.date === date)
  const t = sum(meals.flatMap((m) => m.items))
  const water = d.water[date] ?? 0
  const pumps = d.pumps.filter((x) => x.date === date)
  const moved = d.moves.filter((m) => m.date === date)
  const today = isoDate()
  const left = g.kcal - t.kcal
  const C = 2 * Math.PI * 84
  const [chat, setChat] = useState(-1)
  useEffect(() => { if (chat >= 0) { const id = setTimeout(() => setChat(-1), 5000); return () => clearTimeout(id) } }, [chat])
  const share = Math.min(1, t.kcal / g.kcal)
  const pour = (ml: number) => update((x) => ({ ...x, water: { ...x.water, [date]: Math.max(0, (x.water[date] ?? 0) + ml) } }))
  return (
    <main>
      <nav className="days" aria-label="Jour">
        <button className="round" aria-label="Jour précédent" onClick={() => setDate(addDays(date, -1))}>‹</button>
        <h1>{date === today ? "Aujourd'hui" : longDate(date)}</h1>
        <button className="round" aria-label="Jour suivant" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>›</button>
      </nav>
      {date === today && <><UpdateCard /><ApkCard /><BackupCard {...{ d, update }} /></>}
      <section className="hero">
        <div className="ring">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="84" /><circle className="v" cx="100" cy="100" r="84" strokeDasharray={C} strokeDashoffset={C * (1 - share)} />
            <g className="tip-nut" style={{ transform: `rotate(${share * 360}deg)` }}><g transform="translate(184 100)"><g className="upright" style={{ transform: `rotate(${90 - share * 360}deg)` }}><g transform="translate(-20 -20)"><circle cx="20" cy="20" r="19" style={{ fill: '#fff', stroke: 'none' }} /><path d="M20 34c-8-4-10-9-9-16h18c1 7-1 12-9 16z" fill="#C98A47" /><path d="M9 18c0-6 5-8 11-8s11 2 11 8q-11 3-22 0z" fill="#7A4A26" /></g></g></g></g>
          </svg>
          <div><b><Count value={Math.abs(left)} /></b><span>{left >= 0 ? 'kcal restantes' : 'kcal en plus'}</span></div>
        </div>
        <div className="says"><button className="petbtn" aria-label={`Caresser ${p.pet}`} onClick={() => { setChat((chat + 1 + Math.floor(Math.random() * (CHAT.length - 1))) % CHAT.length); navigator.vibrate?.(15) }}><span key={chat} className={chat >= 0 ? 'boing' : ''}><Pet size={92} mood={meals.length || chat >= 0 ? 'cheer' : 'happy'} /></span></button><p key={chat}>{chat >= 0 ? CHAT[chat] : message(p, t.kcal, g.kcal, meals.length, water, g.waterMl, date === today)}</p></div>
        <p className="sumline">{nf(t.kcal)} mangées sur {nf(g.kcal)}{g.milk > 0 && <> · dont <b>{nf(g.milk)} pour le lait</b></>}{g.eatBack > 0 && <> · dont <b>{nf(g.eatBack)} pour ton activité</b></>}</p>
        <div className="macros">
          {([['Protéines', t.protein, g.protein, 'p'], ['Glucides', t.carbs, g.carbs, 'c'], ['Lipides', t.fat, g.fat, 'f']] as const).map(([n, v, max, c]) => (
            <div key={n}><span>{n}</span><div className={'bar ' + c}><i style={{ width: Math.min(100, (v / max) * 100) + '%' }} /></div><small>{nf(v)} / {nf(max)} g</small></div>
          ))}
        </div>
      </section>
      <Basket d={d} date={date} onOpen={() => open({ k: 'nuts' })} />
      {date === today && p.fast && canFast(d) && (() => { const f = fastNow(p.fast); return <p className="card" role="status">{f.eating ? <>🍽️ Repas possibles jusqu'à <b>{f.at} h</b></> : <>🌙 Pause jusqu'à <b>{f.at} h</b>. Si tu as très faim ou la tête qui tourne, mange.</>}</p> })()}
      <section className="card water">
        <div><h2>Eau</h2><p><b>{nf(water / 1000, 2)}</b> / {nf(g.waterMl / 1000, 1)} L</p></div>
        <div className="bar w"><i style={{ width: Math.min(100, (water / g.waterMl) * 100) + '%' }} /></div>
        <div className="btns"><button disabled={!water} aria-label="Retirer 250 ml" onClick={() => pour(-250)}>−</button><button onClick={() => pour(250)}>+ Verre 250 ml</button><button onClick={() => pour(500)}>+ 500 ml</button></div>
      </section>
      <button className="card meal" onClick={() => open({ k: 'move' })}>
        <span><small>Bouger</small><b>{moved.length ? moved.map((m) => `${sport(m.kind).name}, ${m.minutes} min`).join(' · ') : 'Ajouter une activité'}</b>{!!d.steps[date] && <small>{nf(d.steps[date])} pas</small>}</span><strong>+</strong>
      </button>
      {p.pumps && p.feeding !== 'non' && (
        <section className="card">
          <div className="head"><h2>Lait tiré</h2><button className="link" onClick={() => open({ k: 'pump' })}>+ Ajouter</button></div>
          {pumps.length ? <ul className="plain">{pumps.map((x) => (
            <li key={x.id}>{nf(x.ml)} ml{x.stock && ' · stock'}<button className="x" aria-label={`Supprimer ${x.ml} ml`} onClick={() => update((y) => ({ ...y, pumps: y.pumps.filter((z) => z.id !== x.id) }))}>✕</button></li>
          ))}</ul> : <p className="mute">Rien de noté ce jour.</p>}
        </section>
      )}
      <h2 className="sec">Repas</h2>
      {!meals.length && <button className="card empty" onClick={() => open({ k: 'add' })}>Ajoute ton premier repas : photo, voix ou saisie.</button>}
      {SLOTS.flatMap((s) => meals.filter((m) => m.slot === s)).map((m) => (
        <button key={m.id} className="card meal" onClick={() => open({ k: 'meal', meal: m })}>
          <Photo id={m.photo} alt="" className="thumb" />
          <span><small>{m.slot}{m.demo && ' · DÉMO'}</small><b>{m.title}</b></span><strong>{nf(sum(m.items).kcal)}<small> kcal</small></strong>
        </button>
      ))}
    </main>
  )
}

function UpdateButton({ r }: { r: NonNullable<Check['ready']> }) {
  const [msg, setMsg] = useState('')
  return (
    <>
      <button className="cta" onClick={() => applyUpdate(r.id).catch(() => setMsg("Ferme puis rouvre l'app pour l'appliquer."))}>Mettre à jour</button>
      {msg && <p role="status">{msg}</p>}
    </>
  )
}

/** Cherche au démarrage, puis au retour dans l'app, au plus toutes les 30 minutes. */
function UpdateCard() {
  const [r, setR] = useState<Check['ready']>()
  useEffect(() => {
    let last = 0
    const f = () => {
      if (document.hidden || Date.now() - last < 30 * 60_000) return
      last = Date.now()
      checkUpdate().then((x) => setR(x.ready), () => { last = 0 })
    }
    f()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  if (!r) return null
  return (
    <section className="card">
      <h2>Nouvelle version prête</h2>
      <p className="mute">Version {r.version}. L'app redémarre en quelques secondes, tes données restent.</p>
      <UpdateButton r={r} />
    </section>
  )
}

function BackupCard({ d, update }: { d: Data; update: Update }) {
  const [err, setErr] = useState('')
  if (!needsBackup(d)) return null
  const done = () => update((x) => ({ ...x, backedUp: isoDate() }))
  return (
    <section className="card">
      <h2>Mettre ton carnet à l'abri ?</h2>
      <p className="mute">Tout est seulement sur ce téléphone. Envoie une copie sur ton Drive ou par e-mail. Elle contient tes photos et ton suivi.</p>
      <div className="btns"><button onClick={async () => { try { await shareBackup(await exportAll(), `noisette-${isoDate()}.json`); done() } catch { setErr('Sauvegarde annulée ou impossible.') } }}>Sauvegarder</button><button onClick={done}>Plus tard</button></div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  )
}

function ApkCard() {
  const [r, setR] = useState<Release | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { newApk().then(setR, () => {}) }, [])
  if (!r) return null
  return (
    <section className="card">
      <h2>Nouvelle version à installer</h2>
      <p className="mute">Android te demandera de confirmer, et la première fois d'autoriser Noisette à installer. Tes données restent.</p>
      <button className="cta" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await installApk(r) } catch (e) { setErr((e as Error).message || 'Installation impossible.') } setBusy(false) }}>{busy ? 'Je télécharge…' : 'Installer'}</button>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  )
}

function Reminders({ d, update }: { d: Data; update: Update }) {
  const [err, setErr] = useState('')
  if (!canRemind()) return null
  const flip = async (k: 'water' | 'meals' | 'weigh') => {
    const remind = { ...d.remind, [k]: !d.remind[k] }
    setErr('')
    try { await applyReminders(remind, d.profile!.pet); update((x) => ({ ...x, remind })) } catch (e) { setErr((e as Error).message) }
  }
  return (
    <section className="card">
      <h2>Rappels</h2>
      <ul className="plain">{([['water', 'Eau, à 10 h, 15 h et 18 h'], ['meals', 'Repas, à 13 h et 20 h'], ['weigh', 'Pesée, le lundi à 8 h']] as const).map(([k, t]) => (
        <li key={k}><label className="check"><input type="checkbox" checked={d.remind[k]} onChange={() => flip(k)} />{t}</label></li>
      ))}</ul>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  )
}

function Week({ d }: { d: Data }) {
  const r = review(d)
  return (
    <section className="card">
      <h2>Bilan de la semaine</h2>
      {r.logged >= 3 && <ul className="plain">
        <li>Repas<b>{nf(r.kcal)} / {nf(r.goal)} kcal</b></li>
        <li>Protéines<b>{nf(r.protein)} / {nf(r.proteinGoal)} g</b></li>
        {r.water > 0 && <li>Eau<b>{nf(r.water / 1000, 1)} L par jour noté</b></li>}
        <li>Activité<b>{nf(r.minutes)} min</b></li>
      </ul>}
      {r.tips.map((t) => <p className="tip" key={t}>{t}</p>)}
    </section>
  )
}

function Tune({ d, update }: { d: Data; update: Update }) {
  const t = tuning(d)
  if (!t || d.profile!.goal !== 'perdre') return null
  if ('need' in t) return <p className="mute">{t.need}</p>
  return (
    <div>
      <p className="tip">D'après tes pesées, {Math.abs(t.real) < 0.05 ? 'ton poids est stable' : `tu ${t.real < 0 ? 'perds' : 'prends'} ${nf(Math.abs(t.real) * 1000)} g par semaine`}. Je propose <b>{nf(t.after)} kcal</b> au lieu de {nf(t.before)}.{t.after < t.before && " Si tu as oublié de noter des repas, garde l'objectif actuel."}</p>
      <div className="btns">
        <button onClick={() => update((x) => ({ ...x, adjustedOn: isoDate(), profile: { ...x.profile!, adjust: t.adjust } }))}>Ajuster</button>
        <button onClick={() => update((x) => ({ ...x, adjustedOn: isoDate() }))}>Garder l'actuel</button>
      </div>
    </div>
  )
}

function Midwife({ p, update }: { p: Profile; update: Update }) {
  const put = (minKcal?: number) => update((x) => ({ ...x, profile: { ...x.profile!, minKcal } }))
  return (
    <section className="card">
      <h2>Avis de ma sage-femme</h2>
      <label className="check"><input type="checkbox" checked={!!p.minKcal} onChange={(e) => put(e.target.checked ? 2000 : undefined)} />Elle m'a donné un minimum à manger</label>
      {!!p.minKcal && <Num label="Minimum par jour" unit="kcal" value={p.minKcal} step={50} min={1400} max={3500} onChange={put} />}
    </section>
  )
}

function Fast({ d, update }: { d: Data; update: Update }) {
  if (!canFast(d)) return null
  const f = d.profile!.fast
  const put = (fast: Profile['fast']) => update((x) => ({ ...x, profile: { ...x.profile!, fast } }))
  return (
    <section className="card">
      <h2>Jeûne de nuit</h2>
      <p className="mute">Facultatif. Ton objectif de calories ne change pas. À éviter en cas de grossesse, de diabète ou de trouble alimentaire, même ancien.</p>
      <label className="check"><input type="checkbox" checked={!!f} onChange={() => (f ? put(undefined) : confirm('Ta sage-femme ou ton médecin est d\'accord ?') && put({ hours: 12, start: 8 }))} />Suivre un jeûne de nuit</label>
      {f && <>
        <div className="seg" role="group" aria-label="Durée">{[12, 14].map((h) => <button key={h} aria-pressed={f.hours === h} onClick={() => put({ ...f, hours: h })}>{h} h</button>)}</div>
        <Num label="Premier repas" unit="h" value={f.start} min={6} max={12} onChange={(start) => put({ ...f, start: Math.round(start) })} />
      </>}
    </section>
  )
}

function Goal({ d }: { d: Data }) {
  const p = d.profile!
  const g = planFor(d, isoDate())
  if (p.goal !== 'perdre') return null
  if (latestWeight(d.weights, p.weight) <= p.target) return <p className="tip">Poids visé atteint. Bravo !</p>
  if (p.pace === 'maintien') return null
  return (
    <p className="tip">
      {g.eta ? <>{nf(p.target, 1)} kg vers le <b>{dayMonthYear(g.eta)}</b>, au plus tôt.</> : 'Pas de déficit possible pour le moment sans descendre trop bas.'}
      {p.pace === 'date' && p.targetDate && (g.late ? ` Ta date (${dayMonthYear(p.targetDate)}) est trop proche${g.gap >= 10 ? ` : ajoute ${walkMinutes(g.gap, latestWeight(d.weights, p.weight))} min de marche par jour pour t'en approcher, dans Bouger` : ' : tu peux la décaler dans Profil'}.` : ` Tu tiens ta date du ${dayMonthYear(p.targetDate)}.`)}
    </p>
  )
}

function Progress({ d, update, open }: { d: Data; update: Update; open: (o: Open) => void }) {
  const p = d.profile!
  const ws = [...d.weights].sort((a, b) => a.date.localeCompare(b.date))
  const kgs = ws.map((w) => w.kg).concat(p.goal === 'perdre' ? p.target : [])
  const lo = Math.min(...kgs) - 1, hi = Math.max(...kgs) + 1
  const t0 = Date.parse(ws[0]?.date ?? isoDate()), t1 = Date.parse(ws[ws.length - 1]?.date ?? isoDate())
  const x = (iso: string) => (t1 === t0 ? 160 : 12 + ((Date.parse(iso) - t0) / (t1 - t0)) * 296)
  const y = (kg: number) => 130 - ((kg - lo) / (hi - lo)) * 115
  const days = Array.from({ length: 7 }, (_, i) => addDays(isoDate(), i - 6)).map((date) => ({
    date, kcal: sum(d.meals.filter((m) => m.date === date).flatMap((m) => m.items)).kcal, goal: planFor(d, date).kcal, water: d.water[date] ?? 0 }))
  const logged = days.filter((z) => z.kcal > 0)
  const top = Math.max(...days.map((z) => Math.max(z.kcal, z.goal)))
  const delta = ws.length > 1 ? ws[ws.length - 1].kg - ws[0].kg : 0
  const shots = ws.filter((w) => w.photo)
  return (
    <main>
      <h1>Progrès</h1>
      <section className="card">
        <div className="head"><h2>Poids</h2><button className="link" onClick={() => open({ k: 'weight' })}>+ Pesée</button></div>
        <p className="huge">{nf(latestWeight(ws, p.weight), 1)}<small> kg{ws.length > 1 && ` (${delta > 0 ? '+' : '−'}${nf(Math.abs(delta), 1)} depuis le début)`}</small></p>
        {losingFast(ws, p.babyBirth) && <p className="demo" role="status">Tu perds plus de 500 g par semaine. Mange un peu plus et parles-en à ta sage-femme ou à ton médecin.</p>}
        <svg className="chart" viewBox="0 0 320 145" role="img" aria-label="Courbe de poids">
          {p.goal === 'perdre' && <><line x1="0" x2="320" y1={y(p.target)} y2={y(p.target)} className="goal" /><text x="2" y={y(p.target) - 5}>Visé : {nf(p.target, 1)} kg</text></>}
          <polyline points={ws.map((w) => `${x(w.date)},${y(w.kg)}`).join(' ')} />
          {ws.map((w) => <circle key={w.date} cx={x(w.date)} cy={y(w.kg)} r="4.5"><title>{longDate(w.date)} : {nf(w.kg, 1)} kg</title></circle>)}
        </svg>
        <Goal d={d} />
        <Tune {...{ d, update }} />
      </section>
      <Trail d={d} />
      <Week d={d} />
      <section className="card">
        <h2>7 derniers jours</h2>
        <div className="week" role="img" aria-label={days.map((z) => `${longDate(z.date)} : ${nf(z.kcal)} kcal`).join(', ')}>
          {days.map((z) => <div key={z.date}><div className="col"><i style={{ height: (z.kcal / top) * 100 + '%' }} /><u style={{ bottom: (z.goal / top) * 100 + '%' }} /></div><small>{longDate(z.date)[0].toUpperCase()}</small></div>)}
        </div>
        <p className="mute">{logged.length ? `Moyenne : ${nf(logged.reduce((s, z) => s + z.kcal, 0) / logged.length)} kcal sur ${logged.length} jour${logged.length > 1 ? 's' : ''} noté${logged.length > 1 ? 's' : ''}. Trait : objectif.` : 'Note un repas pour voir tes moyennes.'}</p>
        <p className="mute">Eau : {nf(days.reduce((s, z) => s + z.water, 0) / 7000, 1)} L par jour en moyenne.</p>
      </section>
      {!!shots.length && <section className="card"><h2>Photos</h2><div className="shots">{shots.map((w) => <figure key={w.date}><Photo id={w.photo} alt={`Photo du ${longDate(w.date)}`} /><figcaption>{nf(w.kg, 1)} kg<br />{w.date.split('-').reverse().slice(0, 2).join('/')}</figcaption></figure>)}</div></section>}
      {!!ws.length && <section className="card"><h2>Pesées</h2><ul className="plain">{[...ws].reverse().map((w) => (
        <li key={w.date}>{longDate(w.date)}<b>{nf(w.kg, 1)} kg</b><button className="x" aria-label={`Supprimer la pesée du ${longDate(w.date)}`} onClick={() => {
          if (!confirm('Supprimer cette pesée et sa photo ?')) return
          update((z) => ({ ...z, weights: z.weights.filter((v) => v.date !== w.date) }))
          if (w.photo) del(w.photo)
        }}>✕</button></li>))}</ul></section>}
    </main>
  )
}

function Settings({ d, update, onEdit, open }: { d: Data; update: Update; onEdit: () => void; open: (o: Open) => void }) {
  const p = d.profile!
  const [key, setKey] = useState('')
  const [saved, setSaved] = useState(false)
  const [test, setTest] = useState('')
  const [cost, setCost] = useState<Spent | null>(null)
  const tryKey = async () => {
    setTest('Je teste…')
    try { await testKey((await get<string>('apiKey'))!); setTest('Tout marche : tes vrais plats seront analysés.') } catch (e) { setTest((e as Error).message) }
    setCost(await spent())
  }
  const [upd, setUpd] = useState<Check>()
  const [msg, setMsg] = useState('')
  useEffect(() => { get<string>('apiKey').then((k) => setSaved(!!k)); spent().then(setCost) }, [])
  const g = planFor(d, isoDate())
  return (
    <main>
      <h1>{p.name}</h1>
      <section className="card">
        <h2>Mon plan</h2>
        <p className="huge">{nf(g.kcal)}<small> kcal aujourd'hui</small></p>
        <p className="mute">Dépense {nf(g.maintenance - g.milk)} + lait {nf(g.milk)} − déficit {nf(g.deficit)}{g.eatBack > 0 && ` + activité ${nf(g.eatBack)}`}{!!p.adjust && `. Dépense ajustée de ${p.adjust > 0 ? '+' : '−'}${nf(Math.abs(p.adjust))} selon tes pesées`}</p>
        <Goal d={d} />
        <button className="cta soft" onClick={onEdit}>Modifier mon profil</button>
      </section>
      <button className="card meal" onClick={() => open({ k: 'feeding' })}><span><small>Allaitement</small><b>{FEEDING.find((f) => f.v === p.feeding)!.t}{p.feeding === 'partiel' && ` : ${nf(p.feeds)} par jour`}{p.pumps && ' + tirages'}</b></span><strong>›</strong></button>
      <Midwife p={p} update={update} />
      <Fast d={d} update={update} />
      <Reminders d={d} update={update} />
      <section className="card">
        <h2>Analyse par IA</h2>
        <p className="mute">{saved ? 'Clé enregistrée sur ce téléphone.' : 'Sans clé, les analyses sont fictives.'} Les photos de repas et tes précisions sont envoyées à Anthropic. Tes photos de progression ne le sont jamais.</p>
        <input className="field" type="password" autoComplete="off" aria-label="Clé API Claude" placeholder="Clé API Claude" value={key} onChange={(e) => setKey(e.target.value)} />
        <div className="btns"><button disabled={!key.trim()} onClick={async () => { await set('apiKey', key.trim()); setKey(''); setSaved(true); await tryKey() }}>Enregistrer</button>
          {saved && <><button onClick={tryKey}>Tester</button><button onClick={async () => { await del('apiKey'); setSaved(false); setTest('') }}>Retirer la clé</button></>}</div>
        {test && <p role="status">{test}</p>}
        {!!cost?.n && <p className="mute">Ce mois-ci : {nf(cost.n)} appel{cost.n > 1 ? 's' : ''}, environ {nf(cost.usd, 2)} $.</p>}
      </section>
      <section className="card">
        <h2>Version {VERSION}</h2>
        <div className="btns"><button onClick={async () => { setUpd({ msg: 'Je regarde…' }); try { setUpd(await checkUpdate()) } catch (e) { setUpd({ msg: (e as Error).message }) } }}>Chercher une mise à jour</button></div>
        {upd && <p role="status">{upd.msg}</p>}
        {upd?.ready && <UpdateButton r={upd.ready} />}
      </section>
      <section className="card">
        <h2>Repères</h2>
        <details><summary>Quand appeler</summary>
          <p><b>Tout de suite, le 15 :</b> vomissements, gros malaise, mal au ventre ou essoufflement, surtout après des repas sautés ou un régime strict.</p>
          <p><b>Idées noires :</b> le 3114, jour et nuit, gratuit. En danger immédiat, le 15.</p>
          <p><b>Vite, ta sage-femme ou ton médecin :</b> tristesse ou épuisement depuis plus de deux semaines, baisse de lait, tétées difficiles.</p>
          <p><b>Bébé, le jour même :</b> difficile à réveiller, tète mal, moins de 6 couches mouillées par jour ou poids qui stagne.</p>
        </details>
        <details><summary>D'où viennent les chiffres</summary>
          <p><b>Publiés :</b> dépense de repos (Mifflin-St Jeor, avec une erreur courante de 10 %), coût du lait (EFSA, FAO/OMS), eau et supplément de protéines (EFSA), minimum de 1 800 kcal en allaitement (Institute of Medicine), IMC minimal de 18,5 (OMS).</p>
          <p><b>Choix prudents de l'app :</b> 8 semaines sans déficit, 300 kcal de déficit au plus en allaitement et 450 sinon, minimum de 1 400 kcal hors allaitement, 1,2 g de protéines par kilo, 80 kcal par tétée, effort total de 500 kcal par jour au plus en allaitement et 550 sinon, repas et activité ensemble.</p>
          <p><b>Activités :</b> valeurs moyennes du Compendium 2024 des activités physiques, sans l'énergie du repos.</p>
          <p>Ces repères ne remplacent pas l'avis de ta sage-femme ou de ton médecin.</p>
        </details>
      </section>
      <section className="card">
        <h2>Sauvegarde</h2>
        <p className="mute">Tout est sur ce téléphone. Exporte de temps en temps : désinstaller l'app efface tout. Le fichier contient tes photos.</p>
        <div className="btns">
          <button onClick={async () => { try { await shareBackup(await exportAll(), `noisette-${isoDate()}.json`); update((x) => ({ ...x, backedUp: isoDate() })) } catch { setMsg('Export annulé ou impossible.') } }}>Exporter</button>
          <label className="btn">Importer<input className="sr" type="file" accept="application/json,.json" onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f || !confirm('Remplacer les données actuelles par cette sauvegarde ?')) return
            try { await importAll(await f.text()); location.reload() } catch { setMsg("Ce fichier n'est pas une sauvegarde Noisette.") }
          }} /></label>
        </div>
        {msg && <p className="err" role="alert">{msg}</p>}
      </section>
    </main>
  )
}

function WeightSheet({ d, update, onClose }: { d: Data; update: Update; onClose: () => void }) {
  const [kg, setKg] = useState(latestWeight(d.weights, d.profile!.weight))
  const [photo, setPhoto] = useState<string>()
  const [err, setErr] = useState('')
  return (
    <Sheet title="Pesée du jour" onClose={onClose}>
      <Num label="Poids" unit="kg" step={0.1} min={35} max={250} value={kg} onChange={setKg} />
      {photo && <img className="shot tall" src={photo} alt="Photo de progression" />}
      <div className="btns"><PhotoButton camera className="btn" onPhoto={setPhoto}>Prendre une photo</PhotoButton><PhotoButton className="btn" onPhoto={setPhoto}>Galerie</PhotoButton></div>
      <p className="mute">Photo facultative. Elle reste sur ce téléphone.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="cta" onClick={async () => {
        try {
          const date = isoDate(), old = d.weights.find((w) => w.date === date)
          const id = photo ? await savePhoto(photo) : old?.photo
          update((x) => ({ ...x, weights: [...x.weights.filter((w) => w.date !== date), { date, kg, photo: id }] }))
          if (photo && old?.photo) del(old.photo)
          onClose()
        } catch { setErr('Enregistrement impossible.') }
      }}>Enregistrer</button>
    </Sheet>
  )
}

function PumpSheet({ feeding, date, update, onClose }: { feeding: Profile['feeding']; date: string; update: Update; onClose: () => void }) {
  const [ml, setMl] = useState(100)
  const [use, setUse] = useState<'bebe' | 'stock'>('bebe')
  return (
    <Sheet title="Lait tiré" onClose={onClose}>
      <Num label="Quantité" unit="ml" step={10} min={5} max={1000} value={ml} onChange={setMl} />
      <Choices value={use} onPick={setUse} opts={[
        { v: 'bebe', t: 'Pour bébé', s: feeding === 'exclusif' ? "Remplace une tétée : déjà compté dans l'allaitement exclusif" : 'Ajoute des calories à ta journée', e: '🍼' },
        { v: 'stock', t: 'En plus, pour le stock', s: 'Ajoute des calories à ta journée', e: '❄️' }]} />
      <button className="cta" onClick={() => { update((x) => ({ ...x, pumps: [...x.pumps, { id: crypto.randomUUID(), date, ml, stock: use === 'stock' }] })); onClose() }}>Ajouter</button>
    </Sheet>
  )
}

function FeedingSheet({ p, update, onClose }: { p: Profile; update: Update; onClose: () => void }) {
  const [f, setF] = useState({ feeding: p.feeding, feeds: p.feeds, pumps: p.pumps })
  return (
    <Sheet title="Allaitement" onClose={onClose}>
      <Choices value={f.feeding} opts={FEEDING} onPick={(feeding) => setF({ ...f, feeding, pumps: feeding === 'tirage' || (feeding !== 'non' && f.pumps) })} />
      {f.feeding === 'partiel' && <><h3>Tétées par jour</h3><Num label="Tétées" unit="par jour" min={0} max={12} value={f.feeds} onChange={(feeds) => setF({ ...f, feeds })} /></>}
      {(f.feeding === 'exclusif' || f.feeding === 'partiel') && <label className="check"><input type="checkbox" checked={f.pumps} onChange={(e) => setF({ ...f, pumps: e.target.checked })} /> Je tire aussi mon lait</label>}
      <button className="cta" onClick={() => { update((x) => ({ ...x, profile: { ...x.profile!, ...f } })); onClose() }}>Enregistrer</button>
    </Sheet>
  )
}

export default function App() {
  const { data: d, update, error } = useData()
  const [tab, setTab] = useState<'today' | 'kitchen' | 'move' | 'progress' | 'me'>('today')
  const [date, setDate] = useState(isoDate())
  const [sheet, setSheet] = useState<Open | null>(null)
  const [editing, setEditing] = useState(false)
  // L'app peut rester ouverte en arrière-plan : on revient au jour courant.
  useEffect(() => {
    let seen = isoDate()
    const f = () => { if (!document.hidden && isoDate() !== seen) setDate((seen = isoDate())) }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  // Pas : relus au démarrage et à chaque retour dans l'app.
  const auto = !!d?.autoSteps
  useEffect(() => {
    if (!auto || !canCountSteps()) return
    const f = () => { if (!document.hidden) readHealth().then((h) => update((x) => mergeHealth(x, h))).catch(() => {}) }
    f()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [auto])
  // Activité ou allaitement modifiés : la correction apprise repart de zéro.
  const sig = d?.profile ? signature(d.profile) : ''
  useEffect(() => {
    if (sig && d!.sig !== sig) update((x) => (x.sig ? { ...x, sig, since: isoDate(), adjustedOn: '', profile: { ...x.profile!, adjust: 0 } } : { ...x, sig }))
  }, [sig])
  useEffect(() => { scrollTo(0, 0) }, [tab])
  // Bouton retour Android : ferme la fenêtre, revient au journal, puis quitte.
  const back = useRef(() => {})
  back.current = () => {
    if (sheet) setSheet(null)
    else if (editing) setEditing(false)
    else if (tab !== 'today') setTab('today')
    else Native.minimizeApp()
  }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = Native.addListener('backButton', () => back.current())
    return () => void h.then((x) => x.remove())
  }, [])
  if (!d) return <div className="wait">{error || <Pet />}</div>
  if (!d.profile || editing)
    return <Onboarding initial={d.profile ? { ...d.profile, weight: latestWeight(d.weights, d.profile.weight) } : undefined} onCancel={() => setEditing(false)}
      onDone={(profile) => {
        update((x) => {
          const date = isoDate(), old = x.weights.find((w) => w.date === date)
          const same = x.weights.length > 0 && latestWeight(x.weights, 0) === profile.weight
          return { ...x, profile, weights: same ? x.weights : [...x.weights.filter((w) => w.date !== date), { date, kg: profile.weight, photo: old?.photo }] }
        })
        setEditing(false)
        setTab('today')
      }} />
  const p = d.profile
  const close = () => setSheet(null)
  const openMeal = (photo?: string, manual?: boolean) => setSheet({ k: 'meal', photo, manual })
  return (
    <Wear value={d.wear}>
      {error && <p className="err top" role="alert">{error}</p>}
      {tab === 'today' && <Today {...{ d, update, date, setDate }} open={setSheet} />}
      {tab === 'kitchen' && <Kitchen {...{ d, update }} left={() => { const g = planFor(d, isoDate()), t = sum(d.meals.filter((m) => m.date === isoDate()).flatMap((m) => m.items)); return { kcal: Math.max(0, g.kcal - t.kcal), protein: Math.max(0, Math.round(g.protein - t.protein)) } }} open={setSheet} />}
      {tab === 'move' && <Moving {...{ d, update }} open={setSheet} />}
      {tab === 'progress' && <Progress {...{ d, update }} open={setSheet} />}
      {tab === 'me' && <Settings d={d} update={update} onEdit={() => setEditing(true)} open={setSheet} />}
      <nav className="tabs" aria-label="Menu">
        <button aria-current={tab === 'today' ? 'page' : undefined} onClick={() => { setTab('today'); setDate(isoDate()) }}>Journal</button>
        <button aria-current={tab === 'kitchen' ? 'page' : undefined} onClick={() => setTab('kitchen')}>Cuisine</button>
        <button aria-current={tab === 'move' ? 'page' : undefined} onClick={() => { setTab('move'); setDate(isoDate()) }}>Bouger</button>
        <button aria-current={tab === 'progress' ? 'page' : undefined} onClick={() => setTab('progress')}>Progrès</button>
        <button aria-current={tab === 'me' ? 'page' : undefined} onClick={() => setTab('me')}>Profil</button>
        <button className="fab" aria-label="Ajouter" onClick={() => { if (tab !== 'today') setDate(isoDate()); setSheet({ k: 'add' }) }}>+</button>
      </nav>
      {sheet?.k === 'add' && (
        <Sheet title={date === isoDate() ? 'On ajoute quoi ?' : `Ajouter au ${longDate(date)}`} onClose={close}>
          <div className="grid">
            <PhotoButton camera className="tile main" onPhoto={openMeal}><span aria-hidden="true">📷</span>Photo du plat</PhotoButton>
            <button className="tile" onClick={() => openMeal()}><span aria-hidden="true">🎙️</span>Décrire</button>
            <PhotoButton className="tile" onPhoto={openMeal}><span aria-hidden="true">🖼️</span>Galerie</PhotoButton>
            <button className="tile" onClick={() => openMeal(undefined, true)}><span aria-hidden="true">✏️</span>À la main</button>
            {canScan() && <button className="tile" onClick={() => setSheet({ k: 'meal', manual: true, scan: true })}><span aria-hidden="true">🏷️</span>Code-barres</button>}
            <button className="tile" onClick={() => setSheet({ k: 'move' })}><span aria-hidden="true">👟</span>Activité</button>
            <button className="tile" onClick={() => setSheet({ k: 'weight' })}><span aria-hidden="true">⚖️</span>Pesée</button>
            {p.pumps && p.feeding !== 'non' && <button className="tile" onClick={() => setSheet({ k: 'pump' })}><span aria-hidden="true">🥛</span>Lait tiré</button>}
          </div>
          {!!usual(d.meals).length && <><h3>Refaire un repas</h3><ul className="plain">{usual(d.meals).map((m) => (
            <li key={m.id}>{m.title}<b>{nf(sum(m.items).kcal)} kcal</b><button className="btn" aria-label={`Ajouter ${m.title}`} onClick={() => {
              update((x) => ({ ...x, meals: [...x.meals, { id: crypto.randomUUID(), date, slot: slotNow(), title: m.title, items: m.items }] })); close(); setTab('today')
            }}>+</button></li>
          ))}</ul></>}
        </Sheet>
      )}
      {sheet?.k === 'meal' && <MealEditor profile={p} date={sheet.meal?.date ?? date} photo={sheet.photo} meal={sheet.meal} manual={sheet.manual} scan={sheet.scan} onClose={close}
        onSave={(m) => { update((x) => ({ ...x, meals: [...x.meals.filter((y) => y.id !== m.id), m] })); close(); setTab('today') }}
        onDelete={sheet.meal && (() => { const m = sheet.meal!; update((x) => ({ ...x, meals: x.meals.filter((y) => y.id !== m.id) })); if (m.photo) del(m.photo); close() })} />}
      {sheet?.k === 'pick' && <FoodPicker d={d} update={update} onClose={close} />}
      {sheet?.k === 'recipe' && <RecipeSheet recipe={sheet.recipe} d={d} update={update} onClose={close} onEaten={() => { close(); setTab('today'); setDate(isoDate()) }} />}
      {sheet?.k === 'weight' && <WeightSheet {...{ d, update }} onClose={close} />}
      {sheet?.k === 'pump' && <PumpSheet feeding={p.feeding} date={date} update={update} onClose={close} />}
      {sheet?.k === 'move' && <MoveSheet d={d} date={date} update={update} onClose={close} />}
      {sheet?.k === 'steps' && <StepsSheet d={d} date={date} update={update} onClose={close} />}
      {sheet?.k === 'program' && <ProgramSheet d={d} update={update} onClose={close} />}
      {sheet?.k === 'feeding' && <FeedingSheet p={p} update={update} onClose={close} />}
      {sheet?.k === 'nuts' && <Wardrobe d={d} update={update} onClose={close} />}
      <Party d={d} update={update} ready={!sheet} />
    </Wear>
  )
}
