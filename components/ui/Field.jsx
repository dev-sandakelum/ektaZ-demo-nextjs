'use client';

// Field — React port of FormUtils.field(). Renders one labelled form control
// inside modal forms, using the original .form-field markup and classes.
//
// Controlled: pass value + onChange. Uncontrolled: pass defaultValue and
// collect on change (the modal-form pattern used across the views).

import { useId } from 'react';

export function Field({ name, label, type = 'text', value, defaultValue, required = false,
    placeholder = '', options = [], hint = '', rows = 3, min, max, step, half = false,
    checked, onChange, error, children, labelNode }) {

    const id = useId();
    const req = required ? ' *' : '';
    const cls = `form-field${half ? ' half' : ''}`;
    const controlled = value !== undefined;

    let control;
    if (type === 'select') {
        control = (
            <select
                name={name} id={id}
                {...(controlled ? { value } : { defaultValue })}
                onChange={onChange} data-required={required || undefined}
            >
                <option value="">Select…</option>
                {options.map((o) => {
                    const v = o?.value ?? o;
                    const l = o?.label ?? o;
                    return <option key={String(v)} value={v}>{l}</option>;
                })}
            </select>
        );
    } else if (type === 'textarea') {
        control = (
            <textarea
                name={name} id={id} rows={rows} placeholder={placeholder}
                {...(controlled ? { value } : { defaultValue })}
                onChange={onChange} data-required={required || undefined}
            />
        );
    } else if (type === 'checkbox') {
        return (
            <label className={`${cls} form-check`}>
                <input type="checkbox" name={name} id={id} checked={checked} onChange={onChange} />
                <span>{label}</span>
            </label>
        );
    } else if (type === 'range') {
        control = (
            <input
                type="range" name={name} id={id} min={min ?? 0} max={max ?? 100} step={step ?? 5}
                {...(controlled ? { value } : { defaultValue })}
                onChange={onChange}
            />
        );
    } else if (type === 'custom') {
        control = children;
    } else {
        control = (
            <input
                type={type} name={name} id={id} placeholder={placeholder} min={min} max={max} step={step}
                {...(controlled ? { value } : { defaultValue })}
                onChange={onChange} data-required={required || undefined}
            />
        );
    }

    return (
        <div className={cls}>
            <label htmlFor={id}>
                {labelNode ?? <>{label}{req ? <span className="req" aria-hidden="true">{req}</span> : null}</>}
            </label>
            {control}
            {hint ? <p className="form-hint">{hint}</p> : null}
            {error ? <p className="form-error show" data-error-for={name}>{error}</p> : <p className="form-error" data-error-for={name} />}
        </div>
    );
}

/** Collect helper for the closure-values modal form pattern. */
export function collector(init) {
    const values = { ...init };
    return {
        values,
        set: (name, v) => { values[name] = v; },
        bind: (name) => ({
            defaultValue: init[name],
            onChange: (e) => { values[name] = e.target.value; },
        }),
    };
}

/**
 * useModalForm — controlled form state + validation for modal forms.
 * fields: { name: { label, required, type, min } }
 */
export function useModalForm(initial, fieldSpecs) {
    const [values, setValues] = useStateShim(initial);
    const [errors, setErrors] = useStateShim({});
    return {
        values, errors,
        set: (name, v) => setValues((s) => ({ ...s, [name]: v })),
        setAll: (v) => setValues(v),
        validate: () => {
            const next = {};
            let valid = true;
            for (const [name, spec] of Object.entries(fieldSpecs || {})) {
                const v = values[name];
                const fail = (msg) => { next[name] = msg; valid = false; };
                if (spec.required && String(v ?? '').trim() === '') { fail('This field is required'); continue; }
                if (spec.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { fail('Enter a valid email address'); continue; }
                if (spec.type === 'tel' && v && !/^[+()\-.\s\d]{7,20}$/.test(v)) { fail('Enter a valid phone number'); continue; }
                if (spec.type === 'number' && v !== '' && v !== undefined && isNaN(parseFloat(v))) { fail('Enter a valid number'); continue; }
                if (spec.type === 'number' && spec.min > 0 && v !== '' && v !== undefined && !(parseFloat(v) > 0)) { fail('Must be greater than zero'); continue; }
                if (spec.type === 'date' && v && isNaN(new Date(v).getTime())) { fail('Enter a valid date'); continue; }
            }
            setErrors(next);
            return valid;
        },
        errorFor: (name) => errors[name],
    };
}

// tiny local wrapper so this file can stay import-light
import { useState as useStateShim } from 'react';
