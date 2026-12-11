import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { QUALITY_FILTERS } from "../catalog.js";
import { Button, Input, MenuSurface, cx } from "./ui/primitives.js";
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
    const categoryAreaRef = useRef(null);
    const categoryTriggerRef = useRef(null);
    const categoryListRef = useRef(null);
    const pendingFocusIndex = useRef(null);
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
    const sourceControlsDisabled = !editable || saving || info?.source.kind !== 'sukebei';
    const categoryMenuOpen = categoryOpen && !sourceControlsDisabled;
    useEffect(() => {
        if (!categoryMenuOpen)
            return;
        const onPointerDown = (event) => {
            if (event.target instanceof Node && !categoryAreaRef.current?.contains(event.target)) {
                setCategoryOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => { document.removeEventListener('pointerdown', onPointerDown); };
    }, [categoryMenuOpen]);
    useEffect(() => {
        if (!categoryMenuOpen || pendingFocusIndex.current === null)
            return;
        const targetIndex = pendingFocusIndex.current;
        pendingFocusIndex.current = null;
        const options = categoryListRef.current?.querySelectorAll('[role="option"]');
        options?.[targetIndex]?.focus();
    }, [categoryMenuOpen]);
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
    const categories = info.source.categories;
    const selectedCategoryIndex = Math.max(0, categories.findIndex(option => option.code === draft.category));
    const selectedCategory = categories.find(option => option.code === draft.category);
    const selectedCategoryLabel = selectedCategory ? t(selectedCategory.label) : draft.category;
    const listboxId = `${id}-category-listbox`;
    function openCategoryAt(index) {
        pendingFocusIndex.current = Math.max(0, Math.min(index, categories.length - 1));
        setCategoryOpen(true);
    }
    function selectCategory(code) {
        change('category', code);
        setCategoryOpen(false);
        categoryTriggerRef.current?.focus();
    }
    function onCategoryTriggerKeyDown(event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!categoryMenuOpen)
                openCategoryAt(selectedCategoryIndex);
            else
                categoryListRef.current?.querySelectorAll('[role="option"]')[selectedCategoryIndex]?.focus();
        }
        else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (!categoryMenuOpen)
                openCategoryAt(selectedCategoryIndex);
            else
                categoryListRef.current?.querySelectorAll('[role="option"]')[selectedCategoryIndex]?.focus();
        }
        else if (event.key === 'Escape' && categoryMenuOpen) {
            event.preventDefault();
            setCategoryOpen(false);
        }
        else if (event.key === 'Tab' && categoryMenuOpen) {
            setCategoryOpen(false);
        }
    }
    function onCategoryOptionKeyDown(event, index, code) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            const next = (index + 1) % categories.length;
            categoryListRef.current?.querySelectorAll('[role="option"]')[next]?.focus();
        }
        else if (event.key === 'ArrowUp') {
            event.preventDefault();
            const prev = (index - 1 + categories.length) % categories.length;
            categoryListRef.current?.querySelectorAll('[role="option"]')[prev]?.focus();
        }
        else if (event.key === 'Home') {
            event.preventDefault();
            categoryListRef.current?.querySelectorAll('[role="option"]')[0]?.focus();
        }
        else if (event.key === 'End') {
            event.preventDefault();
            categoryListRef.current?.querySelectorAll('[role="option"]')[categories.length - 1]?.focus();
        }
        else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selectCategory(code);
        }
        else if (event.key === 'Escape') {
            event.preventDefault();
            setCategoryOpen(false);
            categoryTriggerRef.current?.focus();
        }
        else if (event.key === 'Tab') {
            // Tab leaves the picker without committing the focused option.
            setCategoryOpen(false);
        }
    }
    return (_jsxs("section", { className: css.settingsRoot, children: [_jsx("h2", { className: css.settingsHeading, children: t('settings') }), !form.state.writable && _jsx("p", { role: "status", className: css.statusBanner, children: t('settingsReadOnly') }), _jsxs("div", { className: css.settingsFields, children: [_jsxs("fieldset", { className: css.radioFieldset, disabled: sourceControlsDisabled, children: [_jsx("legend", { className: css.fieldLabel, children: t('uploadFilter') }), _jsx("div", { className: css.radioGroup, children: QUALITY_FILTERS.map(filter => {
                                    const checked = draft.qualityFilter === filter;
                                    const radioId = `${id}-filter-${filter}`;
                                    return (_jsxs("label", { htmlFor: radioId, className: cx(css.radioOption, checked && css.radioOptionChecked, sourceControlsDisabled && css.radioOptionDisabled), children: [_jsx("input", { id: radioId, type: "radio", name: `${id}-filter`, value: filter, checked: checked, disabled: sourceControlsDisabled, className: css.visuallyHidden, onChange: () => { change('qualityFilter', filter); } }), _jsx("span", { children: t(`filter${filter}`) })] }, filter));
                                }) })] }), _jsxs("div", { ref: categoryAreaRef, className: cx(css.field, css.categoryField), children: [_jsx("label", { id: `${id}-category-label`, htmlFor: `${id}-category`, className: css.fieldLabel, children: t('category') }), _jsxs(Button, { ref: categoryTriggerRef, id: `${id}-category`, variant: "outline", size: "sm", disabled: sourceControlsDisabled, "aria-haspopup": "listbox", "aria-expanded": categoryMenuOpen, "aria-controls": categoryMenuOpen ? listboxId : undefined, "aria-labelledby": `${id}-category-label ${id}-category`, className: css.categoryTrigger, onClick: () => {
                                    if (categoryMenuOpen)
                                        setCategoryOpen(false);
                                    else
                                        openCategoryAt(selectedCategoryIndex);
                                }, onKeyDown: onCategoryTriggerKeyDown, children: [_jsx("span", { className: css.categoryTriggerText, children: selectedCategoryLabel }), _jsx("span", { "aria-hidden": "true", className: css.categoryChevron, children: "\u25BE" })] }), categoryMenuOpen && (_jsx(MenuSurface, { ref: categoryListRef, id: listboxId, role: "listbox", "aria-labelledby": `${id}-category-label`, className: css.categoryListbox, children: categories.map((option, index) => {
                                    const selected = option.code === draft.category;
                                    return (_jsxs("button", { type: "button", role: "option", "aria-selected": selected, className: cx(css.categoryOption, selected && css.categoryOptionSelected), onClick: () => { selectCategory(option.code); }, onKeyDown: event => { onCategoryOptionKeyDown(event, index, option.code); }, children: [_jsx("span", { className: css.categoryOptionLabel, children: t(option.label) }), selected && _jsx("span", { "aria-hidden": "true", className: css.categoryCheck, children: "\u2713" })] }, option.code));
                                }) }))] }), info.source.kind !== 'sukebei' && _jsx("p", { role: "status", className: css.fieldHint, children: t('sourceUnsupported') }), _jsxs("div", { className: css.field, children: [_jsx("label", { htmlFor: `${id}-endpoint`, className: css.fieldLabel, children: t('endpoint') }), _jsx(Input, { id: `${id}-endpoint`, type: "text", value: draft.endpoint, disabled: !editable || saving || testing, autoCorrect: "off", autoCapitalize: "none", spellCheck: false, "aria-invalid": !valid, "aria-describedby": `${id}-hint${valid ? '' : ` ${id}-invalid`}`, className: cx(css.endpointInput, !valid && css.inputInvalid), onChange: event => { change('endpoint', event.target.value); } }), _jsx("p", { id: `${id}-hint`, className: css.fieldHint, children: t('endpointHelp') }), !valid && _jsx("p", { id: `${id}-invalid`, role: "alert", className: css.fieldError, children: t('invalidEndpoint') })] })] }), _jsxs("div", { className: css.settingsActions, children: [_jsx(Button, { variant: "outline", size: "sm", disabled: testing || !valid, onClick: () => { void test(); }, children: t(testing ? 'testing' : 'testConnection') }), _jsx(Button, { variant: "primary", size: "sm", disabled: !editable || saving || touched.current.size === 0 || !valid, onClick: () => { void save(); }, children: t(saving ? 'saving' : 'save') }), _jsx(Button, { variant: "outline", size: "sm", disabled: saving || testing, onClick: () => {
                            touched.current.clear();
                            setDraft(readDraft(form.state.value, info));
                            setCategoryOpen(false);
                            setMessage(undefined);
                            setTestMessage(undefined);
                        }, children: t('cancel') })] }), message && (_jsx("p", { role: message.error ? 'alert' : 'status', className: cx(css.statusBanner, message.error ? css.statusError : css.statusSuccess), children: message.text })), testMessage && (_jsx("p", { role: testMessage.error ? 'alert' : 'status', className: cx(css.statusBanner, testMessage.error ? css.statusError : css.statusSuccess), children: testMessage.text }))] }));
}
//# sourceMappingURL=SettingsPage.js.map