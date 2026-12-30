import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'

const native = Capacitor.isNativePlatform()

/** Réduit la photo ; le passage par canvas retire aussi la géolocalisation. */
export async function shrink(file: Blob, max = 1200): Promise<string> {
  const img = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.82)
}

/** Dictée Android native. `onText` reçoit le texte au fil de la parole. */
export async function listen(onText: (t: string) => void, onEnd: () => void): Promise<() => void> {
  if (native) {
    if (!(await SpeechRecognition.available()).available) throw new Error('Dictée indisponible sur ce téléphone.')
    if ((await SpeechRecognition.requestPermissions()).speechRecognition !== 'granted')
      throw new Error('Autorise le micro dans les réglages Android pour dicter.')
    await SpeechRecognition.removeAllListeners()
    await SpeechRecognition.addListener('partialResults', (r) => r.matches?.[0] && onText(r.matches[0]))
    let timer: ReturnType<typeof setInterval> | undefined
    let ended = false
    const end = () => {
      clearInterval(timer)
      if (!ended) onEnd()
      ended = true
    }
    await SpeechRecognition.addListener('listeningState', (s) => s.status === 'stopped' && end())
    await SpeechRecognition.start({ language: 'fr-FR', partialResults: true, popup: false, maxResults: 1 })
    // Le plugin ne signale pas les échecs (silence, réseau) en mode partiel : on surveille l'état.
    timer = setInterval(async () => { if (!(await SpeechRecognition.isListening()).listening) end() }, 700)
    return () => {
      clearInterval(timer)
      SpeechRecognition.stop().catch(() => {})
    }
  }
  const W = window as any
  const Rec = W.SpeechRecognition ?? W.webkitSpeechRecognition
  if (!Rec) throw new Error('Dictée indisponible dans ce navigateur.')
  const r = new Rec()
  r.lang = 'fr-FR'
  r.interimResults = true
  r.onresult = (e: any) => onText([...e.results].map((x: any) => x[0].transcript).join(' '))
  r.onend = onEnd
  r.start()
  return () => r.stop()
}

/** Ouvre le partage Android. Renvoie 'copié' là où le partage n'existe pas. */
export async function shareText(text: string): Promise<'partagé' | 'copié'> {
  if ((await Share.canShare()).value) {
    await Share.share({ text, dialogTitle: 'Envoyer la liste' })
    return 'partagé'
  }
  await navigator.clipboard.writeText(text)
  return 'copié'
}

export async function shareBackup(json: string, name: string) {
  if (native) {
    const { uri } = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: name, files: [uri] })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
