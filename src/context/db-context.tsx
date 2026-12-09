import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { cachedJson } from '@/lib/cached-json'
import { ECON_URL } from '@/lib/config'
import { createDbLookups, type Db, type DbData } from '@/lib/db'

/** econ.json changes only with a game update: a local copy this young is used without asking the network. */
const ECON_MAX_AGE = 60 * 60 * 1000

const DbContext = createContext<Db>({ ...createDbLookups(null), ready: false, error: null })

type Load = { data: DbData | null; error: string | null }

export function DbProvider({ children }: { children: ReactNode }) {
  const [load, setLoad] = useState<Load>({ data: null, error: null })

  useEffect(() => {
    let cancelled = false
    cachedJson<DbData>(ECON_URL, ECON_MAX_AGE)
      .then((data) => { if (!cancelled) setLoad({ data, error: null }) })
      .catch((e: Error) => {
        if (cancelled) return
        console.warn('econ.json:', e.message)
        setLoad({ data: null, error: e.message })
      })
    return () => { cancelled = true }
  }, [])

  const db = useMemo<Db>(() => ({ ...createDbLookups(load.data), ready: !!load.data, error: load.error }), [load])
  return <DbContext.Provider value={db}>{children}</DbContext.Provider>
}

export function useDb(): Db {
  return useContext(DbContext)
}
