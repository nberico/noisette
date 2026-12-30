import { useEffect, useMemo, useRef, useState } from 'react'
import type { Update } from './App'
import { isoDate } from './nutrition'
import { cheers, GESTURES, ledger, OUTFITS, remember, trail } from './reward'
import type { Data } from './types'
import { longDate, nf, Pet, Sheet } from './ui'

export function Nut({ size = 28, kind = 'on' }: { size?: number; kind?: 'on' | 'off' | 'gold' }) {
  const [cap, body, shine] = { on: ['#7A4A26', '#C98A47', '#FFE3B5'], gold: ['#B07A10', '#F4BE3A', '#FFF6D2'], off: ['#C9D6BA', '#DFE8D4', '#EDF3E4'] }[kind]
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 37C9 32 6 25 7 15h26c1 10-2 17-13 22z" fill={body} /><path d="M11 19q1 7 4 10" fill="none" stroke={shine} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M4 16C4 8 11 5 20 5s16 3 16 11q-16 4-32 0z" fill={cap} /><path d="M20 5q0-3 3-4" fill="none" stroke={cap} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** Chiffre qui défile jusqu'à sa nouvelle valeur. */
export function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const a = from.current
    if (a === value) return
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) { from.current = value; setShown(value); return }
    let id = 0
    const t0 = performance.now()
    const f = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 600)), v = k === 1 ? value : Math.round(a + (value - a) * (1 - (1 - k) ** 3))
      from.current = v
      setShown(v)
      if (k < 1) id = requestAnimationFrame(f)
    }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [value])
  return <>{nf(shown)}</>
}

/** Les 4 noisettes du jour et la semaine en cours. */
export function Basket({ d, date, onOpen }: { d: Data; date: string; onOpen: () => void }) {
  const l = useMemo(() => ledger(d), [d])
  const got = l.days.get(date), today = isoDate()
  const active = l.week.filter((x) => x.n).length
  return (
    <section className="card basket">
      <div className="head"><h2>{date === today ? 'Noisettes du jour' : 'Noisettes de ce jour'}</h2>
        <button className="purse" aria-label={`${l.total} noisettes, voir les tenues`} onClick={onOpen}><Nut size={22} /><b><Count value={l.total} /></b> ›</button></div>
      <ul className="gestures">{GESTURES.map((g) => {
        const on = !!got?.has(g.k)
        return <li key={g.k} className={on ? 'on' : ''}><span key={String(on)}><Nut size={42} kind={on ? 'on' : 'off'} /></span><small>{g.t}<span className="sr">{on ? ' : gagnée' : ' : à gagner'}</span></small></li>
      })}</ul>
      {date === today && <>
        <div className="weekline" role="img" aria-label={`Jours actifs cette semaine : ${active}`}>
          {l.week.map((x) => <i key={x.date} className={(x.n ? 'on' : '') + (x.date === today ? ' now' : '')}>{longDate(x.date)[0].toUpperCase()}</i>)}
          <Nut size={32} kind={active >= 5 ? 'gold' : 'off'} />
        </div>
        <p className="mute">{active >= 5 ? 'Noisette dorée gagnée cette semaine !' : `Encore ${5 - active} jour${active < 4 ? 's' : ''} avec moi pour la noisette dorée.`}{l.streak > 1 && <> Série : <b>{l.streak} jours</b>.</>}</p>
      </>}
    </section>
  )
}

export function Wardrobe({ d, update, onClose }: { d: Data; update: Update; onClose: () => void }) {
  const l = useMemo(() => ledger(d), [d])
  const has = (k: string, at: number) => l.total >= at || !!d.cheered?.includes('tenue:' + k)
  const next = OUTFITS.find((o) => !has(o.k, o.at)), prev = [...OUTFITS].reverse().find((o) => has(o.k, o.at))?.at ?? 0
  return (
    <Sheet title={`Les tenues de ${d.profile!.pet}`} onClose={onClose}>
      <div className="stage"><Pet key={d.wear} size={170} mood="cheer" /></div>
      <p className="purse big-purse"><Nut size={30} /><b>{nf(l.total)}</b> noisette{l.total > 1 ? 's' : ''}</p>
      {next && <><div className="bar"><i style={{ width: Math.max(4, Math.min(100, ((l.total - prev) / (next.at - prev)) * 100)) + '%', background: 'var(--nut)' }} /></div>
        <p className="mute">{next.t} dans {nf(Math.max(1, next.at - l.total))} noisette{next.at - l.total > 1 ? 's' : ''}.</p></>}
      <div className="outfits">
        <button aria-pressed={!d.wear} onClick={() => update((x) => ({ ...x, wear: '' }))}><Pet size={72} wear="" />Au naturel</button>
        {OUTFITS.map((o) => has(o.k, o.at)
          ? <button key={o.k} aria-pressed={d.wear === o.k} onClick={() => update((x) => ({ ...x, wear: o.k }))}><Pet size={72} wear={o.k} />{o.t}</button>
          : <button key={o.k} className="locked" disabled><Pet size={72} wear={o.k} /><span><Nut size={16} /> {o.at}</span></button>)}
      </div>
      <h3>Comment gagner des noisettes</h3>
      <p className="mute">Chaque jour, une noisette par geste : {GESTURES.map((g) => g.t[0].toLowerCase() + g.t.slice(1)).join(', ')}. Dès 5 jours dans la semaine, une noisette dorée en rapporte 5 de plus. Un jour manqué ne casse pas ta série.</p>
    </Sheet>
  )
}

