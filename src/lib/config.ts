export const REPO_URL = 'https://github.com/ChainSkins/cs2-3d-viewer'


export const ASSET_BASE: string = import.meta.env.VITE_ASSET_BASE ?? '/assets/'


export const DEFAULT_SKIN = { item: 'weapon_ak47', kit: 'cu_fireserpent_ak47_bravo' } as const


export const STICKER_MAX = 5


export const SEED_MAX = 1000


export const DEFAULT_FLOAT = 0


/** The viewer's own item data (names, rarities, icons), built from the game by 3dviewer-tools/update3d.py. */
export const ECON_URL = `${ASSET_BASE}extracted/viewer/econ.json`


/** Where econ.json's `image` paths live. */
export const ECON_IMAGES = `${ASSET_BASE}extracted/viewer/econ/`


export const DEVELOPERS_URL = 'https://developers.chainskins.net'

export const WEB_ORIGIN: string = (() => {
  const domain = (import.meta.env.VITE_WEB_DOMAIN as string | undefined)?.trim().replace(/\/+$/, '')
  if (!domain) return window.location.origin
  return /^https?:\/\//.test(domain) ? domain : `https://${domain}`
})()


/** This site's own embed key (developers.chainskins.net), for the playground's live iframe. Public, like every embed key. */
export const EMBED_KEY: string = (import.meta.env.VITE_3D_API_KEY as string | undefined)?.trim() ?? ''


export const STICKER_MOVE_RANGE: [number, number] = [0.3, 0.15]


export const CHARM_MOVE_RANGE: [number, number] = [12, 4]
