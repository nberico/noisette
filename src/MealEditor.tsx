import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Analysis, analyse } from './ai'
import { rescale, sum } from './nutrition'
import { canScan, scanFood } from './scan'
import { savePhoto } from './store'
import { type Food, type Meal, type Profile, SLOTS, type Slot } from './types'
import { nf, Pet, Photo, Sheet, Voice } from './ui'

export const slotNow = (): Slot => {
  const h = new Date().getHours()
  return h < 11 ? 'Petit-déj' : h < 15 ? 'Déjeuner' : h < 18 ? 'Collation' : 'Dîner'
}
const BLANK: Food = { name: '', grams: 100, kcal: 0, protein: 0, carbs: 0, fat: 0 }

/** Champ d'une ligne qui s'agrandit pour montrer tout le texte. */
function Grow({ value, onChange, className, label }: { value: string; onChange: (t: string) => void; className: string; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' }
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [value])
  return <textarea ref={ref} rows={1} className={className} aria-label={label} placeholder={label} value={value}
    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))} />
}

function Row({ f, onChange, onRemove }: { f: Food; onChange: (f: Food) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(!f.name)
  const field = (label: string, k: 'kcal' | 'protein' | 'carbs' | 'fat') => (
    <label>{label}<input type="number" min="0" inputMode="decimal" value={f[k]} onChange={(e) => onChange({ ...f, [k]: Math.max(0, +e.target.value) })} /></label>
  )
  return (
    <li>
      <div className="row">
        <Grow className="name" label="Aliment" value={f.name} onChange={(name) => onChange({ ...f, name })} />
        <label className="g"><input type="number" min="0" inputMode="numeric" aria-label={`Poids de ${f.name || "l'aliment"}`} value={f.grams || ''}
          onChange={(e) => onChange(rescale(f, Math.max(0, +e.target.value)))} />g</label>
        <button className="kcal" aria-expanded={open} aria-label={`Détail de ${f.name}, ${f.kcal} kcal`} onClick={() => setOpen(!open)}>{nf(f.kcal)} kcal</button>
        <button className="x" aria-label={`Retirer ${f.name}`} onClick={onRemove}>✕</button>
      </div>
      {open && <div className="macros-edit">{field('kcal', 'kcal')}{field('Prot.', 'protein')}{field('Gluc.', 'carbs')}{field('Lip.', 'fat')}</div>}
    </li>
  )
}

export default function MealEditor({ profile, date, photo, meal, manual, scan, onSave, onDelete, onClose }: {
  profile: Profile; date: string; photo?: string; meal?: Meal; manual?: boolean; scan?: boolean
  onSave: (m: Meal) => void; onDelete?: () => void; onClose: () => void
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [slot, setSlot] = useState<Slot>(meal?.slot ?? slotNow())
  const [res, setRes] = useState<Analysis | null>(
    meal ? { title: meal.title, items: meal.items, tip: meal.tip ?? '', question: '', demo: meal.demo } : manual ? { title: '', items: [BLANK], tip: '', question: '' } : null)
  // rescale() perd l'info à 0 g : on garde la dernière valeur non nulle de chaque ligne.
  const [ref, setRef] = useState<Food[]>(res?.items ?? [])
  const show = (a: Analysis) => { setRes(a); setRef(a.items) }

  const run = async () => {
    setBusy(true); setErr('')
    try {
      show(await analyse(profile, { photo, note, previous: res?.items.filter((i) => i.name) }))
      setNote('')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const addScan = async () => {
    setErr('')
    try {
      const f = await scanFood()
      if (!f) return
      setRes((r) => { const items = [...(r?.items ?? []).filter((x) => x.name.trim()), f]; setRef(items); return { ...(r ?? { title: '', tip: '', question: '' }), items } })
    } catch (e) { setErr((e as Error).message) }
  }
  useEffect(() => { if (scan) void addScan() }, [])
  const change = (i: number, f: Food) => {
    const old = res!.items[i]
    const next = f.grams !== old.grams && old.grams === 0 && ref[i] ? rescale(ref[i], f.grams) : f
    if (next.grams > 0) setRef(ref.map((x, j) => (j === i ? next : x)))
    setRes({ ...res!, items: res!.items.map((x, j) => (j === i ? next : x)) })
  }
  const save = async () => {
    setBusy(true); setErr('')
    try {
      const items = res!.items.filter((i) => i.name.trim())
      onSave({
        id: meal?.id ?? crypto.randomUUID(), date, slot, items, tip: res!.tip, demo: res!.demo,
        title: res!.title.trim() || items.map((i) => i.name).slice(0, 2).join(', '),
        photo: meal?.photo ?? (photo ? await savePhoto(photo) : undefined),
      })
    } catch { setErr('Enregistrement impossible : espace insuffisant ?'); setBusy(false) }
  }
  const t = res && sum(res.items)
  const valid = !!res?.items.some((i) => i.name.trim())
  return (
    <Sheet title={meal ? 'Modifier le repas' : 'Nouveau repas'} onClose={onClose}>
      {photo ? <img className="shot" src={photo} alt="Ton repas" /> : meal?.photo && <Photo id={meal.photo} className="shot" alt="Ton repas" />}
      {busy && !res && <div className="wait" role="status"><Pet mood="think" size={110} /><p>{profile.pet} renifle ton assiette…</p></div>}
      {res && <>
        {res.demo && <p className="demo">DÉMO : valeurs fictives, pas ton repas.</p>}
        <Grow className="title" label="Nom du repas" value={res.title} onChange={(title) => setRes({ ...res, title })} />
        <p className="total"><b>{nf(t!.kcal)} kcal</b> · P {nf(t!.protein)} g · G {nf(t!.carbs)} g · L {nf(t!.fat)} g</p>
        {res.tip && <div className="says"><Pet mood="cheer" size={76} /><p>{res.tip}</p></div>}
        <ul className="foods">{res.items.map((f, i) => <Row key={i + '-' + res.items.length} f={f} onChange={(x) => change(i, x)}
          onRemove={() => { setRef(ref.filter((_, j) => j !== i)); setRes({ ...res, items: res.items.filter((_, j) => j !== i) }) }} />)}</ul>
        <button className="link" onClick={() => { setRef([...ref, BLANK]); setRes({ ...res, items: [...res.items, BLANK] }) }}>+ Ajouter un aliment</button>
        {canScan() && <button className="link" onClick={addScan}>+ Scanner un produit</button>}
        <div className="seg" role="group" aria-label="Moment">{SLOTS.map((s) => <button key={s} aria-pressed={s === slot} onClick={() => setSlot(s)}>{s}</button>)}</div>
      </>}
      {!(busy && !res) && <>
        <h3>{res ? res.question || 'Une précision ?' : photo ? 'Quelque chose que je ne vois pas ?' : 'Raconte-moi ce repas'}</h3>
        <Voice value={note} onChange={setNote} placeholder="Ex. : une cuillère d'huile d'olive, 150 g de riz cuit…" />
      </>}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="actions">
        {res
          ? <>
            {note.trim() && <button className="cta soft" disabled={busy} onClick={run}>{busy ? 'Je recalcule…' : 'Recalculer'}</button>}
            <button className="cta" disabled={busy || !valid} onClick={save}>Enregistrer</button>
          </>
          : !busy && <button className="cta" disabled={!photo && !note.trim()} onClick={run}>Analyser</button>}
        {!res && !busy && <button className="link" onClick={() => show({ title: '', items: [BLANK], tip: '', question: '' })}>Saisir à la main</button>}
        {onDelete && <button className="link danger" onClick={() => confirm('Supprimer ce repas ?') && onDelete()}>Supprimer ce repas</button>}
      </div>
    </Sheet>
  )
}
