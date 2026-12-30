import { Capacitor } from '@capacitor/core'
import { rescale } from './nutrition'
import type { Food } from './types'

export const canScan = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('CapacitorBarcodeScanner')

type Off = { product?: { product_name?: string; brands?: string; serving_quantity?: number | string; nutriments?: Record<string, number | string> } }
export function toFood(j: Off): Food | null {
  const p = j.product, n = (k: string) => { const v = Number(p?.nutriments?.[k + '_100g']); return Number.isFinite(v) && v >= 0 ? v : undefined }
  const kcal = n('energy-kcal') ?? (n('energy') === undefined ? undefined : n('energy')! / 4.184)
  if (!p?.product_name || kcal === undefined) return null
  const per100: Food = { name: [p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(', '), grams: 100, kcal: Math.round(kcal), protein: n('proteins') ?? 0, carbs: n('carbohydrates') ?? 0, fat: n('fat') ?? 0 }
  const portion = Number(p.serving_quantity)
  return portion > 0 && portion < 1000 ? rescale(per100, portion) : per100
}

/** null : elle a fermé le lecteur. Seul le code-barres est envoyé à Open Food Facts. */
export async function scanFood(): Promise<Food | null> {
  const { CapacitorBarcodeScanner: S, CapacitorBarcodeScannerAndroidScanningLibrary: Lib, CapacitorBarcodeScannerTypeHint: Hint } = await import('@capacitor/barcode-scanner')
  let code = ''
  try {
    code = (await S.scanBarcode({ hint: Hint.ALL, scanInstructions: 'Vise le code-barres du produit', android: { scanningLibrary: Lib.ZXING } })).ScanResult
  } catch (e) {
    if (/cancel/i.test((e as Error).message)) return null
    throw new Error("Impossible d'ouvrir l'appareil photo. Vérifie l'autorisation.")
  }
  if (!code) return null
  if (!/^\d{8,14}$/.test(code)) throw new Error("Ce n'est pas un code-barres de produit.")
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,brands,nutriments,serving_quantity`).catch(() => null)
  if (!r || (!r.ok && r.status !== 404)) throw new Error('Open Food Facts est injoignable. Réessaie plus tard.')
  const f = r.ok ? toFood(await r.json()) : null
  if (!f) throw new Error('Produit inconnu ou sans calories. Décris-le ou saisis-le à la main.')
  return f
}
