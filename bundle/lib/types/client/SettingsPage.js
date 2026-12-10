import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { QUALITY_FILTERS } from "../catalog.js";
import { Button, Input, Menu, SegmentedControl, cx } from "./ui/primitives.js";
import css from './ui/styles.module.css';
/** Prefer accepted fields, falling back to the resolved legacy feed settings. */
function readDraft(value, info) {
    const field = (key) => typeof value?.[key] === 'string' ? value[key] : info.effective[key];
    return { endpoint: field('endpoint'), qualityFilter: field('qualityFilter'), category: field('category') };
}
/** Configuration contributed only to the downloader's row on the Plugins page. */
export function SettingsPage({ view, form, t, download }) {
    const id = useId();
    const [info, setInfo] = useState();
    const [loadError, setLoadError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [draft, setDraft] = useState({ endpoint: '', qualityFilter: '0', category: '0_0' });
    const touched = useRef(new Set());
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [categoryOpen, setCategoryOpen] = useState(false);
    const [message, setMessage] = useState();
    const [testMessage, setTestMessage] = useState();
    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const result = await download.settingsInfo();
            if (!result.ok)
                throw result.error;
            setInfo(result.value);
        }
        catch {
            setLoadError(true);
        }
        finally {
            setLoading(false);
        }
    }, [download]);
    useEffect(() => { void load(); }, [load]);
    useEffect(() => {
        if (info && touched.current.size === 0)
            setDraft(readDraft(form?.state.value, info));
    }, [form?.state.value, info]);
    const valid = /^https?:\/\/[^@/?#\s]+(?:\/[^\s]*)?$/.test(draft.endpoint);
    const editable = form?.state.status === 'ready' && form.state.writable;
    function change(field, value) {
        touched.current.add(field);
        setDraft(previous => ({ ...previous, [field]: value }));
        setMessage(undefined);
        setTestMessage(undefined);
    }
    async function save() {
        if (!form || !editable || saving || !valid || touched.current.size === 0)
            return;
        const ops = [...touched.current].map(field => ({ op: 'set', path: [field], value: draft[field] }));
        setSaving(true);
        try {
            if (await form.mutate(ops, form.state.revision)) {
                touched.current.clear();
                setMessage({ text: t('saved'), error: false });
                await load();
            }
            else
                setMessage({ text: t('saveFailed'), error: true });
        }
        catch {
            setMessage({ text: t('saveFailed'), error: true });
        }
        finally {
            setSaving(false);
        }
    }
    async function test() {
        if (testing || !valid)
            return;
        setTesting(true);
        setTestMessage(undefined);
        try {
            const result = await download.testConnection(draft.endpoint);
            if (!result.ok)
                throw result.error;
            const value = result.value;
            const reasons = {
                invalid: 'invalidEndpoint',
                auth: 'testAuth',
                timeout: 'testTimeout',
                unreachable: 'testUnreachable',
                protocol: 'testProtocol',
            };
            setTestMessage({
                text: value.ok ? t('testSucceeded').replace('{version}', value.version) : t(reasons[value.reason]),
                error: !value.ok,
            });
        }
        catch {
            setTestMessage({ text: t('testUnreachable'), error: true });
        }
        finally {
            setTesting(false);
        }
    }
    if (view === 'summary') {
        if (!info || loading || loadError)
            return null;
        const current = readDraft(form?.state.value, info);
        let host = current.endpoint;
        try {
            host = new URL(current.endpoint).host;
        }
        catch { /* Show the supplied endpoint if malformed. */ }
        const category = info.source.categories.find(option => option.code === current.category);
        return _jsxs("span", { children: [host, " \u00B7 ", t(`filter${current.qualityFilter}`), " \u00B7 ", category ? t(category.label) : current.category] });
    }
    if (!form || form.state.status === 'unavailable') {
        return _jsx("p", { role: "status", className: css.statusBanner, children: t('settingsUnavailable') });
    }
    if (form.state.status === 'loading' || (!info && loading)) {
        return _jsx("p", { role: "status", className: css.statusBanner, children: t('settingsLoading') });
    }
    if (!info || loadError) {
        return (_jsxs("div", { role: "alert", className: cx(css.statusBanner, css.statusError, css.row), children: [_jsx("span", { children: t('settingsUnavailable') }), _jsx(Button, { variant: "outline", size: "sm", disabled: loading, onClick: () => { void load(); }, children: t('retry') })] }));
    }
    const sourceControlsDisabled = !editable || saving || info.source.kind !== 'sukebei';
    const categoryMenuOpen = categoryOpen && !sourceControlsDisabled;
    const selectedCategory = info.source.categories.find(option => option.code === draft.category);
    const selectedCategoryLabel = selectedCategory ? t(selectedCategory.label) : draft.category;
    const qualityFilterOptions = QUALITY_FILTERS.map(filter => ({
        value: filter,
        label: t(`filter${filter}`),
    }));
    const categoryItems = info.source.categories.map(option => ({
        id: option.code,
        label: t(option.label),
    }));
    return (_jsxs("section", { className: css.settingsRoot, children: [_jsx("h2", { className: css.settingsHeading, children: t('settings') }), !form.state.writable && _jsx("p", { role: "status", className: css.statusBanner, children: t('settingsReadOnly') }), _jsxs("div", { className: css.settingsFields, children: [_jsxs("div", { className: css.field, children: [_jsx("span", { id: `${id}-filter-label`, className: css.fieldLabel, children: t('uploadFilter') }), _jsx(SegmentedControl, { id: `${id}-filter`, value: draft.qualityFilter, options: qualityFilterOptions, onChange: next => { change('qualityFilter', next); }, label: t('uploadFilter'), disabled: sourceControlsDisabled, className: css.segmentedControl })] }), _jsxs("div", { className: css.field, children: [_jsx("label", { id: `${id}-category-label`, htmlFor: `${id}-category`, className: css.fieldLabel, children: t('category') }), _jsx(Menu, { open: categoryMenuOpen, items: categoryItems, selectedId: draft.category, dense: true, onSelect: code => {
                                    change('category', code);
                                    setCategoryOpen(false);
                                }, onClose: () => { setCategoryOpen(false); }, className: css.categoryMenu, listClassName: css.categoryMenuList, anchor: _jsxs(Button, { id: `${id}-category`, variant: "outline", size: "sm", disabled: sourceControlsDisabled, "aria-haspopup": "menu", "aria-expanded": categoryMenuOpen, "aria-labelledby": `${id}-category-label ${id}-category`, className: css.categoryTrigger, onClick: () => { setCategoryOpen(open => !open); }, onKeyDown: event => {
                                        if (!categoryMenuOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                                            event.preventDefault();
                                            setCategoryOpen(true);
                                        }
                                    }, children: [_jsx("span", { className: css.categoryTriggerText, children: selectedCategoryLabel }), _jsx("span", { "aria-hidden": "true", className: css.categoryChevron, children: "\u25BE" })] }) })] }), info.source.kind !== 'sukebei' && _jsx("p", { role: "status", className: css.fieldHint, children: t('sourceUnsupported') }), _jsxs("div", { className: css.field, children: [_jsx("label", { htmlFor: `${id}-endpoint`, className: css.fieldLabel, children: t('endpoint') }), _jsx(Input, { id: `${id}-endpoint`, type: "text", value: draft.endpoint, disabled: !editable || saving || testing, autoCorrect: "off", autoCapitalize: "none", spellCheck: false, "aria-invalid": !valid, "aria-describedby": `${id}-hint${valid ? '' : ` ${id}-invalid`}`, className: cx(css.endpointInput, !valid && css.inputInvalid), onChange: event => { change('endpoint', event.target.value); } }), _jsx("p", { id: `${id}-hint`, className: css.fieldHint, children: t('endpointHelp') }), !valid && _jsx("p", { id: `${id}-invalid`, role: "alert", className: css.fieldError, children: t('invalidEndpoint') })] })] }), _jsxs("div", { className: css.settingsActions, children: [_jsx(Button, { variant: "outline", size: "sm", disabled: testing || !valid, onClick: () => { void test(); }, children: t(testing ? 'testing' : 'testConnection') }), _jsx(Button, { variant: "primary", size: "sm", disabled: !editable || saving || touched.current.size === 0 || !valid, onClick: () => { void save(); }, children: t(saving ? 'saving' : 'save') }), _jsx(Button, { variant: "outline", size: "sm", disabled: saving || testing, onClick: () => {
                            touched.current.clear();
                            setDraft(readDraft(form.state.value, info));
                            setCategoryOpen(false);
                            setMessage(undefined);
                            setTestMessage(undefined);
                        }, children: t('cancel') })] }), message && (_jsx("p", { role: message.error ? 'alert' : 'status', className: cx(css.statusBanner, message.error ? css.statusError : css.statusSuccess), children: message.text })), testMessage && (_jsx("p", { role: testMessage.error ? 'alert' : 'status', className: cx(css.statusBanner, testMessage.error ? css.statusError : css.statusSuccess), children: testMessage.text }))] }));
}
//# sourceMappingURL=SettingsPage.js.map