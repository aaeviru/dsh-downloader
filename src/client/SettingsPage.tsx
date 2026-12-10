import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { PluginConfigViewProps } from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import { QUALITY_FILTERS } from '../catalog.ts'
import type { SettingsInfo } from '../types.ts'
import type { DownloaderKey } from './locales.ts'
import type { DownloadNamespace } from './namespace.ts'
import { Button, Input, Menu, SegmentedControl, cx, type MenuItem } from './ui/primitives.ts'
import css from './ui/styles.module.css'

type Translate = (key: DownloaderKey) => string
type Draft = { endpoint: string; qualityFilter: string; category: string }
type Field = keyof Draft

/** Prefer accepted fields, falling back to the resolved legacy feed settings. */
function readDraft(value: Record<string, unknown> | undefined, info: SettingsInfo): Draft {
  const field = (key: Field): string => typeof value?.[key] === 'string' ? value[key] : info.effective[key]
  return { endpoint: field('endpoint'), qualityFilter: field('qualityFilter'), category: field('category') }
}

/** Configuration contributed only to the downloader's row on the Plugins page. */
export function SettingsPage({ view, form, t, download }: PluginConfigViewProps & { t: Translate; download: DownloadNamespace }) {
  const id = useId()
  const [info, setInfo] = useState<SettingsInfo>()
  const [loadError, setLoadError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState<Draft>({ endpoint: '', qualityFilter: '0', category: '0_0' })
  const touched = useRef(new Set<Field>())
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const [testMessage, setTestMessage] = useState<{ text: string; error: boolean }>()
  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const result = await download.settingsInfo()
      if (!result.ok) throw result.error
      setInfo(result.value)
    } catch { setLoadError(true) } finally { setLoading(false) }
  }, [download])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (info && touched.current.size === 0) setDraft(readDraft(form?.state.value, info))
  }, [form?.state.value, info])

  const valid = /^https?:\/\/[^@/?#\s]+(?:\/[^\s]*)?$/.test(draft.endpoint)
  const editable = form?.state.status === 'ready' && form.state.writable
  function change(field: Field, value: string) {
    touched.current.add(field)
    setDraft(previous => ({ ...previous, [field]: value }))
    setMessage(undefined)
    setTestMessage(undefined)
  }
  async function save() {
    if (!form || !editable || saving || !valid || touched.current.size === 0) return
    const ops = [...touched.current].map(field => ({ op: 'set' as const, path: [field], value: draft[field] }))
    setSaving(true)
    try {
      if (await form.mutate(ops, form.state.revision)) {
        touched.current.clear()
        setMessage({ text: t('saved'), error: false })
        await load()
      } else setMessage({ text: t('saveFailed'), error: true })
    } catch { setMessage({ text: t('saveFailed'), error: true }) } finally { setSaving(false) }
  }
  async function test() {
    if (testing || !valid) return
    setTesting(true)
    setTestMessage(undefined)
    try {
      const result = await download.testConnection(draft.endpoint)
      if (!result.ok) throw result.error
      const value = result.value
      const reasons = {
        invalid: 'invalidEndpoint',
        auth: 'testAuth',
        timeout: 'testTimeout',
        unreachable: 'testUnreachable',
        protocol: 'testProtocol',
      } as const
      setTestMessage({
        text: value.ok ? t('testSucceeded').replace('{version}', value.version) : t(reasons[value.reason]),
        error: !value.ok,
      })
    } catch { setTestMessage({ text: t('testUnreachable'), error: true }) } finally { setTesting(false) }
  }
  if (view === 'summary') {
    if (!info || loading || loadError) return null
    const current = readDraft(form?.state.value, info)
    let host = current.endpoint
    try { host = new URL(current.endpoint).host } catch { /* Show the supplied endpoint if malformed. */ }
    const category = info.source.categories.find(option => option.code === current.category)
    return <span>{host} · {t(`filter${current.qualityFilter}` as DownloaderKey)} · {category ? t(category.label as DownloaderKey) : current.category}</span>
  }
  if (!form || form.state.status === 'unavailable') {
    return <p role="status" className={css.statusBanner}>{t('settingsUnavailable')}</p>
  }
  if (form.state.status === 'loading' || (!info && loading)) {
    return <p role="status" className={css.statusBanner}>{t('settingsLoading')}</p>
  }
  if (!info || loadError) {
    return (
      <div role="alert" className={cx(css.statusBanner, css.statusError, css.row)}>
        <span>{t('settingsUnavailable')}</span>
        <Button variant="outline" size="sm" disabled={loading} onClick={() => { void load() }}>{t('retry')}</Button>
      </div>
    )
  }

  const sourceControlsDisabled = !editable || saving || info.source.kind !== 'sukebei'
  const categoryMenuOpen = categoryOpen && !sourceControlsDisabled
  const selectedCategory = info.source.categories.find(option => option.code === draft.category)
  const selectedCategoryLabel = selectedCategory ? t(selectedCategory.label as DownloaderKey) : draft.category
  const qualityFilterOptions = QUALITY_FILTERS.map(filter => ({
    value: filter,
    label: t(`filter${filter}`),
  }))
  const categoryItems: readonly MenuItem[] = info.source.categories.map(option => ({
    id: option.code,
    label: t(option.label as DownloaderKey),
  }))

  return (
    <section className={css.settingsRoot}>
      <h2 className={css.settingsHeading}>{t('settings')}</h2>
      {!form.state.writable && <p role="status" className={css.statusBanner}>{t('settingsReadOnly')}</p>}
      <div className={css.settingsFields}>
        <div className={css.field}>
          <span id={`${id}-filter-label`} className={css.fieldLabel}>{t('uploadFilter')}</span>
          <SegmentedControl
            id={`${id}-filter`}
            value={draft.qualityFilter}
            options={qualityFilterOptions}
            onChange={next => { change('qualityFilter', next) }}
            label={t('uploadFilter')}
            disabled={sourceControlsDisabled}
            className={css.segmentedControl}
          />
        </div>
        <div className={css.field}>
          <label id={`${id}-category-label`} htmlFor={`${id}-category`} className={css.fieldLabel}>
            {t('category')}
          </label>
          <Menu
            open={categoryMenuOpen}
            items={categoryItems}
            selectedId={draft.category}
            dense
            onSelect={code => {
              change('category', code)
              setCategoryOpen(false)
            }}
            onClose={() => { setCategoryOpen(false) }}
            className={css.categoryMenu}
            listClassName={css.categoryMenuList}
            anchor={
              <Button
                id={`${id}-category`}
                variant="outline"
                size="sm"
                disabled={sourceControlsDisabled}
                aria-haspopup="menu"
                aria-expanded={categoryMenuOpen}
                aria-labelledby={`${id}-category-label ${id}-category`}
                className={css.categoryTrigger}
                onClick={() => { setCategoryOpen(open => !open) }}
                onKeyDown={event => {
                  if (!categoryMenuOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                    event.preventDefault()
                    setCategoryOpen(true)
                  }
                }}
              >
                <span className={css.categoryTriggerText}>{selectedCategoryLabel}</span>
                <span aria-hidden="true" className={css.categoryChevron}>▾</span>
              </Button>
            }
          />
        </div>
        {info.source.kind !== 'sukebei' && <p role="status" className={css.fieldHint}>{t('sourceUnsupported')}</p>}
        <div className={css.field}>
          <label htmlFor={`${id}-endpoint`} className={css.fieldLabel}>{t('endpoint')}</label>
          <Input
            id={`${id}-endpoint`}
            type="text"
            value={draft.endpoint}
            disabled={!editable || saving || testing}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!valid}
            aria-describedby={`${id}-hint${valid ? '' : ` ${id}-invalid`}`}
            className={cx(css.endpointInput, !valid && css.inputInvalid)}
            onChange={event => { change('endpoint', event.target.value) }}
          />
          <p id={`${id}-hint`} className={css.fieldHint}>{t('endpointHelp')}</p>
          {!valid && <p id={`${id}-invalid`} role="alert" className={css.fieldError}>{t('invalidEndpoint')}</p>}
        </div>
      </div>
      <div className={css.settingsActions}>
        <Button variant="outline" size="sm" disabled={testing || !valid} onClick={() => { void test() }}>
          {t(testing ? 'testing' : 'testConnection')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={!editable || saving || touched.current.size === 0 || !valid}
          onClick={() => { void save() }}
        >
          {t(saving ? 'saving' : 'save')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={saving || testing}
          onClick={() => {
            touched.current.clear()
            setDraft(readDraft(form.state.value, info))
            setCategoryOpen(false)
            setMessage(undefined)
            setTestMessage(undefined)
          }}
        >
          {t('cancel')}
        </Button>
      </div>
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={cx(css.statusBanner, message.error ? css.statusError : css.statusSuccess)}>
          {message.text}
        </p>
      )}
      {testMessage && (
        <p role={testMessage.error ? 'alert' : 'status'} className={cx(css.statusBanner, testMessage.error ? css.statusError : css.statusSuccess)}>
          {testMessage.text}
        </p>
      )}
    </section>
  )
}
