import { openPreferencesStore } from '../src/preferences.ts'
import type { Context } from '@deepseek-ai/cordis'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { DownloadRemote } from '../src/remote.ts'
import { createDownloadService } from '../src/service.ts'
import { createPersistentSubmitStore } from '../src/store.ts'

vi.mock('../src/service.ts', { spy: true })
vi.mock('../src/store.ts', { spy: true })
vi.mock('../src/preferences.ts', { spy: true })
const prefs = { history: [], favorites: [] }
const preferenceMethods = { preferences: vi.fn(async () => prefs), recordSearch: vi.fn(async (_keyword: string) => prefs), toggleFavorite: vi.fn(async (_keyword: string) => prefs), deleteSearch: vi.fn(async (_keyword: string) => prefs), clearHistory: vi.fn(async () => prefs) }
beforeEach(() => { vi.mocked(openPreferencesStore).mockResolvedValue({ value: prefs, addSearch: async () => prefs, toggleFavorite: async () => prefs, deleteSearch: async () => prefs, clearHistory: async () => prefs, flush: async () => {} }) })
afterEach(() => { vi.restoreAllMocks() })

it('registers the download namespace and delegates every method to the shared service after hydration', async () => {
  const flush = vi.fn(async () => {})
  vi.mocked(createPersistentSubmitStore).mockResolvedValue({
    has: () => false, list: () => [], record: () => {}, flush,
  })
  const service = {
    ...preferenceMethods,
    submissions: vi.fn(() => [{ key: 'key', gid: 'old' }]),
    resubmit: vi.fn(async (_id: string) => ({ gid: 'new' })),
    search: vi.fn(async (_keyword: string) => []),
    listCandidates: vi.fn(async () => []),
    add: vi.fn(async (_id: string) => ({ gid: 'gid' })),
    status: vi.fn(async (_gid: string) => ({ state: 'active' })),
    refresh: vi.fn(async () => ({ candidates: [], discovered: 0, known: 0, unsubmittable: 0 })),
  }
  const shared = service
  vi.mocked(createDownloadService).mockReturnValue(shared)
  const effects: Promise<() => void | Promise<void>>[] = []
  const provide = vi.fn()
  const ctx = {
    reflect: { provide }, credentials: { resolve: vi.fn() },
    effect(callback: () => (() => void | Promise<void>) | Promise<() => void | Promise<void>>) {
      effects.push(Promise.resolve(callback()))
    },
  }
  const remote = new DownloadRemote(ctx as unknown as Context, DownloadRemote.Config({}))
  expect((await remote.settingsInfo()).effective).toMatchObject({ qualityFilter: '2', category: '0_0' })
  expect(DownloadRemote.inject).toEqual(['typert', 'credentials'])
  expect(provide).toHaveBeenCalledWith('download', remote, undefined)
  expect(remote.typertRemote.namespace).toBe('download')
  for (const name of ['preferences', 'recordSearch', 'toggleFavorite', 'deleteSearch', 'clearHistory'] as const) {
    expect(await remote[name]('term')).toEqual(prefs)
    expect(preferenceMethods[name]).toHaveBeenCalled()
  }
  expect(shared.search).not.toHaveBeenCalled()
  expect(shared.add).not.toHaveBeenCalled()
  expect(shared.resubmit).not.toHaveBeenCalled()
  expect(await remote.search('term')).toEqual([])
  expect(await remote.list()).toEqual([])
  expect(await remote.refresh()).toEqual({ candidates: [], discovered: 0, known: 0, unsubmittable: 0 })
  expect(await remote.refresh()).toEqual({ candidates: [], discovered: 0, known: 0, unsubmittable: 0 })
  expect(shared.add).not.toHaveBeenCalled()
  expect(await remote.add('candidate')).toEqual({ gid: 'gid' })
  expect(await remote.submissions()).toEqual([{ key: 'key', gid: 'old' }])
  expect(await remote.resubmit('candidate')).toEqual({ gid: 'new' })
  expect(shared.submissions).toHaveBeenCalledOnce()
  expect(shared.resubmit).toHaveBeenCalledExactlyOnceWith('candidate')
  expect(await remote.status('gid')).toEqual({ state: 'active' })
  expect(shared.search).toHaveBeenCalledWith('term')
  expect(shared.listCandidates).toHaveBeenCalledOnce()
  expect(shared.add).toHaveBeenCalledWith('candidate')
  expect(shared.status).toHaveBeenCalledWith('gid')
  expect(shared.refresh).toHaveBeenCalledTimes(2)
  for (const effect of effects) await (await effect)()
  expect(flush).toHaveBeenCalledOnce()
})

