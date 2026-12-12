import type { Checkliste } from '../liste'
import { dienstreiseBeantragen } from './dienstreise-beantragen'
import { reisekostenAbrechnen } from './reisekosten-abrechnen'
import { krankUndGesundmeldung } from './krank-und-gesundmeldung'
import { mangelMelden } from './mangel-melden'
import { vertretungAbgeben } from './vertretung-abgeben'
import { attestpflichtAnordnen } from './attestpflicht-anordnen'
import { chronischeErkrankungMelden } from './chronische-erkrankung-melden'
import { faecherbefreiungErfassen } from './faecherbefreiung-erfassen'
import { teilzeitantragStellen } from './teilzeitantrag-stellen'
import { betriebspraktikumLehrkraefte } from './betriebspraktikum-lehrkraefte'
import { wahlhelferFreierTag } from './wahlhelfer-freier-tag'
import { pruefungsteilnahmeMelden } from './pruefungsteilnahme-melden'
import { klassenfahrtPlanen } from './klassenfahrt-planen'
import { zeugnisseAbgeben } from './zeugnisse-abgeben'
import { abschlussfeierVorbereiten } from './abschlussfeier-vorbereiten'
import { klassentagebuchAbgeben } from './klassentagebuch-abgeben'

/** Alle Checklisten in der Reihenfolge der Übersicht. Neue Liste = Datei + Eintrag hier + Eintrag in `katalog.ts`. */
export const CHECKLISTEN_LISTEN: readonly Checkliste[] = [
  dienstreiseBeantragen,
  reisekostenAbrechnen,
  krankUndGesundmeldung,
  mangelMelden,
  vertretungAbgeben,
  teilzeitantragStellen,
  betriebspraktikumLehrkraefte,
  wahlhelferFreierTag,
  pruefungsteilnahmeMelden,
  attestpflichtAnordnen,
  chronischeErkrankungMelden,
  faecherbefreiungErfassen,
  klassenfahrtPlanen,
  zeugnisseAbgeben,
  abschlussfeierVorbereiten,
  klassentagebuchAbgeben,
]

export function findeCheckliste(id: string): Checkliste | null {
  return CHECKLISTEN_LISTEN.find((l) => l.id === id) ?? null
}
