import { useCallback, useEffect, useRef, useState } from 'react'
import type { Candidate, Preferences } from '../types.ts'
import type { DownloaderKey } from './locales.ts'
import type { DownloadNamespace, SubmitResult } from './namespace.ts'
import { Button, Input, MenuSurface, cx } from './ui/primitives.ts'
import css from './ui/styles.module.css'

type Translate = (key: DownloaderKey) => string
type State = { kind: 'loading' | 'error' | 'ready' }

/** Render a publication instant as a Japan-time calendar date. */
function formatPublished(publishedAt: string | null): string {
  if (publishedAt === null) return '—'
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date(publishedAt))
  const value = (type: string): string => parts.find(part => part.type === type)?.value ?? ''
  return `${value('year')}年${value('month')}月${value('day')}日`
}

/** Columns the list can be ordered by. */
type SortKey = 'title' | 'size' | 'published' | 'seeders' | 'downloads'

/** Read one sortable value; missing values always sort last. */
function sortValue(candidate: Candidate, key: SortKey): number | string {
  if (key === 'title') return candidate.title
  if (key === 'size') return candidate.sizeBytes ?? -1
  if (key === 'published') return candidate.publishedAt === null ? Number.NEGATIVE_INFINITY : Date.parse(candidate.publishedAt)
  return candidate[key] ?? -1
}

/** Order candidates by the selected column. */
function order(candidates: readonly Candidate[], sort: { key: SortKey; descending: boolean }): readonly Candidate[] {
  const direction = sort.descending ? -1 : 1
  return [...candidates].sort((left, right) => {
    const a = sortValue(left, sort.key)
    const b = sortValue(right, sort.key)
    if (typeof a === 'string' || typeof b === 'string') return direction * String(a).localeCompare(String(b))
    return direction * (a - b)
  })
}

/** Translate every host submission outcome. */
function outcome(result: SubmitResult, t: Translate): string {
  if ('gid' in result) return t('submitted').replace('{gid}', result.gid)
  if ('alreadySubmitted' in result) return t('alreadySubmitted').replace('{gid}', result.alreadySubmitted)
  if ('alreadySubmitting' in result) return t('alreadySubmitting')
  return t('unsubmittable')
}

