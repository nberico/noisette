import { useEffect, useRef, useState } from 'react'
import { listen } from './device'

/** Après 15 s sans parole, on ne relance plus : l'arrêt tombe entre 15 et 20 s environ. */
export const SILENCE = 15_000
/** Le texte final arrive parfois juste après le signal de fin. */
const SETTLE = 600

/** Dictée continue : Android s'arrête à chaque blanc, on relance jusqu'au bouton ou à un long silence. */
export function useDictation(onSegment: (t: string) => void, onLive?: (t: string) => void) {
  const [on, setOn] = useState(false)
  const [live, setLive] = useState('')
  const [err, setErr] = useState('')
  const active = useRef(false)
  const last = useRef(0)
  const gen = useRef(0)
  const stop = useRef<() => void>(() => {})
  const flush = useRef<() => void>(() => {})
  const cb = useRef({ onSegment, onLive })
  cb.current = { onSegment, onLive }

  const round = async () => {
    let heard = ''
    let done = false
    const mine = gen.current
    const finish = () => {
      if (done) return
      done = true
      setLive('')
      if (heard && mine === gen.current) cb.current.onSegment(heard)
      if (!active.current) return
      stop.current()
      if (Date.now() - last.current >= SILENCE) { active.current = false; setOn(false); return }
      void round()
    }
    flush.current = finish
    try {
      const s = await listen((t) => {
        if (done || !t || mine !== gen.current) return
        if (t !== heard) last.current = Date.now()
        heard = t
        setLive(t)
        cb.current.onLive?.(t)
      }, () => setTimeout(finish, SETTLE))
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
      setTimeout(flush.current, SETTLE)
      return
    }
    // Un arrêt tout récent peut avoir une fin en attente : on la règle avant de repartir.
    flush.current()
    setErr('')
    last.current = Date.now()
    active.current = true
    setOn(true)
    void round()
  }
  /** Arrêt net : ce qui arrive encore est jeté. */
  const cancel = () => { gen.current++; if (active.current) toggle(); setLive('') }
  useEffect(() => () => { active.current = false; stop.current() }, [])
  return { on, live, err, toggle, cancel }
}
