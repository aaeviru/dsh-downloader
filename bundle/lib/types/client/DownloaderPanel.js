import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Input, MenuSurface, cx } from "./ui/primitives.js";
import css from './ui/styles.module.css';
/** Render a publication instant as a Japan-time calendar date. */
function formatPublished(publishedAt) {
    if (publishedAt === null)
        return '—';
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(new Date(publishedAt));
    const value = (type) => parts.find(part => part.type === type)?.value ?? '';
    return `${value('year')}年${value('month')}月${value('day')}日`;
}
/** Read one sortable value; missing values always sort last. */
function sortValue(candidate, key) {
    if (key === 'title')
        return candidate.title;
    if (key === 'size')
        return candidate.sizeBytes ?? -1;
    if (key === 'published')
        return candidate.publishedAt === null ? Number.NEGATIVE_INFINITY : Date.parse(candidate.publishedAt);
    return candidate[key] ?? -1;
}
/** Order candidates by the selected column. */
function order(candidates, sort) {
    const direction = sort.descending ? -1 : 1;
    return [...candidates].sort((left, right) => {
        const a = sortValue(left, sort.key);
        const b = sortValue(right, sort.key);
        if (typeof a === 'string' || typeof b === 'string')
            return direction * String(a).localeCompare(String(b));
        return direction * (a - b);
    });
}
/** Translate every host submission outcome. */
function outcome(result, t) {
    if ('gid' in result)
        return t('submitted').replace('{gid}', result.gid);
    if ('alreadySubmitted' in result)
        return t('alreadySubmitted').replace('{gid}', result.alreadySubmitted);
    if ('alreadySubmitting' in result)
        return t('alreadySubmitting');
    return t('unsubmittable');
}
/** A candidate owns its pending state and visible submission outcome. */
function CandidateRow({ candidate, t, download, gid, selected, select, refreshSubmissions }) {
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState('');
    const published = formatPublished(candidate.publishedAt);
    async function submit(resubmit = false) {
        setPending(true);
        try {
            const result = await (resubmit ? download.resubmit(candidate.id) : download.add(candidate.id));
            setMessage(result.ok ? outcome(result.value, t) : t('submitError'));
            if (result.ok && ('gid' in result.value || 'alreadySubmitted' in result.value)) {
                await refreshSubmissions();
                setMessage('');
            }
        }
        catch {
            setMessage(t('submitError'));
        }
        finally {
            setPending(false);
        }
    }
    function activate() {
        if (pending)
            return;
        select();
        if (gid === undefined && candidate.submittable)
            void submit();
    }
    return (_jsxs("li", { "data-submitted": gid !== undefined, className: cx(css.candidateItem, gid !== undefined && css.candidateSubmitted), children: [_jsxs("div", { onClick: activate, className: cx(css.candidateRow, !candidate.submittable && css.candidateRowDisabled), children: [_jsxs("span", { className: css.candidateTitleCell, children: [_jsx("button", { type: "button", disabled: pending || (gid === undefined && !candidate.submittable), className: css.candidateTitleButton, children: _jsx("span", { children: candidate.title }) }), selected && gid !== undefined && (_jsx(Button, { variant: "outline", size: "sm", "aria-label": t('resubmit'), disabled: pending || !candidate.submittable, onClick: event => { event.stopPropagation(); void submit(true); }, children: _jsx("span", { "aria-hidden": "true", children: "\u21BB" }) }))] }), _jsx("span", { className: css.candidateMeta, children: candidate.sizeBytes === null
                            ? t('unknownSize')
                            : new Intl.NumberFormat(undefined, { style: 'unit', unit: 'byte' }).format(candidate.sizeBytes) }), _jsx("span", { className: css.candidateMeta, children: published }), _jsx("span", { className: css.candidateCount, children: candidate.seeders ?? '—' }), _jsx("span", { className: css.candidateCount, children: candidate.downloads ?? '—' })] }), gid !== undefined && _jsx("p", { role: "status", className: css.candidateNote, children: t('submitted').replace('{gid}', gid) }), !candidate.submittable && _jsx("p", { className: css.candidateNote, children: t('unsubmittable') }), message !== '' && _jsx("p", { role: "status", className: css.candidateNote, children: message })] }));
}
/** Render loading, empty, candidate and recoverable error states. */
export function DownloaderPanel({ t, download }) {
    const [state, setState] = useState({ kind: 'loading' });
    const [sort, setSort] = useState({ key: 'published', descending: true });
    const [keyword, setKeyword] = useState('');
    const [preferences, setPreferences] = useState({ history: [], favorites: [] });
    const [preferencesError, setPreferencesError] = useState(false);
    const [preferencesPending, setPreferencesPending] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const preferenceArea = useRef(null);
    const preferenceButton = useRef(null);
    const changePreferences = useCallback(async (operation) => {
        setPreferencesPending(true);
        try {
            const result = await operation();
            if (!result.ok)
                throw result.error;
            setPreferences(result.value);
            setPreferencesError(false);
        }
        catch {
            setPreferencesError(true);
        }
        finally {
            setPreferencesPending(false);
        }
    }, []);
    useEffect(() => { void changePreferences(() => download.preferences()); }, [download, changePreferences]);
    useEffect(() => {
        if (!expanded)
            return;
        const outside = (event) => {
            if (event.target instanceof Node && !preferenceArea.current?.contains(event.target))
                setExpanded(false);
        };
        document.addEventListener('pointerdown', outside);
        return () => { document.removeEventListener('pointerdown', outside); };
    }, [expanded]);
    const lastExecutedKeyword = useRef(undefined);
    const [candidates, setCandidates] = useState([]);
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState();
    const [submittedGids, setSubmittedGids] = useState(new Map());
    const submittedKeys = new Set(submittedGids.keys());
    const refreshSubmissions = useCallback(async () => {
        const result = await download.submissions();
        if (!result.ok)
            throw result.error;
        setSubmittedGids(new Map(result.value.map(record => [record.key, record.gid])));
    }, [download]);
    const pageSize = 20;
    const load = useCallback(async (refresh) => {
        setState({ kind: 'loading' });
        try {
            await refreshSubmissions();
            const executedKeyword = lastExecutedKeyword.current;
            if (refresh && executedKeyword === undefined) {
                const result = await download.refresh();
                if (!result.ok) {
                    setState({ kind: 'error' });
                    return;
                }
                setCandidates(result.value.candidates);
                setState({ kind: 'ready' });
            }
            else {
                const result = refresh && executedKeyword !== undefined
                    ? await download.search(executedKeyword)
                    : await download.list();
                if (result.ok) {
                    setCandidates(result.value);
                    setState({ kind: 'ready' });
                }
                else {
                    setState({ kind: 'error' });
                }
            }
            setPage(1);
        }
        catch {
            setState({ kind: 'error' });
        }
    }, [download, refreshSubmissions]);
    useEffect(() => { void load(false); }, [load]);
    const runSearch = useCallback(async () => {
        const executed = keyword.trim();
        if (!executed || state.kind === 'loading')
            return;
        setState({ kind: 'loading' });
        setPage(1);
        lastExecutedKeyword.current = executed;
        try {
            await refreshSubmissions();
            const result = await download.search(executed);
            if (result.ok) {
                setCandidates(result.value);
                await changePreferences(() => download.recordSearch(executed));
            }
            setState(result.ok ? { kind: 'ready' } : { kind: 'error' });
        }
        catch {
            setState({ kind: 'error' });
        }
    }, [download, keyword, refreshSubmissions, changePreferences, state.kind]);
    const ordered = order(candidates, sort);
    const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize));
    const visible = ordered.slice((page - 1) * pageSize, page * pageSize);
    const trimmedKeyword = keyword.trim();
    const keywordFavorited = preferences.favorites.includes(trimmedKeyword);
    return (_jsxs("section", { className: css.panelRoot, children: [_jsxs("header", { className: css.panelHeader, children: [_jsx("h1", { className: css.panelTitle, children: t('panel') }), _jsx("p", { className: css.panelDescription, children: t('description') })] }), _jsxs("div", { ref: preferenceArea, className: css.preferenceArea, onKeyDown: event => {
                    if (event.key === 'Escape') {
                        setExpanded(false);
                        preferenceButton.current?.focus();
                    }
                }, children: [_jsxs("div", { className: css.toolbar, children: [_jsx(Input, { "aria-label": t('search'), value: keyword, placeholder: t('search'), className: cx(css.searchInput), onChange: event => { setKeyword(event.target.value); }, onKeyDown: event => {
                                    if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                                        void runSearch();
                                } }), _jsx(Button, { variant: "primary", size: "sm", disabled: state.kind === 'loading', onClick: () => { void runSearch(); }, children: t('search') }), _jsx(Button, { variant: "outline", size: "sm", disabled: state.kind === 'loading', onClick: () => { void load(true); }, children: t('refresh') }), _jsx(Button, { ref: preferenceButton, variant: "outline", size: "sm", "aria-expanded": expanded, onClick: () => { setExpanded(value => !value); }, children: t('savedSearches') }), _jsx(Button, { variant: "outline", size: "sm", disabled: !trimmedKeyword || preferencesPending, "aria-pressed": keywordFavorited, onClick: () => { void changePreferences(() => download.toggleFavorite(trimmedKeyword)); }, children: t(keywordFavorited ? 'unfavorite' : 'favorite') })] }), expanded && (_jsxs(MenuSurface, { className: css.savedSearchesMenu, children: [['favorites', 'history'].map(group => (_jsxs("section", { "aria-label": t(group === 'history' ? 'recent' : 'favorites'), className: css.savedSection, children: [_jsx("h2", { className: css.savedSectionTitle, children: t(group === 'history' ? 'recent' : 'favorites') }), preferences[group].map(item => (_jsxs("div", { className: css.savedItemRow, children: [_jsx(Button, { variant: "ghost", size: "sm", className: css.savedItemButton, onClick: () => { setKeyword(item); setExpanded(false); }, children: item }), _jsx(Button, { variant: "outline", size: "sm", disabled: preferencesPending, "aria-label": `${t(preferences.favorites.includes(item) ? 'unfavorite' : 'favorite')} ${item}`, onClick: () => { void changePreferences(() => download.toggleFavorite(item)); }, children: t(preferences.favorites.includes(item) ? 'unfavorite' : 'favorite') }), group === 'history' && (_jsx(Button, { variant: "outline", size: "sm", disabled: preferencesPending, "aria-label": `${t('deleteSearch')} ${item}`, onClick: () => { void changePreferences(() => download.deleteSearch(item)); }, children: t('deleteSearch') }))] }, item)))] }, group))), preferences.history.length === 0 && preferences.favorites.length === 0 && (_jsx("p", { className: css.emptyHint, children: t('noSavedSearches') })), _jsx("div", { className: css.savedFooter, children: _jsx(Button, { variant: "outline", size: "sm", disabled: preferencesPending || preferences.history.length === 0, onClick: () => { void changePreferences(() => download.clearHistory()); }, children: t('clearHistory') }) })] }))] }), preferencesError && (_jsxs("div", { role: "alert", className: cx(css.statusBanner, css.statusError, css.row), children: [_jsx("span", { children: t('preferencesError') }), _jsx(Button, { variant: "outline", size: "sm", disabled: preferencesPending, onClick: () => { void changePreferences(() => download.preferences()); }, children: t('retry') })] })), state.kind === 'loading' && _jsx("p", { role: "status", className: css.statusBanner, children: t('loading') }), state.kind === 'error' && (_jsxs("div", { role: "alert", className: cx(css.statusBanner, css.statusError, css.row), children: [_jsx("p", { className: css.statusMessage, children: t('error') }), _jsx(Button, { variant: "outline", size: "sm", onClick: () => { void load(true); }, children: t('retry') })] })), (state.kind === 'ready' || candidates.length > 0) && (candidates.length === 0 ? (_jsx("p", { className: css.emptyHint, children: t('empty') })) : (_jsxs("div", { className: css.candidateTable, children: [_jsx("div", { className: css.candidateHeader, children: ['title', 'size', 'published', 'seeders', 'downloads'].map(key => (_jsxs("button", { type: "button", "aria-pressed": sort.key === key, onClick: () => { setSort(current => ({ key, descending: current.key === key ? !current.descending : true })); }, className: cx(css.sortButton, sort.key === key && css.sortButtonActive), children: [t(key), sort.key === key ? (sort.descending ? ' ↓' : ' ↑') : ''] }, key))) }), _jsx("ul", { className: css.candidateList, children: visible.map(candidate => (_jsx(CandidateRow, { candidate: candidate, t: t, download: download, gid: submittedKeys.has(candidate.dedupeKey) ? submittedGids.get(candidate.dedupeKey) : undefined, selected: selectedId === candidate.id, select: () => { setSelectedId(candidate.id); }, refreshSubmissions: refreshSubmissions }, candidate.id))) }), _jsxs("div", { className: css.pagination, children: [_jsx(Button, { variant: "outline", size: "sm", disabled: page <= 1, onClick: () => { setPage(value => Math.max(1, value - 1)); }, children: "\u2039" }), _jsxs("span", { "aria-live": "polite", className: css.pageIndicator, children: [page, " / ", pageCount] }), _jsx(Button, { variant: "outline", size: "sm", disabled: page >= pageCount, onClick: () => { setPage(value => Math.min(pageCount, value + 1)); }, children: "\u203A" })] })] })))] }));
}
//# sourceMappingURL=DownloaderPanel.js.map