/** Candidate discovery cache, submission coordination, and status queries. */
import { dedupeCandidates } from './candidate.ts'
import type { Candidate } from './candidate.ts'

/** Associates a deduplication key with the remote identifier of an accepted submission. */
export interface SubmitRecord {
  readonly key: string
  readonly gid: string
  readonly endpoint?: string
}

/** Tracks accepted submissions keyed by candidate deduplication key. */
export interface SubmitStore {
  has(key: string): boolean
  get(key: string): SubmitRecord | undefined
  record(key: string, gid: string, endpoint?: string): void
  list(): readonly SubmitRecord[]
}

/** Discovers candidates; retrieval failures reject the listing operation. */
export interface Source {
  /** True when the source already returns deduplicated candidates. */
  readonly deduplicated?: boolean
  listCandidates(): Promise<readonly Candidate[]>
}

/** Submits candidates and queries remote state; successful submission returns the remote download identifier. */
export interface Downloader {
  add(candidate: Candidate): Promise<{ gid: string }>
  status(gid: string): Promise<{ state: string }>
}

/** Distinguishes a new acceptance from a recorded, pending, or unsupported submission without treating skips as failures. */
export type SubmitResult =
  | { readonly gid: string }
  | { readonly alreadySubmitted: string }
  | { readonly alreadySubmitting: true }
  | { readonly unsubmittable: true }

/** Read-only discovery results; known counts keys already recorded in the submission store. */
export interface RefreshResult {
  readonly candidates: readonly Candidate[]
  readonly discovered: number
  readonly known: number
  readonly unsubmittable: number
}

/** The requested identifier is absent from the candidate set available to the service. */
export class UnknownCandidateError extends Error {
  /** Requested identifier that could not be resolved for submission. */
  readonly candidateId: string

  constructor(candidateId: string) {
    super(`Unknown candidate: ${candidateId}`)
    this.name = 'UnknownCandidateError'
    this.candidateId = candidateId
  }
}

function safeEndpoint(value: string): string {
  try {
    const url = new URL(value)
    return `${url.protocol}//${url.host}${url.pathname}`
  } catch { return '[invalid endpoint]' }
}

/** Status cannot be queried on a different aria2 server. */
export class CrossEndpointError extends Error {
  constructor(gid: string, recorded: string, current: string) {
    super(`GID "${gid}" was submitted to ${safeEndpoint(recorded)} but the current aria2 endpoint is ${safeEndpoint(current)}; status is unavailable. Restore the original endpoint to query it.`)
    this.name = 'CrossEndpointError'
  }
}

/** Old records cannot safely identify the aria2 server that accepted them. */
export class LegacySubmitRecordError extends Error {
  constructor(gid: string) {
    super(`GID "${gid}" has no recorded aria2 endpoint; status is unavailable. Check the original aria2 server directly or explicitly resubmit the candidate.`)
    this.name = 'LegacySubmitRecordError'
  }
}

/** Caches discovered candidates for identifier-based submission; search replaces the cache and refresh reloads it. */
export interface DownloadService {
  search(keyword: string): Promise<readonly Candidate[]>
  listCandidates(): Promise<readonly Candidate[]>
  add(candidateId: string): Promise<SubmitResult>
  /**
   * Read accepted submissions.
   * @returns Store records keyed by candidate dedupe key.
   */
  submissions(): readonly SubmitRecord[]
  /**
   * Submit again, replacing the record only on success.
   * @param candidateId - Identifier from the last discovery; a miss triggers one fresh discovery.
   * @returns The submission outcome; unknown identifiers reject with UnknownCandidateError.
   */
  resubmit(candidateId: string): Promise<SubmitResult>
  status(gid: string): Promise<{ state: string }>
  /** Reload the last executed query once; failure preserves the cache and submission records. */
  refresh(): Promise<RefreshResult>
}

/**
 * Create the service over the injected discovery, download, and submission storage seams.
 * @param deps - Discovery, optional keyword-scoped discovery, downloader, and submission storage providers.
 * @returns A service with a private candidate cache and per-instance in-flight submission protection.
 */
export function createDownloadService(deps: {
  readonly source: Source
  /** Build a source scoped to one search keyword; defaults to the configured source. */
  readonly makeSource?: (keyword: string) => Source
  readonly downloader: Downloader
  readonly store: SubmitStore
  readonly currentEndpoint?: () => string
  readonly tag?: () => string
}): DownloadService {
  const inFlight = new Set<string>()
  let source = deps.source
  let cache: { tag: string; candidates: readonly Candidate[] } | undefined
  let keyword: string | undefined

  function invalidate(): void {
    if (cache && cache.tag !== (deps.tag?.() ?? '')) {
      cache = undefined
      source = keyword !== undefined && deps.makeSource ? deps.makeSource(keyword) : deps.source
    }
  }

  async function discover(): Promise<readonly Candidate[]> {
    const tag = deps.tag?.() ?? ''
    const raw = await source.listCandidates()
    const candidates = source.deduplicated ? raw : dedupeCandidates(raw)
    cache = { tag, candidates }
    return candidates
  }

  async function submit(candidate: Candidate, resubmit: boolean): Promise<SubmitResult> {
    if (!candidate.submittable) return { unsubmittable: true }
    const key = candidate.dedupeKey
    if (!resubmit) {
      const existing = deps.store.get(key)
      if (existing !== undefined) return { alreadySubmitted: existing.gid }
    }
    if (inFlight.has(key)) return { alreadySubmitting: true }
    inFlight.add(key)
    try {
      const { gid } = await deps.downloader.add(candidate)
      deps.store.record(key, gid, deps.currentEndpoint?.())
      return { gid }
    } finally {
      inFlight.delete(key)
    }
  }

  return {
    async search(value) {
      invalidate()
      value = value.trim()
      if (!value) return []
      keyword = value
      source = deps.makeSource ? deps.makeSource(keyword) : deps.source
      return discover()
    },
    async listCandidates() {
      invalidate()
      return cache?.candidates ?? discover()
    },
    async add(candidateId) {
      const candidates = !cache || cache.candidates.length === 0 ? await discover() : cache.candidates
      const candidate = candidates.find(candidate => candidate.id === candidateId)
      if (!candidate) throw new UnknownCandidateError(candidateId)
      return submit(candidate, false)
    },
    submissions() {
      return deps.store.list()
    },
    async resubmit(candidateId) {
      const candidate = cache?.candidates.find(candidate => candidate.id === candidateId)
        ?? (await discover()).find(candidate => candidate.id === candidateId)
      if (!candidate) throw new UnknownCandidateError(candidateId)
      return submit(candidate, true)
    },
    async status(gid) {
      const record = deps.store.list().find(record => record.gid === gid)
      if (record) {
        if (record.endpoint === undefined) throw new LegacySubmitRecordError(gid)
        if (deps.currentEndpoint) {
          const current = deps.currentEndpoint()
          if (record.endpoint !== current) throw new CrossEndpointError(gid, record.endpoint, current)
        }
      }
      return deps.downloader.status(gid)
    },
    async refresh() {
      invalidate()
      const candidates = await discover()
      return {
        candidates,
        discovered: candidates.length,
        known: candidates.filter(candidate => deps.store.has(candidate.dedupeKey)).length,
        unsubmittable: candidates.filter(candidate => !candidate.submittable).length,
      }
    },
  }
}