/** A candidate owns its pending state and visible submission outcome. */
function CandidateRow({ candidate, t, download, gid, selected, select, refreshSubmissions }: {
  candidate: Candidate; t: Translate; download: DownloadNamespace; gid: string | undefined
  selected: boolean; select: () => void; refreshSubmissions: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const published = formatPublished(candidate.publishedAt)
  async function submit(resubmit = false) {
    setPending(true)
    try {
      const result = await (resubmit ? download.resubmit(candidate.id) : download.add(candidate.id))
      setMessage(result.ok ? outcome(result.value, t) : t('submitError'))
      if (result.ok && ('gid' in result.value || 'alreadySubmitted' in result.value)) {
        await refreshSubmissions()
        setMessage('')
      }
    } catch {
      setMessage(t('submitError'))
    } finally {
      setPending(false)
    }
  }
  function activate() {
    if (pending) return
    select()
    if (gid === undefined && candidate.submittable) void submit()
  }
  return (
    <li data-submitted={gid !== undefined} className={cx(css.candidateItem, gid !== undefined && css.candidateSubmitted)}>
      <div
        onClick={activate}
        className={cx(css.candidateRow, !candidate.submittable && css.candidateRowDisabled)}
      >
        <span className={css.candidateTitleCell}>
          <button
            type="button"
            disabled={pending || (gid === undefined && !candidate.submittable)}
            className={css.candidateTitleButton}
          >
            <span>{candidate.title}</span>
          </button>
          {selected && gid !== undefined && (
            <Button
              variant="outline"
              size="sm"
              aria-label={t('resubmit')}
              disabled={pending || !candidate.submittable}
              onClick={event => { event.stopPropagation(); void submit(true) }}
            >
              <span aria-hidden="true">↻</span>
            </Button>
          )}
        </span>
        <span className={css.candidateMeta}>
          {candidate.sizeBytes === null
            ? t('unknownSize')
            : new Intl.NumberFormat(undefined, { style: 'unit', unit: 'byte' }).format(candidate.sizeBytes)}
        </span>
        <span className={css.candidateMeta}>{published}</span>
        <span className={css.candidateCount}>{candidate.seeders ?? '—'}</span>
        <span className={css.candidateCount}>{candidate.downloads ?? '—'}</span>
      </div>
      {gid !== undefined && <p role="status" className={css.candidateNote}>{t('submitted').replace('{gid}', gid)}</p>}
      {!candidate.submittable && <p className={css.candidateNote}>{t('unsubmittable')}</p>}
      {message !== '' && <p role="status" className={css.candidateNote}>{message}</p>}
    </li>
  )
}

/** Render loading, empty, candidate and recoverable error states. */
export function DownloaderPanel({ t, download }: { t: Translate; download: DownloadNamespace }) {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: 'published', descending: true })
  const [keyword, setKeyword] = useState('')
  const [preferences, setPreferences] = useState<Preferences>({ history: [], favorites: [] })
  const [preferencesError, setPreferencesError] = useState(false)
  const [preferencesPending, setPreferencesPending] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const preferenceArea = useRef<HTMLDivElement>(null)
  const preferenceButton = useRef<HTMLButtonElement>(null)
  const changePreferences = useCallback(async (operation: () => ReturnType<DownloadNamespace['preferences']>) => {
    setPreferencesPending(true)
    try {
      const result = await operation()
      if (!result.ok) throw result.error
      setPreferences(result.value)
      setPreferencesError(false)
    } catch {
      setPreferencesError(true)
    } finally {
      setPreferencesPending(false)
    }
  }, [])
  useEffect(() => { void changePreferences(() => download.preferences()) }, [download, changePreferences])
  useEffect(() => {
    if (!expanded) return
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !preferenceArea.current?.contains(event.target)) setExpanded(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => { document.removeEventListener('pointerdown', outside) }
  }, [expanded])
  const lastExecutedKeyword = useRef<string | undefined>(undefined)
  const [candidates, setCandidates] = useState<readonly Candidate[]>([])
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string>()
  const [submittedGids, setSubmittedGids] = useState<ReadonlyMap<string, string>>(new Map())
  const submittedKeys = new Set(submittedGids.keys())
  const refreshSubmissions = useCallback(async () => {
    const result = await download.submissions()
    if (!result.ok) throw result.error
    setSubmittedGids(new Map(result.value.map(record => [record.key, record.gid])))
  }, [download])
  const pageSize = 20
  const load = useCallback(async (refresh: boolean) => {
    setState({ kind: 'loading' })
    try {
      await refreshSubmissions()
      const executedKeyword = lastExecutedKeyword.current
      if (refresh && executedKeyword === undefined) {
        const result = await download.refresh()
        if (!result.ok) { setState({ kind: 'error' }); return }
        setCandidates(result.value.candidates)
        setState({ kind: 'ready' })
      } else {
        const result = refresh && executedKeyword !== undefined
          ? await download.search(executedKeyword)
          : await download.list()
        if (result.ok) {
          setCandidates(result.value)
          setState({ kind: 'ready' })
        } else {
          setState({ kind: 'error' })
        }
      }
      setPage(1)
    } catch {
      setState({ kind: 'error' })
    }
  }, [download, refreshSubmissions])
  useEffect(() => { void load(false) }, [load])
  const runSearch = useCallback(async () => {
    const executed = keyword.trim()
    if (!executed || state.kind === 'loading') return
    setState({ kind: 'loading' })
    setPage(1)
    lastExecutedKeyword.current = executed
    try {
      await refreshSubmissions()
      const result = await download.search(executed)
      if (result.ok) {
        setCandidates(result.value)
        await changePreferences(() => download.recordSearch(executed))
      }
      setState(result.ok ? { kind: 'ready' } : { kind: 'error' })
    } catch {
      setState({ kind: 'error' })
    }
  }, [download, keyword, refreshSubmissions, changePreferences, state.kind])
  const ordered = order(candidates, sort)
  const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
  const visible = ordered.slice((page - 1) * pageSize, page * pageSize)
  const trimmedKeyword = keyword.trim()
  const keywordFavorited = preferences.favorites.includes(trimmedKeyword)
  return (
    <section className={css.panelRoot}>
      <header className={css.panelHeader}>
        <h1 className={css.panelTitle}>{t('panel')}</h1>
        <p className={css.panelDescription}>{t('description')}</p>
      </header>
      <div
        ref={preferenceArea}
        className={css.preferenceArea}
        onKeyDown={event => {
          if (event.key === 'Escape') { setExpanded(false); preferenceButton.current?.focus() }
        }}
      >
        <div className={css.toolbar}>
          <Input
            aria-label={t('search')}
            value={keyword}
            placeholder={t('search')}
            className={cx(css.searchInput)}
            onChange={event => { setKeyword(event.target.value) }}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) void runSearch()
            }}
          />
          <Button variant="primary" size="sm" disabled={state.kind === 'loading'} onClick={() => { void runSearch() }}>
            {t('search')}
          </Button>
          <Button variant="outline" size="sm" disabled={state.kind === 'loading'} onClick={() => { void load(true) }}>
            {t('refresh')}
          </Button>
          <Button
            ref={preferenceButton}
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            onClick={() => { setExpanded(value => !value) }}
          >
            {t('savedSearches')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!trimmedKeyword || preferencesPending}
            aria-pressed={keywordFavorited}
            onClick={() => { void changePreferences(() => download.toggleFavorite(trimmedKeyword)) }}
          >
            {t(keywordFavorited ? 'unfavorite' : 'favorite')}
          </Button>
        </div>
        {expanded && (
          <MenuSurface className={css.savedSearchesMenu}>
            {(['favorites', 'history'] as const).map(group => (
              <section key={group} aria-label={t(group === 'history' ? 'recent' : 'favorites')} className={css.savedSection}>
                <h2 className={css.savedSectionTitle}>{t(group === 'history' ? 'recent' : 'favorites')}</h2>
                {preferences[group].map(item => (
                  <div key={item} className={css.savedItemRow}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={css.savedItemButton}
                      onClick={() => { setKeyword(item); setExpanded(false) }}
                    >
                      {item}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={preferencesPending}
                      aria-label={`${t(preferences.favorites.includes(item) ? 'unfavorite' : 'favorite')} ${item}`}
                      onClick={() => { void changePreferences(() => download.toggleFavorite(item)) }}
                    >
                      {t(preferences.favorites.includes(item) ? 'unfavorite' : 'favorite')}
                    </Button>
                    {group === 'history' && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={preferencesPending}
                        aria-label={`${t('deleteSearch')} ${item}`}
                        onClick={() => { void changePreferences(() => download.deleteSearch(item)) }}
                      >
                        {t('deleteSearch')}
                      </Button>
                    )}
                  </div>
                ))}
              </section>
            ))}
            {preferences.history.length === 0 && preferences.favorites.length === 0 && (
              <p className={css.emptyHint}>{t('noSavedSearches')}</p>
            )}
            <div className={css.savedFooter}>
              <Button
                variant="outline"
                size="sm"
                disabled={preferencesPending || preferences.history.length === 0}
                onClick={() => { void changePreferences(() => download.clearHistory()) }}
              >
                {t('clearHistory')}
              </Button>
            </div>
          </MenuSurface>
        )}
      </div>
      {preferencesError && (
        <div role="alert" className={cx(css.statusBanner, css.statusError, css.row)}>
          <span>{t('preferencesError')}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={preferencesPending}
            onClick={() => { void changePreferences(() => download.preferences()) }}
          >
            {t('retry')}
          </Button>
        </div>
      )}
      {state.kind === 'loading' && <p role="status" className={css.statusBanner}>{t('loading')}</p>}
      {state.kind === 'error' && (
        <div role="alert" className={cx(css.statusBanner, css.statusError, css.row)}>
          <p className={css.statusMessage}>{t('error')}</p>
          <Button variant="outline" size="sm" onClick={() => { void load(true) }}>{t('retry')}</Button>
        </div>
      )}
      {(state.kind === 'ready' || candidates.length > 0) && (candidates.length === 0 ? (
        <p className={css.emptyHint}>{t('empty')}</p>
      ) : (
        <div className={css.candidateTable}>
          <div className={css.candidateHeader}>
            {(['title', 'size', 'published', 'seeders', 'downloads'] as const).map(key => (
              <button
                key={key}
                type="button"
                aria-pressed={sort.key === key}
                onClick={() => { setSort(current => ({ key, descending: current.key === key ? !current.descending : true })) }}
                className={cx(css.sortButton, sort.key === key && css.sortButtonActive)}
              >
                {t(key)}{sort.key === key ? (sort.descending ? ' ↓' : ' ↑') : ''}
              </button>
            ))}
          </div>
          <ul className={css.candidateList}>
            {visible.map(candidate => (
              <CandidateRow
                key={candidate.id}
                candidate={candidate}
                t={t}
                download={download}
                gid={submittedKeys.has(candidate.dedupeKey) ? submittedGids.get(candidate.dedupeKey) : undefined}
                selected={selectedId === candidate.id}
                select={() => { setSelectedId(candidate.id) }}
                refreshSubmissions={refreshSubmissions}
              />
            ))}
          </ul>
          <div className={css.pagination}>
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setPage(value => Math.max(1, value - 1)) }}>
              ‹
            </Button>
            <span aria-live="polite" className={css.pageIndicator}>{page} / {pageCount}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageCount}
              onClick={() => { setPage(value => Math.min(pageCount, value + 1)) }}
            >
              ›
            </Button>
          </div>
        </div>
      ))}
    </section>
  )
}
