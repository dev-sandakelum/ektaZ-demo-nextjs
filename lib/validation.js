// Field validation rules — ported from js/utils/forms.js.
// The React Field component renders its own errors; these are the same rules.

const RULES = {
    required: (v) => String(v).trim() !== '' || 'This field is required',
    email: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address',
    phone: (v) => !v || /^[+()\-.\s\d]{7,20}$/.test(v) || 'Enter a valid phone number',
    number: (v) => v === '' || !isNaN(parseFloat(v)) || 'Enter a valid number',
    positive: (v) => v === '' || parseFloat(v) > 0 || 'Must be greater than zero',
    date: (v) => !v || !isNaN(new Date(v).getTime()) || 'Enter a valid date',
};

/**
 * Validate a values object against a field spec map:
 *   { name: { required, type, min } }
 * Returns { valid, errors: { name: message } }.
 */
export function validateFields(values, specs) {
    const errors = {};
    let valid = true;
    for (const [name, spec] of Object.entries(specs || {})) {
        const value = values[name];
        const checks = [];
        if (spec.required) checks.push(RULES.required);
        if (spec.type === 'email') checks.push(RULES.email);
        if (spec.type === 'tel') checks.push(RULES.phone);
        if (spec.type === 'number') {
            checks.push(RULES.number);
            if (spec.min !== undefined && spec.min > 0 && value !== '' && value !== undefined) checks.push(RULES.positive);
        }
        if (spec.type === 'date') checks.push(RULES.date);
        for (const check of checks) {
            const result = check(value);
            if (result !== true) { errors[name] = result; valid = false; break; }
        }
    }
    return { valid, errors };
}
