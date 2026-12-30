// Publie l'APK compilé, signé, pour l'installation depuis l'app. Usage : node publier-apk.mjs, puis commit et push.
import { createHash, sign } from 'node:crypto'
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const native = Number(readFileSync('android/app/build.gradle', 'utf8').match(/versionCode (\d+)/)[1])
mkdirSync('maj', { recursive: true })
for (const f of readdirSync('maj')) if (/^noisette-.*\.apk$/.test(f)) rmSync('maj/' + f)
const apk = `maj/noisette-${version}.apk`
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', apk)
const sha256 = createHash('sha256').update(readFileSync(apk)).digest('hex')
const sig = sign('sha256', Buffer.from(`${version}|${native}|${sha256}`), { key: readFileSync('maj.pem'), dsaEncoding: 'ieee-p1363' }).toString('base64')
writeFileSync('maj/apk.json', JSON.stringify({ version, native, sha256, sig }, null, 2) + '\n')
console.log('Prêt :', apk, 'versionCode', native)
