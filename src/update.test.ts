import { generateKeyPairSync, sign } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { genuine, newer, type Release } from './update'

test('comparaison des versions', () => {
  expect(newer('0.4.1', '0.4.0')).toBe(true)
  expect(newer('0.10.0', '0.9.9')).toBe(true)
  expect(newer('0.4.0', '0.4.0')).toBe(false)
  expect(newer('0.3.9', '0.4.0')).toBe(false)
})
test('signature : juste acceptée, paquet modifié ou autre clé refusés', async () => {
  const k = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const pub = k.publicKey.export({ type: 'spki', format: 'der' }).toString('base64')
  const r: Release = { version: '0.4.1', native: 4, sha256: 'ab', sig: '' }
  r.sig = sign('sha256', Buffer.from('0.4.1|4|ab'), { key: k.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64')
  expect(await genuine(r, pub)).toBe(true)
  expect(await genuine({ ...r, sha256: 'cd' }, pub)).toBe(false)
  expect(await genuine({ ...r, version: '0.4.2' }, pub)).toBe(false)
  expect(await genuine(r)).toBe(false)
  expect(await genuine({ ...r, sig: '' }, pub)).toBe(false)
})
test.runIf(existsSync('maj/latest.json'))('le paquet publié est valide', async () => {
  const r = JSON.parse(readFileSync('maj/latest.json', 'utf8')) as Release
  expect(await genuine(r)).toBe(true)
  expect(createHash('sha256').update(readFileSync(`maj/noisette-${r.version}.zip`)).digest('hex')).toBe(r.sha256)
})
