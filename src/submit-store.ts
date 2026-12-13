/** Accepted submission records and their serialized JSON-file persistence. */
import { readJsonFile, writeJsonFileAtomic } from './json-file.ts'
import type { SubmitRecord, SubmitStore } from './service.ts'
export type { SubmitRecord, SubmitStore } from './service.ts'

/** Persistence port; one implementation per backend. */
export interface SubmitStoreBackend {
  load(): Promise<readonly SubmitRecord[]>
  save(records: readonly SubmitRecord[]): Promise<void>
}

/** Records are visible immediately; saves are serialized and failures are reported by flush after the queue drains. */
export interface PersistentSubmitStore extends SubmitStore {
  /** Resolve once every queued save has settled. */
  flush(): Promise<void>
}

/**
 * Hydrate from the backend, then persist after each accepted record.
 * @param backend - Loads initial records and saves complete snapshots; load failures reject creation.
 * @returns A hydrated store whose flush rejects with the first save failure in each drained batch.
 */
export async function createPersistentSubmitStore(backend: SubmitStoreBackend): Promise<PersistentSubmitStore> {
  const records = new Map((await backend.load()).map(record => [record.key, { ...record }]))
  let queue = Promise.resolve()
  const failures: unknown[] = []
  const list = () => [...records.values()].map(record => ({ ...record }))

  return {
    has: key => records.has(key),
    get(key) {
      const record = records.get(key)
      return record ? { ...record } : undefined
    },
    list,
    record(key, gid, endpoint) {
      records.set(key, { key, gid, ...(endpoint === undefined ? {} : { endpoint }) })
      const snapshot = list()
      queue = queue.then(() => backend.save(snapshot)).catch((error: unknown) => { failures.push(error) })
    },
    async flush() {
      // Include saves appended while a flush is waiting, until the queue drains.
      let pending: Promise<void>
      do {
        pending = queue
        await pending
      } while (pending !== queue)
      // Report the first failure once per drained batch, including undefined rejections.
      if (failures.length > 0) {
        const [first] = failures.splice(0)
        throw first
      }
    },
  }
}

/**
 * Backend storing submit records as a JSON document at `path`.
 * @param path - Destination file; missing files load as empty, while malformed contents reject.
 * @returns A backend that replaces the file through a temporary file and applies owner-only permissions.
 */
export function createJsonFileSubmitStoreBackend(path: string): SubmitStoreBackend {
  return {
    load: () => readJsonFile(
      path,
      () => [],
      (value) => {
        if (!Array.isArray(value)) throw new Error()
        return value.map((record: unknown) => {
          if (typeof record !== 'object' || record === null || !('key' in record) || !('gid' in record)
            || typeof record.key !== 'string' || typeof record.gid !== 'string'
            || ('endpoint' in record && typeof record.endpoint !== 'string')) throw new Error()
          return { key: record.key, gid: record.gid, ...('endpoint' in record ? { endpoint: record.endpoint as string } : {}) }
        })
      },
      `Invalid submit store at ${path}: expected a JSON array of { key: string, gid: string, endpoint?: string } records`,
    ),
    save: records => writeJsonFileAtomic(path, records),
  }
}
