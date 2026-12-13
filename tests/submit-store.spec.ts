import { chmod, mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createJsonFileSubmitStoreBackend, createPersistentSubmitStore } from '../src/submit-store.ts'
import type { SubmitRecord } from '../src/submit-store.ts'

function memoryBackend() {
  let saved: readonly SubmitRecord[] = []
  const log: (readonly SubmitRecord[])[] = []
  const save = vi.fn(async (records: readonly SubmitRecord[]) => {
    log.push(records)
    saved = records
  })
  return { load: vi.fn(async () => saved), save, log }
}

describe('createPersistentSubmitStore', () => {
  it('hydrates before synchronous reads, supports direct get(key), and survives a restart', async () => {
    const storage = memoryBackend()
    const store = await createPersistentSubmitStore(storage)
    await store.flush()
    expect(store.has('missing')).toBe(false)
    expect(store.get('missing')).toBeUndefined()
    store.record('first', '1')
    expect(store.get('first')).toEqual({ key: 'first', gid: '1' })
    await store.flush()
    const restarted = await createPersistentSubmitStore(storage)
    expect(restarted.has('first')).toBe(true)
    expect(restarted.get('first')).toEqual({ key: 'first', gid: '1' })
    expect(restarted.list()).toEqual([{ key: 'first', gid: '1' }])
    expect(storage.load).toHaveBeenCalledTimes(2)
    expect(storage.log).toEqual([[{ key: 'first', gid: '1' }]])
  })

  it('replaces duplicate keys in first insertion order with independent snapshots', async () => {
    const storage = memoryBackend()
    const store = await createPersistentSubmitStore(storage)
    store.record('a', '1')
    const previous = store.list()
    const previousRecord = store.get('a')
    store.record('b', '2')
    store.record('a', '3')
    expect(store.list()).toEqual([{ key: 'a', gid: '3' }, { key: 'b', gid: '2' }])
    expect(store.get('a')).toEqual({ key: 'a', gid: '3' })
    expect(previous).toEqual([{ key: 'a', gid: '1' }])
    expect(previousRecord).toEqual({ key: 'a', gid: '1' })
    await store.flush()
    expect(storage.log).toEqual([
      [{ key: 'a', gid: '1' }],
      [{ key: 'a', gid: '1' }, { key: 'b', gid: '2' }],
      [{ key: 'a', gid: '3' }, { key: 'b', gid: '2' }],
    ])
  })

  it('serializes saves and flush waits for records appended while waiting', async () => {
    const storage = memoryBackend()
    const first = Promise.withResolvers<undefined>()
    const second = Promise.withResolvers<undefined>()
    storage.save.mockImplementationOnce(() => first.promise).mockImplementationOnce(() => second.promise)
    const store = await createPersistentSubmitStore(storage)
    store.record('a', '1')
    const settled = vi.fn()
    const flushing = store.flush().then(settled)
    store.record('b', '2')
    await Promise.resolve(undefined)
    expect(storage.save).toHaveBeenCalledTimes(1)
    expect(settled).not.toHaveBeenCalled()
    first.resolve(undefined)
    await vi.waitFor(() => { expect(storage.save).toHaveBeenCalledTimes(2) })
    expect(settled).not.toHaveBeenCalled()
    second.resolve(undefined)
    await flushing
    expect(settled).toHaveBeenCalledOnce()
  })

  it('reports the first queued failure and accepts later records', async () => {
    const storage = memoryBackend()
    const error = new Error('save failed')
    storage.save.mockRejectedValueOnce(error).mockRejectedValueOnce(new Error('later failure'))
    const store = await createPersistentSubmitStore(storage)
    store.record('a', '1')
    store.record('b', '2')
    await expect(store.flush()).rejects.toBe(error)
    store.record('c', '3')
    await expect(store.flush()).resolves.toBeUndefined()
    expect((await createPersistentSubmitStore(storage)).list()).toEqual(store.list())
  })

  it('propagates hydration failure', async () => {
    const storage = memoryBackend()
    const error = new Error('load failed')
    storage.load.mockRejectedValueOnce(error)
    await expect(createPersistentSubmitStore(storage)).rejects.toBe(error)
  })
})

describe('createJsonFileSubmitStoreBackend', () => {
  let directory: string
  beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), 'downloader-')) })
  afterEach(async () => { await rm(directory, { recursive: true, force: true }) })

  it('loads missing files and atomically saves private records in a new directory', async () => {
    const path = join(directory, 'nested', 'submissions.json')
    const backend = createJsonFileSubmitStoreBackend(path)
    expect(await backend.load()).toEqual([])
    const records = [{ key: 'key', gid: 'gid', endpoint: 'http://host/jsonrpc' }, { key: 'legacy', gid: 'old' }]
    await backend.save(records)
    expect(await backend.load()).toEqual(records)
    await chmod(path, 0o644)
    await backend.save(records)
    expect(await readdir(join(directory, 'nested'))).toEqual(['submissions.json'])
    if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600)
  })

  it.each(['[{"key":"k","gid":"g","endpoint":42}]', '{', '{}', '[null]', '[1]', '[{}]', '[{"key":"k"}]', '[{"key":1,"gid":"g"}]', '[{"key":"k","gid":1}]'])('rejects invalid document %s', async (contents) => {
    const path = join(directory, 'submissions.json')
    await writeFile(path, contents)
    await expect(createJsonFileSubmitStoreBackend(path).load()).rejects.toThrow('expected a JSON array')
  })

  it('propagates read failures and cleans temporary files after rename failure', async () => {
    const path = join(directory, 'target')
    await mkdir(path)
    const backend = createJsonFileSubmitStoreBackend(path)
    await expect(backend.load()).rejects.toThrow()
    await expect(backend.save([])).rejects.toThrow()
    expect(await readdir(directory)).toEqual(['target'])
  })

  it('persists endpoint snapshots through the store and reloads legacy records', async () => {
    const backend = createJsonFileSubmitStoreBackend(join(directory, 'records.json'))
    const store = await createPersistentSubmitStore(backend)
    store.record('key', 'gid', 'http://host/jsonrpc')
    store.record('legacy', 'old')
    await store.flush()
    expect((await createPersistentSubmitStore(backend)).list()).toEqual([
      { key: 'key', gid: 'gid', endpoint: 'http://host/jsonrpc' }, { key: 'legacy', gid: 'old' },
    ])
  })
})
