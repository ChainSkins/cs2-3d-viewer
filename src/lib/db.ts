import { ECON_IMAGES } from '@/lib/config'

/** One item of econ.json: its name, rarity (1 Consumer … 7 Contraband) and icon (relative to ECON_IMAGES). */
interface EconRecord { name?: string; rarity?: number; image?: string }

/**
 * The viewer's own item data (`extracted/viewer/econ.json`, built from the game by 3dviewer-tools/update3d.py): skins keyed
 * `<defindex>/<paint index>` (0 = the bare weapon), stickers by sticker kit id, charms by keychain id, agents and pins by
 * item definition index, patches by patch kit id.
 */
export interface DbData {
  skins?: Record<string, EconRecord>
  stickers?: Record<string, EconRecord>
  charms?: Record<string, EconRecord>
  agents?: Record<string, EconRecord>
  pins?: Record<string, EconRecord>
  patches?: Record<string, EconRecord>
}

export interface DbEntry {
  image?: string
  rarity?: number
  name?: string
}

export interface DbLookups {
  skin: (defindex: number | undefined, paintIndex: number | undefined) => DbEntry
  sticker: (index: number) => DbEntry
  charm: (index: number) => DbEntry
  agent: (index: number) => DbEntry
  pin: (index: number) => DbEntry
  patch: (id: number) => DbEntry
}

export interface Db extends DbLookups {
  ready: boolean
  error: string | null
}

const rarityOf = (value: number | undefined) => (typeof value === 'number' && value > 0 ? value : undefined)

const NOTHING: DbEntry = Object.freeze({})

/** A lookup over one table of econ.json (empty without it). */
function lookup(table: Record<string, EconRecord> | undefined) {
  return (key: number | string | undefined): DbEntry => {
    const record = key === undefined ? undefined : table?.[key]
    if (!record) return NOTHING
    return { image: record.image && ECON_IMAGES + record.image, rarity: rarityOf(record.rarity), name: record.name }
  }
}

/** The lookups over econ.json's data (all empty without it). */
export function createDbLookups(data: DbData | null): DbLookups {
  const skins = lookup(data?.skins)
  return {
    skin: (defindex, paintIndex) => (defindex === undefined || paintIndex === undefined ? NOTHING : skins(`${defindex}/${paintIndex}`)),
    sticker: lookup(data?.stickers),
    charm: lookup(data?.charms),
    agent: lookup(data?.agents),
    pin: lookup(data?.pins),
    patch: lookup(data?.patches),
  }
}
