import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as candidateModule from '../src/candidate.ts'
import type { Candidate } from '../src/candidate.ts'
import { createDownloadService, CrossEndpointError, LegacySubmitRecordError, UnknownCandidateError } from '../src/service.ts'
import type { Downloader, Source } from '../src/service.ts'
import { createRssSource } from '../src/source.ts'
import type { SubmitRecord, SubmitStore } from '../src/submit-store.ts'

vi.mock('../src/candidate.ts', { spy: true })
afterEach(() => { vi.restoreAllMocks() })

function candidate(id: string, submittable = true, dedupeKey = id): Candidate {
  return {
    id, title: id, sourceId: 'source', publishedAt: null, infoHash: null,
    magnetUri: null, torrentUrl: null, sizeBytes: null, sourceUrl: 'https://example.test',
    submittable, dedupeKey,
  }
}

function setup(entries: readonly Candidate[] = []) {
  const records = new Map<string, SubmitRecord>()
  const store: SubmitStore = {
    has: key => records.has(key),
    get: key => records.get(key),
    record: (key, gid, endpoint) => { records.set(key, { key, gid, ...(endpoint === undefined ? {} : { endpoint }) }) },
    list: () => [...records.values()],
  }
  const list = vi.fn<Source['listCandidates']>().mockResolvedValue(entries)
  const add = vi.fn<Downloader['add']>().mockResolvedValue({ gid: 'download' })
  const status = vi.fn<Downloader['status']>().mockResolvedValue({ state: 'active' })
  const deps = { source: { listCandidates: list }, downloader: { add, status }, store } as Parameters<typeof createDownloadService>[0] & { makeSource?: (keyword: string) => Source }
  const service = createDownloadService(deps)
  return { list, add, status, store, service, deps }
}

