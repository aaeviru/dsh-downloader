/** Host-owned search keywords, persisted independently from download submissions. */
import { readJsonFile, writeJsonFileAtomic } from './json-file.ts'

import type { Preferences, PreferencesBackend, PreferencesStore } from './types.ts'
export type { Preferences, PreferencesBackend, PreferencesStore } from './types.ts'

/**
 * Create an atomic, owner-readable JSON backend.
 * @param path - Destination; missing files load empty and malformed files reject.
 * @returns The file backend; failed writes reject and temporary files are removed.
 */
export function createJsonFilePreferencesBackend(path: string): PreferencesBackend {
  return {
    load: () => readJsonFile(
      path,
      () => ({ history: [], favorites: [] }),
      (value) => {
        const keywords = (items: unknown): items is string[] => Array.isArray(items)
          && items.every((item: unknown) => typeof item === 'string' && item.length > 0 && item.trim() === item)
          && new Set(items).size === items.length
        if (typeof value !== 'object' || value === null || !('history' in value) || !('favorites' in value)
          || !keywords(value.history) || !keywords(value.favorites) || value.history.length > 50) {
          throw new Error()
        }
        return { history: value.history, favorites: value.favorites }
      },
      `Invalid preferences at ${path}: expected unique history and favorite keywords`,
    ),
    save: value => writeJsonFileAtomic(path, value),
  }
}

/**
 * Hydrate preferences without writing during load.
 * @param backend - Durable storage; failed mutations leave the committed value intact.
 * @returns A serialized store; mutations and flush reject on persistence failure.
 */
export async function openPreferencesStore(backend: PreferencesBackend): Promise<PreferencesStore> {
  const freeze = (value: Preferences): Preferences => Object.freeze({
    history: Object.freeze([...value.history]), favorites: Object.freeze([...value.favorites]),
  })
  let value = freeze(await backend.load())
  let pending: Promise<void> = Promise.resolve()
  function update(change: (current: Preferences) => Preferences): Promise<Preferences> {
    const operation = pending.catch(() => { /* The failed caller retains its rejection; later writes may retry. */ }).then(async () => {
      const next = freeze(change(value))
      await backend.save(next)
      value = next
      return value
    })
    pending = operation.then(() => {})
    void pending.catch(() => { /* Mutation callers and flush observe the failure. */ })
    return operation
  }
  return {
    get value() { return value },
    addSearch(keyword) {
      const key = keyword.trim()
      return key ? update(current => ({ ...current, history: [key, ...current.history.filter(item => item !== key)].slice(0, 50) })) : Promise.resolve(value)
    },
    toggleFavorite(keyword) {
      const key = keyword.trim()
      return key ? update(current => ({ ...current, favorites: current.favorites.includes(key)
        ? current.favorites.filter(item => item !== key) : [key, ...current.favorites] })) : Promise.resolve(value)
    },
    deleteSearch(keyword) { return update(current => ({ ...current, history: current.history.filter(item => item !== keyword.trim()) })) },
    clearHistory() { return update(current => ({ ...current, history: [] })) },
    flush() { return pending },
  }
}
