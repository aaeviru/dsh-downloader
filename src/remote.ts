import type { Context } from '@deepseek-ai/cordis'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { createAria2Client } from './aria2.ts'
import { Config } from './config.ts'
import { createJsonFilePreferencesBackend, openPreferencesStore } from './preferences.ts'
import type { Preferences, PreferencesStore } from './preferences.ts'
import { createDownloadService } from './service.ts'
import type { DownloadService, Source } from './service.ts'
import { categoriesFor, classifyConnectionFailure, isValidEndpoint, resolveSettings, sourceKind } from './settings.ts'
import type { EffectiveSettings } from './settings.ts'
import { createRssSource } from './source.ts'
import { createJsonFileSubmitStoreBackend, createPersistentSubmitStore } from './submit-store.ts'
import type { Candidate, RefreshResult, SettingsInfo, SubmitRecord, SubmitResult, TestConnectionResult } from './types.ts'

export type { Config } from './config.ts'

/**
 * Resolve the submission store path.
 * @param storePath - absolute path, or one relative to the harness home.
 * @param env - environment carrying an optional `DSH_HOME` override.
 * @returns the absolute store path.
 */
export function resolveStorePath(storePath: string, env: NodeJS.ProcessEnv = process.env): string {
  return resolve(env.DSH_HOME ?? join(homedir(), '.dsh'), storePath)
}

/** Own the download service and its browser namespace. */
export class DownloadRemote extends TypertRemoteService {
  static inject = ['typert', 'credentials']
  /** Mount schema shared with the plugin entry. */
  static get Config(): typeof Config {
    return Config
  }

  /** Shared download service once submission storage finishes hydrating. */
  readonly ready: Promise<DownloadService>

  private readonly preferencesReady: Promise<PreferencesStore>

  constructor(ctx: Context, private readonly config: Config) {
    super(ctx, 'download', { namespace: 'download' })
    const storeReady = createPersistentSubmitStore(
      createJsonFileSubmitStoreBackend(resolveStorePath(config.storePath)),
    )
    const preferencesReady = openPreferencesStore(
      createJsonFilePreferencesBackend(resolveStorePath('downloader/preferences.json')),
    )
    const rssSource = (keyword?: string): Source => ({
      deduplicated: true,
      listCandidates: () => createRssSource({
        feedUrl: config.feedUrl,
        ...(keyword === undefined ? {} : { keyword }),
        timeoutMs: config.timeoutMs,
        filters: { kind: sourceKind(config.feedUrl), settings: this.currentSettings() },
      }).listCandidates(),
    })
    const ready = storeReady.then((store) => {
      const client = async () => createAria2Client({
        endpoint: config.endpoint.get(), timeoutMs: config.timeoutMs,
        token: (await ctx.credentials.resolve(credentialRef(config.tokenRef)))?.value ?? null,
      })
      return createDownloadService({
        store,
        source: rssSource(),
        makeSource: keyword => rssSource(keyword),
        currentEndpoint: () => this.currentSettings().endpoint,
        tag: () => {
          const settings = this.currentSettings()
          return `${sourceKind(config.feedUrl)}|${settings.qualityFilter}|${settings.category}`
        },
        downloader: {
          async add(candidate) {
            const uri = candidate.torrentUrl ?? candidate.magnetUri
            if (uri === null) throw new Error('Download candidate has neither a torrent URL nor a magnet URI')
            return (await client()).addUri([uri])
          },
          async status(gid) {
            return { state: (await (await client()).tellStatus(gid)).status }
          },
        },
      })
    })
    this.ready = ready
    this.preferencesReady = preferencesReady
    // Observe hydration failures through the host lifecycle as well as callers.
    ctx.effect(async () => {
      const [store, preferences] = await Promise.all([storeReady, preferencesReady])
      await ready
      return async () => { await Promise.all([store.flush(), preferences.flush()]) }
    })
  }

  private currentSettings(): EffectiveSettings {
    const qualityFilter = this.config.qualityFilter.get()
    const category = this.config.category.get()
    return resolveSettings({
      endpoint: this.config.endpoint.get(), feedUrl: this.config.feedUrl,
      ...(qualityFilter === undefined ? {} : { qualityFilter }),
      ...(category === undefined ? {} : { category }),
    })
  }