describe('DownloadService', () => {
  it('B1/B2 searches through a keyword-scoped source and caches its result', async () => {
    const first = candidate('Alpha')
    const second = candidate('Beta')
    const { service, deps, add } = setup([first])
    const scoped = vi.fn(async () => [second])
    deps.makeSource = () => ({ listCandidates: scoped })
    expect(await service.search('beta')).toEqual([second])
    expect(scoped).toHaveBeenCalledTimes(1)
    expect(await service.listCandidates()).toEqual([second])
    expect(scoped).toHaveBeenCalledTimes(1)
    expect(add).not.toHaveBeenCalled()
  })

  it('B1 falls back to the configured source when no keyword source is supplied', async () => {
    const entry = candidate('Plain')
    const { service, list } = setup([entry])
    expect(await service.search('anything')).toEqual([entry])
    expect(list).toHaveBeenCalledTimes(1)
  })

  it('B2 discovers once on first listing, including an empty result', async () => {
    const { service, list, add } = setup()
    expect(await service.listCandidates()).toEqual([])
    expect(await service.listCandidates()).toEqual([])
    expect(list).toHaveBeenCalledTimes(1)
    expect(add).not.toHaveBeenCalled()
    const entry = candidate('first')
    const populated = setup([entry, entry])
    expect(await populated.service.listCandidates()).toEqual([entry])
    expect(populated.add).not.toHaveBeenCalled()
  })

  it('deduplicates once per fetch pipeline when wired to createRssSource', async () => {
    const dupesXml = readFileSync(join(import.meta.dirname, 'fixtures', 'dupes.xml'), 'utf8')
    const dedupeSpy = vi.mocked(candidateModule.dedupeCandidates)
    dedupeSpy.mockClear()
    const { deps } = setup()
    const source = createRssSource({
      feedUrl: 'https://feeds.example.test/rss',
      timeoutMs: 1000,
      transport: async () => ({ ok: true, status: 200, text: async () => dupesXml }),
    })
    const service = createDownloadService({ ...deps, source })
    const candidates = await service.listCandidates()
    expect(candidates).toHaveLength(2)
    expect(dedupeSpy).toHaveBeenCalledTimes(1)
  })

  it('B4 rejects unknown ids with their identity without rediscovering a populated cache', async () => {
    const { service, list, add } = setup([candidate('known')])
    await service.listCandidates()
    await expect(service.add('missing')).rejects.toBeInstanceOf(UnknownCandidateError)
    await expect(service.add('missing')).rejects.toMatchObject({ candidateId: 'missing', message: 'Unknown candidate: missing' })
    expect(list).toHaveBeenCalledTimes(1)
    expect(add).not.toHaveBeenCalled()
  })

  it('B5 discovers before adding, looks up records via store.get without list(), and preserves all submission outcomes', async () => {
    const { service, add, list, store } = setup([candidate('first'), candidate('blocked', false)])
    const listSpy = vi.spyOn(store, 'list')
    const getSpy = vi.spyOn(store, 'get')
    const gate = Promise.withResolvers<{ gid: string }>()
    add.mockReturnValueOnce(gate.promise)
    const pending = service.add('first')
    await vi.waitFor(() => { expect(add).toHaveBeenCalledTimes(1) })
    expect(await service.add('first')).toEqual({ alreadySubmitting: true })
    gate.resolve({ gid: 'download' })
    expect(await pending).toEqual({ gid: 'download' })
    expect(await service.add('first')).toEqual({ alreadySubmitted: 'download' })
    expect(await service.add('blocked')).toEqual({ unsubmittable: true })
    expect(list).toHaveBeenCalledTimes(1)
    expect(add).toHaveBeenCalledTimes(1)
    expect(getSpy).toHaveBeenCalledWith('first')
    expect(listSpy).not.toHaveBeenCalled()
  })

  it('B4/B5 rediscovers an empty cache before adding', async () => {
    const { service, list } = setup()
    await expect(service.add('later')).rejects.toMatchObject({ candidateId: 'later' })
    list.mockResolvedValue([candidate('later')])
    expect(await service.add('later')).toEqual({ gid: 'download' })
    expect(list).toHaveBeenCalledTimes(2)
  })

  it('returns the recorded gid on repeated submission of the same dedupeKey and records exact dedupeKey', async () => {
    const hashKey = 'ih:0123456789abcdef0123456789abcdef01234567'
    const first = candidate('source-a:item', true, hashKey)
    const second = candidate('source-b:item', true, hashKey)
    const { service, add, list, store } = setup([first])
    expect(await service.add(first.id)).toEqual({ gid: 'download' })
    expect(store.list()).toEqual([{ key: hashKey, gid: 'download' }])
    list.mockResolvedValueOnce([second])
    await service.refresh()
    expect(await service.add(second.id)).toEqual({ alreadySubmitted: 'download' })
    expect(add).toHaveBeenCalledTimes(1)
  })

  it('propagates add failure without recording and permits a later retry', async () => {
    const { service, add, store } = setup([candidate('retry')])
    const error = new Error('add failed')
    add.mockRejectedValueOnce(error)
    await expect(service.add('retry')).rejects.toBe(error)
    expect(store.list()).toEqual([])
    expect(add).toHaveBeenCalledTimes(1)
    expect(await service.add('retry')).toEqual({ gid: 'download' })
    expect(add).toHaveBeenCalledTimes(2)
    expect(store.list()).toEqual([{ key: 'retry', gid: 'download' }])
  })

  it('checks submittable before recorded keys and recorded keys before in-flight submissions', async () => {
    const { service, add, list, store } = setup([candidate('recorded', false)])
    store.record('recorded', 'existing')
    expect(await service.add('recorded')).toEqual({ unsubmittable: true })
    list.mockResolvedValueOnce([candidate('recorded', true)])
    await service.refresh()
    expect(await service.add('recorded')).toEqual({ alreadySubmitted: 'existing' })

    list.mockResolvedValueOnce([candidate('pending', true)])
    await service.refresh()
    const gate = Promise.withResolvers<{ gid: string }>()
    add.mockReturnValueOnce(gate.promise)
    const pending = service.add('pending')
    list.mockResolvedValueOnce([candidate('pending', false)])
    await service.refresh()
    expect(await service.add('pending')).toEqual({ unsubmittable: true })
    list.mockResolvedValueOnce([candidate('pending', true)])
    await service.refresh()
    store.record('pending', 'external')
    expect(await service.add('pending')).toEqual({ alreadySubmitted: 'external' })
    expect(add).toHaveBeenCalledTimes(1)
    gate.resolve({ gid: 'finished' })
    await pending
  })

  it('keeps in-flight protection local to each service instance', async () => {
    const first = setup([candidate('same')])
    const second = createDownloadService({ source: first.deps.source, downloader: first.deps.downloader, store: first.store })
    const gate = Promise.withResolvers<{ gid: string }>()
    first.add.mockReturnValueOnce(gate.promise)
    const pending = first.service.add('same')
    expect(await second.add('same')).toEqual({ gid: 'download' })
    expect(first.add).toHaveBeenCalledTimes(2)
    gate.resolve({ gid: 'first' })
    await pending
  })

  it('resubmits recorded keys once, preserves records on failure, and shares the in-flight guard', async () => {
    const entry = candidate('recorded')
    const { service, store, add, list } = setup([entry])
    store.record(entry.dedupeKey, 'old')
    const gate = Promise.withResolvers<{ gid: string }>()
    add.mockReturnValueOnce(gate.promise)
    const pending = service.resubmit(entry.id)
    await vi.waitFor(() => { expect(add).toHaveBeenCalledOnce() })
    expect(await service.resubmit(entry.id)).toEqual({ alreadySubmitting: true })
    expect(await service.add(entry.id)).toEqual({ alreadySubmitted: 'old' })
    expect(store.list()).toEqual([{ key: entry.dedupeKey, gid: 'old' }])
    expect(add).toHaveBeenCalledExactlyOnceWith(entry)
    gate.resolve({ gid: 'new' })
    expect(await pending).toEqual({ gid: 'new' })
    expect(store.list()).toEqual([{ key: entry.dedupeKey, gid: 'new' }])
    add.mockRejectedValueOnce(new Error('offline'))
    await expect(service.resubmit(entry.id)).rejects.toThrow('offline')
    expect(store.list()).toEqual([{ key: entry.dedupeKey, gid: 'new' }])
    list.mockResolvedValueOnce([{ ...entry, submittable: false }])
    await service.refresh()
    expect(await service.resubmit(entry.id)).toEqual({ unsubmittable: true })
    expect(add).toHaveBeenCalledTimes(2)
    list.mockResolvedValueOnce([entry])
    await service.refresh()
    expect(await service.resubmit(entry.id)).toEqual({ gid: 'download' })
  })

  it('blocks resubmit while an ordinary submission is pending', async () => {
    const { service, add } = setup([candidate('pending')])
    const gate = Promise.withResolvers<{ gid: string }>()
    add.mockReturnValueOnce(gate.promise)
    const pending = service.add('pending')
    await vi.waitFor(() => { expect(add).toHaveBeenCalledOnce() })
    expect(await service.resubmit('pending')).toEqual({ alreadySubmitting: true })
    expect(add).toHaveBeenCalledOnce()
    gate.resolve({ gid: 'first' })
    await pending
  })

  it('records the current endpoint on accepted add and resubmit', async () => {
    const { deps, store } = setup([candidate('key')])
    const record = vi.spyOn(store, 'record')
    let endpoint = 'http://first/jsonrpc'
    const service = createDownloadService({ ...deps, currentEndpoint: () => endpoint })
    await service.add('key')
    expect(record).toHaveBeenLastCalledWith('key', 'download', endpoint)
    endpoint = 'http://second/jsonrpc'
    await service.resubmit('key')
    expect(record).toHaveBeenLastCalledWith('key', 'download', endpoint)
  })

  it('B1/B2 refresh deduplicates discoveries without submissions and requests the source once each time', async () => {
    const first = candidate('first')
    const second = candidate('second')
    const { service, list, add, store } = setup([first, second, { ...first, id: 'duplicate' }])
    for (let count = 1; count <= 2; count++) {
      expect(await service.refresh()).toEqual({ candidates: [first, second], discovered: 2, known: 0, unsubmittable: 0 })
      expect(await service.listCandidates()).toEqual([first, second])
      expect(list).toHaveBeenCalledTimes(count)
      expect(add).not.toHaveBeenCalled()
      expect(store.list()).toEqual([])
    }
  })

  it('B1 refresh returns zero counts for an empty source', async () => {
    const { service, add } = setup()
    expect(await service.refresh()).toEqual({ candidates: [], discovered: 0, known: 0, unsubmittable: 0 })
    expect(add).not.toHaveBeenCalled()
  })

  it('B3 refresh preserves recorded gids and counts mixed candidates without submitting', async () => {
    const entries = [candidate('new'), candidate('recorded'), candidate('blocked', false)]
    const { service, list, add, store } = setup([...entries, entries[0]!])
    store.record('recorded', 'existing-gid')
    store.record('unrelated', 'other-gid')
    const records = store.list()
    expect(await service.refresh()).toEqual({ candidates: entries, discovered: 3, known: 1, unsubmittable: 1 })
    expect(await service.listCandidates()).toEqual(entries)
    expect(await service.add('recorded')).toEqual({ alreadySubmitted: 'existing-gid' })
    expect(list).toHaveBeenCalledOnce()
    expect(add).not.toHaveBeenCalled()
    expect(store.list()).toEqual(records)
  })

  it('B4 direct refresh reuses the last executed search source', async () => {
    const { service, deps, list, add } = setup()
    const entry = candidate('alpha')
    const scoped = vi.fn(async () => [entry])
    deps.makeSource = vi.fn(() => ({ listCandidates: scoped }))
    await service.search('alpha')
    expect(await service.refresh()).toEqual({ candidates: [entry], discovered: 1, known: 0, unsubmittable: 0 })
    expect(deps.makeSource).toHaveBeenCalledWith('alpha')
    expect(scoped).toHaveBeenCalledTimes(2)
    expect(list).not.toHaveBeenCalled()
    expect(add).not.toHaveBeenCalled()
  })

  it.each(['timeout', 'HTTP error', 'parse failure'])('B5 preserves cache and records on %s and permits retry', async (message) => {
    const previous = candidate('previous')
    const next = candidate('next')
    const { service, list, add, store } = setup([previous])
    await service.listCandidates()
    store.record('previous', 'existing')
    const records = store.list()
    const error = new Error(message)
    list.mockRejectedValueOnce(error).mockResolvedValueOnce([next])
    await expect(service.refresh()).rejects.toBe(error)
    expect(await service.listCandidates()).toEqual([previous])
    expect(store.list()).toEqual(records)
    expect(await service.refresh()).toEqual({ candidates: [next], discovered: 1, known: 0, unsubmittable: 0 })
    expect(list).toHaveBeenCalledTimes(3)
    expect(store.list()).toEqual(records)
    expect(add).not.toHaveBeenCalled()
  })

  it('B6 refresh then manual submission adds only the selected row once', async () => {
    const selected = candidate('selected')
    const { service, add, store } = setup([selected, candidate('other')])
    await service.refresh()
    expect(add).not.toHaveBeenCalled()
    expect(await service.add('selected')).toEqual({ gid: 'download' })
    expect(await service.add('selected')).toEqual({ alreadySubmitted: 'download' })
    expect(add.mock.calls).toEqual([[selected]])
    expect(store.list()).toEqual([{ key: 'selected', gid: 'download' }])
  })

  it('refresh during a manual submission neither submits nor records pending work', async () => {
    const entry = candidate('pending')
    const { service, add, store } = setup([entry])
    await service.listCandidates()
    const gate = Promise.withResolvers<{ gid: string }>()
    add.mockReturnValueOnce(gate.promise)
    const pending = service.add(entry.id)
    expect(await service.refresh()).toEqual({ candidates: [entry], discovered: 1, known: 0, unsubmittable: 0 })
    expect(add).toHaveBeenCalledOnce()
    expect(store.list()).toEqual([])
    gate.resolve({ gid: 'manual' })
    await pending
  })

  it('B6 passes status through unchanged', async () => {
    const { service, status } = setup()
    const result = { state: 'paused' }
    status.mockResolvedValue(result)
    expect(await service.status('gid')).toBe(result)
    expect(status).toHaveBeenCalledWith('gid')
  })

  it('lists Host records and resubmits from the last discovery without fetching again', async () => {
    const entry = candidate('known')
    const { service, store, add, list } = setup([entry])
    store.record(entry.dedupeKey, 'old')
    expect(service.submissions()).toEqual([{ key: entry.dedupeKey, gid: 'old' }])
    await service.search('known')
    expect(await service.resubmit(entry.id)).toEqual({ gid: 'download' })
    expect(list).toHaveBeenCalledOnce()
    expect(add).toHaveBeenCalledExactlyOnceWith(entry)
    expect(service.submissions()).toEqual([{ key: entry.dedupeKey, gid: 'download' }])
  })

  it('resubmit discovers once without a cache and retries discovery once on a cache miss', async () => {
    const { service, list } = setup([candidate('first')])
    expect(await service.resubmit('first')).toEqual({ gid: 'download' })
    list.mockResolvedValueOnce([candidate('next')])
    expect(await service.resubmit('next')).toEqual({ gid: 'download' })
    expect(list).toHaveBeenCalledTimes(2)
    await expect(service.resubmit('missing')).rejects.toBeInstanceOf(UnknownCandidateError)
    expect(list).toHaveBeenCalledTimes(3)
  })

  it('ignores blank search without discovering or submitting', async () => {
    const { service, list, add } = setup()
    expect(await service.search('   ')).toEqual([])
    expect(list).not.toHaveBeenCalled()
    expect(add).not.toHaveBeenCalled()
  })

  it('invalidates cached discoveries only when the filter tag changes and retains the keyword', async () => {
    const { deps, list } = setup([candidate('default')])
    let tag = 'first'
    const scoped = vi.fn(async () => [candidate(tag)])
    const makeSource = vi.fn((_keyword: string) => ({ listCandidates: scoped }))
    const service = createDownloadService({ ...deps, tag: () => tag, makeSource })
    await service.listCandidates()
    await service.listCandidates()
    expect(list).toHaveBeenCalledOnce()
    tag = 'second'
    await service.listCandidates()
    expect(list).toHaveBeenCalledTimes(2)
    await service.search(' term ')
    await service.listCandidates()
    expect(scoped).toHaveBeenCalledOnce()
    tag = 'third'
    expect(await service.listCandidates()).toEqual([candidate('third')])
    expect(makeSource.mock.calls).toEqual([['term'], ['term']])
    tag = 'fourth'
    expect((await service.refresh()).candidates).toEqual([candidate('fourth')])
    tag = 'fifth'
    await service.search('next')
    expect(await service.listCandidates()).toEqual([candidate('fifth')])
  })

  it('guards legacy and cross-endpoint statuses while delegating matching and unknown gids', async () => {
    const { deps, store, status } = setup()
    const service = createDownloadService({ ...deps, currentEndpoint: () => 'http://current/jsonrpc' })
    store.record('legacy', 'old')
    await expect(service.status('old')).rejects.toBeInstanceOf(LegacySubmitRecordError)
    store.record('other', 'cross', 'http://user:secret@other/jsonrpc?token=secret#secret')
    await expect(service.status('cross')).rejects.toBeInstanceOf(CrossEndpointError)
    await expect(service.status('cross')).rejects.not.toThrow('secret')
    expect(status).not.toHaveBeenCalled()
    store.record('matching', 'match', 'http://current/jsonrpc')
    expect(await service.status('match')).toEqual({ state: 'active' })
    expect(await service.status('unknown')).toEqual({ state: 'active' })
    await createDownloadService(deps).status('match')
    expect(status.mock.calls).toEqual([['match'], ['unknown'], ['match']])
    expect(new CrossEndpointError('g', 'invalid', 'invalid').message).toContain('[invalid endpoint]')
  })
})
