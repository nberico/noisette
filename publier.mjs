// Prépare un paquet de mise à jour signé dans maj/. Usage : npm run publier, puis commit et push.
import { execSync } from 'node:child_process'
import { createHash, sign } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

// À augmenter (versionCode) quand le code a besoin d'un nouvel APK.
const NATIVE = 4
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
execSync('npm run build', { stdio: 'inherit' })
mkdirSync('maj', { recursive: true })
for (const f of readdirSync('maj')) if (/^noisette-.*\.zip$/.test(f)) rmSync('maj/' + f)
const zip = `maj/noisette-${version}.zip`
// tar.exe de Windows : crée un vrai zip.
execSync(`"${process.env.SystemRoot}\\System32\\tar.exe" -a -c -f ${zip} -C dist ${readdirSync('dist').join(' ')}`)
const sha256 = createHash('sha256').update(readFileSync(zip)).digest('hex')
const sig = sign('sha256', Buffer.from(`${version}|${NATIVE}|${sha256}`), { key: readFileSync('maj.pem'), dsaEncoding: 'ieee-p1363' }).toString('base64')
writeFileSync('maj/latest.json', JSON.stringify({ version, native: NATIVE, sha256, sig }, null, 2) + '\n')
console.log('Prêt :', zip)
