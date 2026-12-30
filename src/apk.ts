import { App } from '@capacitor/app'
import { FileOpener } from '@capacitor-community/file-opener'
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { BASE, genuine, newer, type Release, VERSION } from './update'

/** Nouvel APK signé disponible ? Ici, native est son versionCode. */
export async function newApk(): Promise<Release | null> {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('FileOpener')) return null
  const res = await fetch(BASE + 'apk.json', { cache: 'no-store' })
  if (!res.ok) return null
  const r = (await res.json()) as Release
  // Déjà à jour par le paquet : l'APK n'apporterait rien.
  if (!newer(r.version, VERSION)) return null
  return Number((await App.getInfo()).build) < r.native && (await genuine(r)) ? r : null
}

/** Télécharge, contrôle, puis laisse Android demander la confirmation. */
export async function installApk(r: Release): Promise<void> {
  const at = { path: 'noisette.apk', directory: Directory.Cache }
  await Filesystem.downloadFile({ url: `${BASE}noisette-${r.version}.apk`, ...at })
  const { uri } = await Filesystem.getUri(at)
  const raw = await (await fetch(Capacitor.convertFileSrc(uri))).arrayBuffer()
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].map((b) => b.toString(16).padStart(2, '0')).join('')
  if (sha !== r.sha256) throw new Error('Téléchargement incomplet. Réessaie.')
  await FileOpener.open({ filePath: uri, contentType: 'application/vnd.android.package-archive' })
}