  /** Read provider choices and effective settings without exposing credentials. */
  @Remote('settingsInfo')
  async settingsInfo(): Promise<SettingsInfo> {
    const kind = sourceKind(this.config.feedUrl)
    return { source: { kind, categories: categoriesFor(kind) }, effective: this.currentSettings() }
  }

  /** Probe a staged endpoint with the current Host credential without saving or submitting. */
  @Remote('testConnection')
  async testConnection(endpoint: string): Promise<TestConnectionResult> {
    endpoint = endpoint.trim()
    if (!isValidEndpoint(endpoint)) return { ok: false, reason: 'invalid' }
    try {
      const client = createAria2Client({
        endpoint, timeoutMs: this.config.timeoutMs,
        token: (await this.ctx.credentials.resolve(credentialRef(this.config.tokenRef)))?.value ?? null,
      })
      return { ok: true, version: (await client.getVersion()).version }
    } catch (error) { return { ok: false, reason: classifyConnectionFailure(error) } }
  }

  /**
   * Read committed search preferences.
   * @returns Committed preferences; persistence failures reject.
   */
  @Remote('preferences')
  async preferences(): Promise<Preferences> {
    return (await this.preferencesReady).value
  }

  /**
   * Record a successfully executed search without executing it again.
   * @param keyword - Exact keyword, with surrounding whitespace trimmed.
   * @returns Committed preferences; persistence failures reject.
   */
  @Remote('recordSearch')
  async recordSearch(keyword: string): Promise<Preferences> {
    return (await this.preferencesReady).addSearch(keyword)
  }

  /**
   * Toggle a saved keyword without searching or downloading.
   * @param keyword - Exact keyword, with surrounding whitespace trimmed.
   * @returns Committed preferences; persistence failures reject.
   */
  @Remote('toggleFavorite')
  async toggleFavorite(keyword: string): Promise<Preferences> {
    return (await this.preferencesReady).toggleFavorite(keyword)
  }

  /**
   * Delete one history keyword while retaining favorites.
   * @param keyword - Exact keyword, with surrounding whitespace trimmed.
   * @returns Committed preferences; persistence failures reject.
   */
  @Remote('deleteSearch')
  async deleteSearch(keyword: string): Promise<Preferences> {
    return (await this.preferencesReady).deleteSearch(keyword)
  }

  /**
   * Clear history while retaining favorites.
   * @returns Committed preferences; persistence failures reject.
   */
  @Remote('clearHistory')
  async clearHistory(): Promise<Preferences> {
    return (await this.preferencesReady).clearHistory()
  }

  /**
   * Search candidates through the service for one keyword.
   * @param keyword - text matched against candidate titles.
   * @returns the matching candidates after deduplication.
   */
  @Remote('search')
  async search(keyword: string): Promise<readonly Candidate[]> {
    return (await this.ready).search(keyword)
  }

  /**
   * List the cached candidates, discovering them on first use.
   * @returns the current candidate set.
   */
  @Remote('list')
  async list(): Promise<readonly Candidate[]> {
    return (await this.ready).listCandidates()
  }

  /**
   * Submit one cached candidate to aria2.
   * @param candidateId - identifier from the current candidate set.
   * @returns the submission outcome, GID, timestamp, and call ID.
   */
  @Remote('add')
  async add(candidateId: string): Promise<SubmitResult> {
    return (await this.ready).add(candidateId)
  }

  /**
   * Read accepted submissions after store hydration.
   * @returns Records keyed by candidate dedupe key.
   */
  @Remote('submissions')
  async submissions(): Promise<readonly SubmitRecord[]> {
    return (await this.ready).submissions()
  }

  /**
   * Explicitly submit a candidate again, preserving its old record on failure.
   * @param candidateId - Candidate identifier resolved by the service.
   * @returns The new gid or a pending/unsupported outcome.
   */
  @Remote('resubmit')
  async resubmit(candidateId: string): Promise<SubmitResult> {
    return (await this.ready).resubmit(candidateId)
  }

  /**
   * Read the state of one aria2 download.
   * @param gid - aria2 download identifier returned by a submission.
   * @returns the aria2-reported state for that GID.
   */
  @Remote('status')
  async status(gid: string): Promise<{ state: string }> {
    return (await this.ready).status(gid)
  }

  /**
   * Rediscover the last executed query without submitting downloads.
   * @returns the candidates and discovery counts; source failure preserves the previous cache.
   */
  @Remote('refresh')
  async refresh(): Promise<RefreshResult> {
    return (await this.ready).refresh()
  }
}
