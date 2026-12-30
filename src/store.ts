import { useEffect, useState } from 'react'
import { type Data, EMPTY } from './types'

// Tout reste dans IndexedDB, dans l'espace privé de l'app sur le téléphone.
let dbp: Promise<IDBDatabase> | null = null
const db = () =>
  (dbp ??= new Promise((ok, ko) => {
    const r = indexedDB.open('noisette', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('kv')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  }))
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const t = (await db()).transaction('kv', mode)
  const req = f(t.objectStore('kv'))
  return new Promise((ok, ko) => {
    t.oncomplete = () => ok(req.result)
    t.onerror = t.onabort = () => ko(t.error)
  })
}
export const get = <T,>(k: string) => tx<T | undefined>('readonly', (s) => s.get(k))
export const set = (k: string, v: unknown) => tx('readwrite', (s) => s.put(v, k))
export const del = (k: string) => tx('readwrite', (s) => s.delete(k))

export async function savePhoto(dataUrl: string) {
  const id = 'photo:' + crypto.randomUUID()
  await set(id, dataUrl)
  return id
}

export function usePhoto(id?: string) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let live = true
    setSrc(undefined)
    if (id) get<string>(id).then((v) => live && setSrc(v))
    return () => { live = false }
  }, [id])
  return src
}

let cur: Data = EMPTY
let queue: Promise<unknown> = Promise.resolve()
export function useData() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    navigator.storage?.persist?.()
    get<Data>('data').then((d) => setData((cur = { ...EMPTY, ...d })), () => setError('Impossible de lire les données.'))
  }, [])
  const update = (f: (d: Data) => Data) => {
    setData((cur = f(cur)))
    const snapshot = cur
    queue = queue
      .then(() => set('data', snapshot))
      .then(() => setError(''), () => setError('Enregistrement impossible : espace insuffisant ?'))
  }
  return { data, update, error }
}

/** Sauvegarde complète, sans la clé API. */
export async function exportAll(): Promise<string> {
  const photos: Record<string, string> = {}
  for (const k of (await tx('readonly', (s) => s.getAllKeys())) as string[])
    if (k.startsWith('photo:')) photos[k] = (await get<string>(k))!
  return JSON.stringify({ app: 'noisette', version: 1, data: cur, photos })
}
export async function importAll(text: string) {
  const b = JSON.parse(text)
  if (b?.app !== 'noisette' || !Array.isArray(b.data?.meals) || !Array.isArray(b.data?.weights)) throw new Error('format')
  for (const [k, v] of Object.entries(b.photos ?? {})) if (k.startsWith('photo:')) await set(k, v)
  await set('data', { ...EMPTY, ...b.data })
}
