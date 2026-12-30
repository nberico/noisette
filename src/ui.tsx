import { createContext, type ReactNode, useContext, useEffect, useId, useRef, useState } from 'react'
import { shrink } from './device'
import { useDictation } from './dictation'
import { usePhoto } from './store'

/** Tenue choisie, portée partout dans l'app. */
export const Wear = createContext('')
export function Pet({ mood = 'happy', size = 120, wear }: { mood?: 'happy' | 'think' | 'cheer'; size?: number; wear?: string }) {
  const chosen = useContext(Wear), on = wear ?? chosen
  const id = useId()
  const g = (n: string) => `url(#${id}${n})`
  const line = { fill: 'none', stroke: '#4A2A1A', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const eye = (x: number) => mood === 'cheer'
    ? <path key={x} d={`M${x - 9} 90q9-12 18 0`} {...line} strokeWidth="4.5" />
    : (
      <g key={x} className="eye">
        <ellipse cx={x} cy="88" rx="9" ry="11" fill="#3A2118" />
        <circle cx={x + (mood === 'think' ? 2 : -3)} cy="83" r="3.8" fill="#fff" /><circle cx={x + 3} cy="93" r="1.9" fill="#fff" opacity=".8" />
      </g>
    )
  return (
    <svg className={'pet ' + mood} width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'fur'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2A066" /><stop offset="1" stopColor="#DB7440" /></linearGradient>
        <linearGradient id={id + 'tail'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F6B27C" /><stop offset="1" stopColor="#C75F33" /></linearGradient>
        <linearGradient id={id + 'nut'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D9A05B" /><stop offset="1" stopColor="#A8692F" /></linearGradient>
      </defs>
      <ellipse cx="102" cy="190" rx="66" ry="6" fill="#223019" opacity=".1" />
      <g className="tail">
        <path d="M108 184C158 196 194 168 190 128 188 106 174 94 177 78 179 69 188 69 191 76 201 56 190 24 162 22 134 21 122 48 134 78 146 104 148 124 134 142 122 156 110 164 108 184z" fill={g('tail')} />
        <path d="M126 176c32-2 52-22 49-48-2-20-16-32-15-50 1-14 9-20 18-20-3-15-22-20-30-8-7 11-3 24 4 38 11 22 9 44-6 62-9 10-17 16-20 26z" fill="#FFD9AE" opacity=".6" />
      </g>
      {on === 'ailes' && <g fill="#BFE3F2" stroke="#7FB9D3" strokeWidth="2.5" opacity=".92"><path d="M62 134C30 96 2 104 6 128c3 18 30 24 56 16z" /><path d="M62 146c-28 0-44 14-36 28 7 12 28 4 38-14z" /><path d="M118 134c32-38 60-30 56-6-3 18-30 24-56 16z" /><path d="M118 146c28 0 44 14 36 28-7 12-28 4-38-14z" /></g>}
      {on === 'cape' && <><path d="M56 116C34 140 26 166 24 186q66 12 132 0c-2-20-10-46-32-70z" fill="#7C4BA0" /><path d="M56 116C40 138 34 164 33 187M124 116c16 22 22 48 23 71" fill="none" stroke="#5F3680" strokeWidth="3" /></>}
      <ellipse cx="72" cy="184" rx="19" ry="8.5" fill="#C9632F" /><ellipse cx="108" cy="184" rx="19" ry="8.5" fill="#C9632F" />
      <path d="M90 112c-28 0-41 25-41 46 0 20 17 28 41 28s41-8 41-28c0-21-13-46-41-46z" fill={g('fur')} />
      <path d="M90 126c-18 0-26 17-26 33 0 15 11 22 26 22s26-7 26-22c0-16-8-33-26-33z" fill="#FFF1DE" />
      <path d="M45 54C34 34 36 15 42 9c13 4 26 16 31 31z" fill={g('fur')} /><path d="M135 54c11-20 9-39 3-45-13 4-26 16-31 31z" fill={g('fur')} />
      <path d="M49 46c-5-11-5-20-3-26 8 4 14 11 17 19z" fill="#F9C4AE" /><path d="M131 46c5-11 5-20 3-26-8 4-14 11-17 19z" fill="#F9C4AE" />
      <path d="M90 33c-35 0-55 22-55 50 0 27 22 44 55 44s55-17 55-44c0-28-20-50-55-50z" fill={g('fur')} />
      <path d="M90 74c-7-13-22-15-33-8-12 8-16 23-11 35 6 15 22 23 44 23s38-8 44-23c5-12 1-27-11-35-11-7-26-5-33 8z" fill="#FFF1DE" />
      <path d="M82 37q8 10 6 20M98 37q-6 9-5 17" {...line} stroke="#C9632F" strokeWidth="4" opacity=".55" />
      {eye(66)}{eye(114)}
      {mood === 'think' && <path d="M57 69q9-6 18 0M105 69q9-6 18 0" {...line} strokeWidth="3.5" />}
      <ellipse cx="52" cy="104" rx="8.5" ry="5.5" fill="#FF9F8C" opacity=".65" /><ellipse cx="128" cy="104" rx="8.5" ry="5.5" fill="#FF9F8C" opacity=".65" />
      <path d="M84 98q6-4 12 0-1 7-6 7t-6-7z" fill="#5A3020" />
      {mood === 'cheer'
        ? <path d="M79 108q11 3 22 0-1 13-11 13t-11-13z" fill="#8C3B2E" />
        : mood === 'think' ? <path d="M81 109q9 8 18 0" {...line} strokeWidth="3.5" /> : <path d="M78 108q6 7 12 0 6 7 12 0" {...line} strokeWidth="3.5" />}
      {on === 'lunettes' && <g fill="#fff" fillOpacity=".25" stroke="#2F6B3F" strokeWidth="4.5"><circle cx="66" cy="88" r="17" /><circle cx="114" cy="88" r="17" /><path d="M83 86q7-5 14 0M49 84l-9-4M131 84l9-4" fill="none" /></g>}
      {on === 'fleur' && <g transform="translate(128 44)"><g fill="#F7A1BE">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-10" r="8.5" transform={`rotate(${a})`} />)}</g><circle r="6.5" fill="#FFD45E" /></g>}
      {on === 'noeud' && <g fill="#D9466F"><path d="M90 36C74 18 58 20 60 36s18 16 30 2z" /><path d="M90 36c16-18 32-16 30 0s-18 16-30 2z" /><circle cx="90" cy="37" r="7.5" fill="#B02F55" /></g>}
      {on === 'bonnet' && <><path d="M42 58C42 16 138 16 138 58z" fill="#3F7FB5" /><path d="M38 56q52-14 104 0 3 12-3 14-49-13-98 0-6-2-3-14z" fill="#F3F6FA" /><circle cx="90" cy="22" r="11" fill="#F3F6FA" /></>}
      {on === 'paille' && <><ellipse cx="90" cy="50" rx="72" ry="13" fill="#E8C36A" /><path d="M54 48c0-40 72-40 72 0q-36 10-72 0z" fill="#F2D386" /><path d="M54 40q36 11 72 0v9q-36 10-72 0z" fill="#C9503E" /></>}
      {on === 'couronne' && <><path d="M60 44L54 12l20 14L90 6l16 20 20-14-6 32q-30-9-60 0z" fill="#F6C33B" stroke="#C98F12" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="90" cy="30" r="4.5" fill="#D9466F" /><circle cx="70" cy="33" r="3.5" fill="#3F93CF" /><circle cx="110" cy="33" r="3.5" fill="#3F93CF" /></>}
      {on === 'echarpe' && <><path d="M52 116q38 20 76 0 7 8 2 16-40 21-80 0-5-8 2-16z" fill="#C2453B" /><path d="M114 128l16-5 6 34q-9 5-17 2z" fill="#A9352C" /><path d="M118 146l17-4M117 137l17-5" stroke="#F5D9A8" strokeWidth="3.5" /></>}
      {on === 'cape' && <path d="M54 116q36 17 72 0 4 6 0 10-36 17-72 0-4-4 0-10z" fill="#9A64C2" />}
      <g className="nut">
        <path d="M90 172c-13-5-18-14-17-25h34c1 11-4 20-17 25z" fill={g('nut')} /><path d="M79 151q1 8 5 12" {...line} stroke="#FFE3B5" strokeWidth="3" opacity=".8" />
        <path d="M70 148c0-10 9-15 20-15s20 5 20 15q-20 5-40 0z" fill="#7A4A26" /><path d="M90 134q0-5 4-7" {...line} stroke="#7A4A26" strokeWidth="4" />
      </g>
      <ellipse cx="69" cy="152" rx="10" ry="8" fill="#E5864E" transform="rotate(28 69 152)" /><ellipse cx="111" cy="152" rx="10" ry="8" fill="#E5864E" transform="rotate(-28 111 152)" />
    </svg>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet-in">
        <header><h2>{title}</h2><button className="round" aria-label="Fermer" onClick={onClose}>✕</button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Num({ label, unit, value, onChange, step = 1, min = 0, max = 9999 }: {
  label: string; unit: string; value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number
}) {
  const [text, setText] = useState(String(value).replace('.', ','))
  const put = (n: number) => {
    const v = Math.min(max, Math.max(min, Math.round(n * 10) / 10))
    setText(String(v).replace('.', ','))
    onChange(v)
  }
  return (
    <div className="num">
      <button className="round" aria-label={`Diminuer : ${label}`} onClick={() => put(value - step)}>−</button>
      <label>
        <span className="sr">{label}</span>
        <input inputMode="decimal" value={text}
          onChange={(e) => {
            setText(e.target.value)
            const n = parseFloat(e.target.value.replace(',', '.'))
            if (n >= min && n <= max) onChange(n)
          }}
          onBlur={() => put(parseFloat(text.replace(',', '.')) || value)} />
        <span>{unit}</span>
      </label>
      <button className="round" aria-label={`Augmenter : ${label}`} onClick={() => put(value + step)}>+</button>
    </div>
  )
}

export function Voice({ value, onChange, placeholder }: { value: string; onChange: (t: string) => void; placeholder: string }) {
  // base : le texte déjà là quand la phrase en cours a commencé.
  const base = useRef<string | null>(null)
  const { on, err, toggle, cancel } = useDictation(() => { base.current = null }, (t) => {
    base.current ??= value.trim() && value.trim() + ' '
    onChange(base.current + t)
  })
  // Texte envoyé, donc vidé par l'écran : la dictée ne doit pas le remettre.
  const had = useRef(value)
  useEffect(() => {
    if (!value && had.current) { cancel(); base.current = null }
    had.current = value
  }, [value])
  return (
    <div className="voice">
      <textarea rows={3} aria-label="Précisions" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <button className={'mic' + (on ? ' on' : '')} onClick={toggle} aria-pressed={on}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        {on ? 'Arrêter la dictée' : 'Dicter'}
      </button>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}

export function PhotoButton({ camera, children, className, onPhoto }: { camera?: boolean; children: ReactNode; className?: string; onPhoto: (d: string) => void }) {
  const [err, setErr] = useState('')
  return (
    <label className={className}>
      {children}
      <input className="sr" type="file" accept="image/*" capture={camera ? 'environment' : undefined}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try { onPhoto(await shrink(f)) } catch { setErr('Photo illisible.') }
        }} />
      {err && <span className="err" role="alert">{err}</span>}
    </label>
  )
}

export function Photo({ id, alt, className }: { id?: string; alt: string; className?: string }) {
  const src = usePhoto(id)
  return src ? <img className={className} src={src} alt={alt} /> : <span className={(className ?? '') + ' nophoto'} aria-hidden="true">🍽️</span>
}

export const nf = (n: number, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d })
export const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', o)
}
export const dayMonthYear = (iso: string) => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' })
export const monthYear = (iso: string) => fmt(iso, { month: 'long', year: 'numeric' })
