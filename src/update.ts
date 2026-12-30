import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { PUBLIC_KEY } from './update-key'

declare const __VERSION__: string
export const VERSION = __VERSION__
export const BASE = 'https://raw.githubusercontent.com/nberico/noisette/main/maj/'

/** native : plus petit versionCode de l'APK capable de faire tourner ce paquet. */
export interface Release { version: string; native: number; sha256: string; sig: string }

export const newer = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
export async function genuine(r: Release, publicKey = PUBLIC_KEY): Promise<boolean> {
  try {
    const alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
    const key = await crypto.subtle.importKey('spki', bytes(publicKey), alg, false, ['verify'])
    return /^\d+\.\d+\.\d+$/.test(r.version) && (await crypto.subtle.verify(alg, key, bytes(r.sig), new TextEncoder().encode(`${r.version}|${r.native}|${r.sha256}`)))
  } catch { return false }
}

/** À appeler à chaque démarrage : sans ce signal, le module revient à la version précédente. */
export const confirmStart = () => { if (Capacitor.isNativePlatform()) void CapacitorUpdater.notifyAppReady().catch(() => {}) }

/** ready : version téléchargée, applicable tout de suite. */
export interface Check { msg: string; ready?: { id: string; version: string } }
let running: Promise<Check> | null = null
/** Télécharge la nouvelle version s'il y en a une. Un seul téléchargement à la fois. */
export const checkUpdate = (): Promise<Check> => (running ??= check().finally(() => { running = null }))

async function check(): Promise<Check> {
  if (!Capacitor.isNativePlatform()) return { msg: "Disponible seulement dans l'app." }
  const res = await fetch(BASE + 'latest.json', { cache: 'no-store' })
  if (!res.ok) throw new Error('Mise à jour injoignable.')
  const r = (await res.json()) as Release
  if (!newer(r.version, VERSION)) return { msg: 'Tu as la dernière version.' }
  if (!(await genuine(r))) throw new Error('Paquet refusé : signature invalide.')
  if (Number((await App.getInfo()).build) < r.native) return { msg: `La version ${r.version} demande un nouvel APK.` }
  const { bundles } = await CapacitorUpdater.list()
  const had = bundles.find((b) => b.version === r.version)
  if (had?.status === 'error') return { msg: `La version ${r.version} n'a pas démarré. Elle est ignorée.` }
  const b = had?.status === 'success' || had?.status === 'pending' ? had
    : await CapacitorUpdater.download({ url: `${BASE}noisette-${r.version}.zip`, version: r.version, checksum: r.sha256 })
  // Sans toucher au bouton, elle s'applique quand l'app passe en arrière-plan.
  await CapacitorUpdater.next({ id: b.id })
  return { msg: `Version ${r.version} prête.`, ready: { id: b.id, version: r.version } }
}

/** Relance l'app sur la nouvelle version. */
export const applyUpdate = (id: string) => CapacitorUpdater.set({ id })
