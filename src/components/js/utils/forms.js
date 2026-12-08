// Form utilities — field builders, validation, data in/out, XSS-safe output

const RULES = {
    required: (v) => (String(v).trim() !== '' || 'This field is required'),
    email: (v) => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address'),
    phone: (v) => (!v || /^[+()\-.\s\d]{7,20}$/.test(v) || 'Enter a valid phone number'),
    number: (v) => (v === '' || !isNaN(parseFloat(v)) || 'Enter a valid number'),
    positive: (v) => (v === '' || parseFloat(v) > 0 || 'Must be greater than zero'),
    url: (v) => (!v || /^https?:\/\/.+\..+/.test(v) || 'Enter a valid URL (https://…)'),
    date: (v) => (!v || !isNaN(new Date(v).getTime()) || 'Enter a valid date'),
};

export const FormUtils = {
    /** Field HTML builders — consistent markup for modal forms */
    field({ name, label, type = 'text', value = '', required = false, placeholder = '', options = [], hint = '', rows = 3, min = '', max = '', step = '', half = false, checked = false }) {
        const req = required ? ' data-required' : '';
        const cls = `form-field${half ? ' half' : ''}`;
        let control;
        if (type === 'select') {
            control = `<select name="${name}" id="f-${name}"${req}>
                <option value="">Select…</option>
                ${options.map(o => `<option value="${escAttr(o.value ?? o)}" ${String(o.value ?? o) === String(value) ? 'selected' : ''}>${escHtml(o.label ?? o)}</option>`).join('')}
            </select>`;
        } else if (type === 'textarea') {
            control = `<textarea name="${name}" id="f-${name}" rows="${rows}" placeholder="${escAttr(placeholder)}"${req}>${escHtml(value)}</textarea>`;
        } else if (type === 'checkbox') {
            return `<label class="${cls} form-check">${control = `<input type="checkbox" name="${name}" id="f-${name}" ${checked ? 'checked' : ''}>`}<span>${escHtml(label)}</span></label>`;
        } else {
            const extra = [
                min !== '' ? `min="${min}"` : '',
                max !== '' ? `max="${max}"` : '',
                step !== '' ? `step="${step}"` : '',
            ].join(' ');
            control = `<input type="${type}" name="${name}" id="f-${name}" value="${escAttr(value)}" placeholder="${escAttr(placeholder)}"${req} ${extra}>`;
        }
        return `<div class="${cls}">
            <label for="f-${name}">${escHtml(label)}${required ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>
            ${control}
            ${hint ? `<p class="form-hint">${escHtml(hint)}</p>` : ''}
            <p class="form-error" data-error-for="${name}"></p>
        </div>`;
    },

    /** Validate a form against data-required, data-validate, and type rules */
    validate(form) {
        let firstInvalid = null;
        let valid = true;
        const fields = form.querySelectorAll('input, select, textarea');

        fields.forEach((input) => {
            // Skip non-data inputs and unchecked checkboxes
            if (['submit', 'button', 'reset', 'checkbox', 'radio'].includes(input.type)) return;

            const wrap = input.closest('.form-field');
            const errorEl = form.querySelector(`[data-error-for="${input.name}"]`);
            const value = input.value;
            const checks = [];

            if (input.hasAttribute('data-required')) checks.push(RULES.required);
            if (input.type === 'email') checks.push(RULES.email);
            if (input.type === 'tel') checks.push(RULES.phone);
            if (input.type === 'number') checks.push(RULES.number);
            if (input.type === 'date') checks.push(RULES.date);
            if (input.type === 'url') checks.push(RULES.url);
            if (input.min && input.type === 'number' && value !== '') checks.push(RULES.positive);

            let error = '';
            for (const check of checks) {
                const result = check(value);
                if (result !== true) { error = result; break; }
            }

            if (error) {
                valid = false;
                if (!firstInvalid) firstInvalid = input;
                input.classList.add('invalid');
                if (errorEl) { errorEl.textContent = error; errorEl.classList.add('show'); }
                input.setAttribute('aria-invalid', 'true');
            } else {
                input.classList.remove('invalid');
                if (errorEl) { errorEl.textContent = ''; errorEl.classList.remove('show'); }
                input.removeAttribute('aria-invalid');
            }
        });

        if (firstInvalid) firstInvalid.focus();
        return valid;
    },

    /** Sanitize a single string against XSS */
    sanitize(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    /** Collect form data as an object; numbers parsed where sensible */
    getData(form) {
        const data = {};
        new FormData(form).forEach((value, key) => {
            data[key] = typeof value === 'string' ? value.trim() : value;
        });
        form.querySelectorAll('input[type="checkbox"]').forEach(cb => { data[cb.name] = cb.checked; });
        // Numeric-looking strings for known numeric fields
        form.querySelectorAll('input[type="number"]').forEach(n => {
            if (data[n.name] !== '' && !isNaN(parseFloat(data[n.name]))) data[n.name] = parseFloat(data[n.name]);
        });
        return data;
    },

    /** Pre-fill a form from a data object */
    populate(form, data) {
        Object.entries(data || {}).forEach(([key, value]) => {
            const input = form.querySelector(`[name="${key}"]`);
            if (!input) return;
            if (input.type === 'checkbox') input.checked = !!value;
            else input.value = value ?? '';
        });
    },

    reset(form) { form.reset(); form.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid')); },
};

function escHtml(s) { return FormUtils.sanitize(s); }
function escAttr(s) { return FormUtils.sanitize(s); }

export default FormUtils;