it('hands the service a keyword-scoped source factory', async () => {
  vi.mocked(createPersistentSubmitStore).mockResolvedValue({ has: () => false, list: () => [], record: () => {}, flush: async () => {} })
  vi.mocked(createDownloadService).mockReturnValue({
    ...preferenceMethods,
    submissions: () => [], resubmit: async () => ({ gid: 'g' }),
    search: async () => [], listCandidates: async () => [], add: async () => ({ gid: 'g' }),
    status: async () => ({ state: 'active' }), refresh: async () => ({ candidates: [], discovered: 0, known: 0, unsubmittable: 0 }),
  })
  const effects: Promise<unknown>[] = []
  const ctx = {
    reflect: { provide: vi.fn() }, credentials: { resolve: vi.fn(async () => undefined) },
    effect(callback: () => unknown) { effects.push(Promise.resolve(callback())) },
  } as unknown as Context
  new DownloadRemote(ctx, DownloadRemote.Config({ endpoint: 'http://127.0.0.1:1/jsonrpc', tokenRef: 'T', timeoutMs: 1000, storePath: '/tmp/remote-spec.json', feedUrl: 'https://feeds.example.test/?page=rss' }))
  await Promise.all(effects)
  const deps = vi.mocked(createDownloadService).mock.calls.at(-1)?.[0]
  expect(deps?.makeSource).toBeTypeOf('function')
  expect(deps?.makeSource?.('term')).toMatchObject({ listCandidates: expect.any(Function) })
})

it('reads live settings and probes staged endpoints without mutating config or submitting', async () => {
  vi.mocked(createPersistentSubmitStore).mockResolvedValue({ has: () => false, list: () => [], record: () => {}, flush: async () => {} })
  const effects: Promise<unknown>[] = []
  const resolve = vi.fn<() => Promise<{ value: string; source: string } | undefined>>(async () => ({ value: 'secret', source: 'test' }))
  const ctx = { reflect: { provide: vi.fn() }, credentials: { resolve },
    effect(callback: () => unknown) { effects.push(Promise.resolve(callback())) },
  }
  let endpoint = 'http://original/jsonrpc'
  let qualityFilter: '0' | undefined
  const config = { ...DownloadRemote.Config({ feedUrl: 'https://sukebei.nyaa.si/?f=1&c=2_1' }),
    endpoint: { get: () => endpoint }, qualityFilter: { get: () => qualityFilter }, category: { get: () => '2_1' as const },
  }
  const remote = new DownloadRemote(ctx as unknown as Context, config)
  await Promise.all(effects)
  const deps = vi.mocked(createDownloadService).mock.calls.at(-1)![0]
  expect(await remote.settingsInfo()).toMatchObject({ source: { kind: 'sukebei', categories: expect.any(Array) },
    effective: { endpoint, qualityFilter: '1', category: '2_1' } })
  expect(deps.currentEndpoint?.()).toBe(endpoint)
  expect(deps.tag?.()).toBe('sukebei|1|2_1')
  qualityFilter = '0'
  endpoint = 'http://changed/jsonrpc'
  expect((await remote.settingsInfo()).effective).toEqual({ endpoint, qualityFilter: '0', category: '2_1' })
  expect(deps.tag?.()).toBe('sukebei|0|2_1')
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    if (!init?.body) return new Response('<rss><channel></channel></rss>')
    const body = JSON.parse(String(init.body)) as { id: number }
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { version: '1.36.0' } }))
  })
  vi.stubGlobal('fetch', fetch)
  try {
    expect(await remote.testConnection('http://user:secret@host/')).toEqual({ ok: false, reason: 'invalid' })
    expect(fetch).not.toHaveBeenCalled()
    expect(resolve).not.toHaveBeenCalled()
    expect(await remote.testConnection(' http://staged/jsonrpc ')).toEqual({ ok: true, version: '1.36.0' })
    expect(fetch).toHaveBeenLastCalledWith('http://staged/jsonrpc', expect.objectContaining({ body: expect.stringContaining('aria2.getVersion') }))
    expect(config.endpoint.get()).toBe(endpoint)
    resolve.mockResolvedValueOnce(undefined)
    expect(await remote.testConnection(endpoint)).toEqual({ ok: true, version: '1.36.0' })
    fetch.mockRejectedValueOnce(new Error('offline'))
    expect(await remote.testConnection(endpoint)).toEqual({ ok: false, reason: 'protocol' })
    await deps.source.listCandidates()
    expect(fetch).toHaveBeenLastCalledWith('https://sukebei.nyaa.si/?f=0&c=2_1', expect.any(Object))
    await deps.makeSource?.('term').listCandidates()
    expect(fetch).toHaveBeenLastCalledWith('https://sukebei.nyaa.si/?f=0&c=2_1&q=term', expect.any(Object))
    config.feedUrl = 'https://unknown.test/'
    expect(await remote.settingsInfo()).toMatchObject({ source: { kind: 'unknown', categories: [] } })
  } finally { vi.unstubAllGlobals() }
})