const point = (t: number) => ({ x: 24 + 262 * t, y: 84 + 30 * Math.sin(t * Math.PI * 3) })
export function Trail({ d }: { d: Data }) {
  const t = useMemo(() => trail(d), [d])
  if (!t) return null
  const line = Array.from({ length: 61 }, (_, i) => point(i / 60)).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')
  const me = point(t.at * 0.94)
  return (
    <section className="card">
      <h2>Le chemin du grand chêne</h2>
      <div className="trail">
        <svg viewBox="0 0 320 140" role="img" aria-label={`Étape ${t.reached} sur ${t.steps}`}>
          <path d="M0 124q80-16 160-4t160-6v26H0z" fill="var(--soft)" />
          <polyline points={line} className="way" />
          <path d="M288 116q4-22 0-42h12q-4 20 2 42z" fill="#8A5A34" /><circle cx="294" cy="56" r="21" fill="#4E8B4F" /><circle cx="277" cy="66" r="14" fill="#5E9C5A" /><circle cx="308" cy="68" r="12" fill="#5E9C5A" />
          {Array.from({ length: t.steps - 1 }, (_, i) => { const q = point((i + 1) / t.steps); return <circle key={i} cx={q.x} cy={q.y} r="6.5" className={'stone' + (i < t.reached ? ' on' : '')} /> })}
        </svg>
        <span className="walker" style={{ left: (me.x / 320) * 100 + '%', top: (me.y / 140) * 100 + '%' }}><Pet size={58} mood={t.reached ? 'cheer' : 'happy'} /></span>
      </div>
      <p className="mute">{t.reached === t.steps ? 'Arrivée au grand chêne. Bravo !' : <><b>Étape {t.reached} sur {t.steps}.</b> {t.left >= 0.05 && `La prochaine est à ${nf(t.left, 1)} kg.`} À ton rythme, sans te presser.</>}</p>
    </section>
  )
}

const BITS = ['🌰', '🍂', '✨', '🍃', '💛']
function Confetti({ n = 28 }: { n?: number }) {
  return <div className="confetti" aria-hidden="true">{Array.from({ length: n }, (_, i) => (
    <i key={i} style={{ left: ((i * 37) % 100) + '%', animationDelay: ((i * 53) % 90) / 100 + 's', animationDuration: 2 + ((i * 29) % 14) / 10 + 's', fontSize: 16 + ((i * 7) % 14) }}>{BITS[i % BITS.length]}</i>
  ))}</div>
}

/** Fête ce qui vient d'être atteint. ready : aucune fenêtre ouverte. */
export function Party({ d, update, ready }: { d: Data; update: Update; ready: boolean }) {
  const all = useMemo(() => cheers(d), [d])
  const first = d.cheered === null
  const fresh = first ? [] : all.filter((c) => !d.cheered!.includes(c.id))
  const top = fresh.find((c) => !c.small), small = !top && fresh.find((c) => c.small)
  const ids = all.map((c) => c.id)
  const mark = (wear?: string) => update((x) => ({ ...x, cheered: remember(x.cheered ?? [], ids), wear: wear ?? x.wear }))
  const [toast, setToast] = useState('')
  const ref = useRef<HTMLDialogElement>(null)
  const show = ready && (first || !!top)
  useEffect(() => { if (show) { ref.current?.showModal(); navigator.vibrate?.([40, 60, 40]) } }, [show])
  useEffect(() => {
    if (!small || !ready) return
    setToast(small.title + ' ' + small.text)
    navigator.vibrate?.(40)
    mark()
  }, [small && small.id, ready])
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(''), 3600); return () => clearTimeout(id) } }, [toast])
  if (toast) return <><Confetti n={18} /><p className="toast" role="status">{toast}</p></>
  if (!show) return null
  const total = first ? ledger(d).total : 0
  return (
    <dialog ref={ref} className="party" aria-labelledby="party-t" onCancel={(e) => { e.preventDefault(); mark() }}>
      <Confetti />
      <div className="party-in">
        <div className="halo"><Pet size={180} mood="cheer" wear={top?.outfit?.k} /></div>
        <h1 id="party-t">{first ? 'On ramasse des noisettes ?' : top!.title}</h1>
        <p>{first ? `Chaque petit geste me rapporte une noisette, et elles débloquent mes tenues.${total ? ` Ton carnet t'en donne déjà ${nf(total)} !` : ''}` : top!.text}</p>
        {fresh.filter((c) => c !== top && !c.small).slice(0, 2).map((c) => <p key={c.id} className="also"><Nut size={18} kind="gold" /> {c.title}</p>)}
        {top?.outfit
          ? <><button className="cta" onClick={() => mark(top.outfit!.k)}>Porter tout de suite</button><button className="link" onClick={() => mark()}>Plus tard</button></>
          : <button className="cta" onClick={() => mark()}>{first ? "C'est parti" : 'On continue'}</button>}
      </div>
    </dialog>
  )
}
