// Server-side input validation. The browser validates too, but only this counts.
// Each helper returns the cleaned value or records a message in `errors` (field -> message).
import { HttpError } from './http.js';

export class Validator {
  constructor(body) {
    this.body = body ?? {};
    this.errors = {};
    this.values = {};
  }

  fail(field, message) {
    this.errors[field] ??= message;
  }

  // Required text, trimmed, with min/max length.
  text(field, label, { min = 1, max, required = true } = {}) {
    const raw = this.body[field];
    if (raw !== undefined && raw !== null && typeof raw !== 'string') return this.fail(field, `${label} must be text.`);
    const v = (raw ?? '').trim();
    if (!v) {
      if (required) this.fail(field, `${label} is required.`);
      return (this.values[field] = null);
    }
    if (v.length < min) return this.fail(field, `${label} must be at least ${min} characters.`);
    if (max && v.length > max) return this.fail(field, `${label} must be at most ${max} characters.`);
    return (this.values[field] = v);
  }

  // Positive whole number (JSON number or numeric string from a form).
  id(field, label) {
    const raw = this.body[field];
    const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim());
    if (raw === undefined || raw === null || raw === '' || !Number.isSafeInteger(n) || n <= 0) {
      return this.fail(field, `${label} is required.`);
    }
    return (this.values[field] = n);
  }

  // true/false (JSON boolean or 'true'/'false' from a form). Missing = false.
  bool(field, label) {
    const raw = this.body[field];
    if (raw === undefined || raw === null || raw === '') return (this.values[field] = false);
    if (raw === true || raw === 'true') return (this.values[field] = true);
    if (raw === false || raw === 'false') return (this.values[field] = false);
    return this.fail(field, `${label} must be true or false.`);
  }

  // 'YYYY-MM-DD', a real calendar date, not after today (campus time).
  pastDate(field, label) {
    const v = typeof this.body[field] === 'string' ? this.body[field].trim() : '';
    if (!v) return this.fail(field, `${label} is required.`);
    const d = new Date(`${v}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
      return this.fail(field, `${label} must be a valid date (YYYY-MM-DD).`);
    }
    if (v > todayCampus()) return this.fail(field, `${label} cannot be in the future.`);
    if (v < '2000-01-01') return this.fail(field, `${label} is too far in the past.`);
    return (this.values[field] = v);
  }

  // Indonesian WhatsApp number: digits only, starting with 62. Optional.
  phone(field, label) {
    const v = typeof this.body[field] === 'string' ? this.body[field].trim() : '';
    if (!v) return (this.values[field] = null);
    if (!/^62\d{8,13}$/.test(v)) return this.fail(field, `${label}: use digits only, starting with 62.`);
    return (this.values[field] = v);
  }

  // Throws 400 with every field error at once.
  done() {
    const fields = Object.keys(this.errors);
    if (fields.length) {
      const err = new HttpError(400, this.errors[fields[0]]);
      err.fields = this.errors;
      throw err;
    }
    return this.values;
  }
}

// Today's date on campus (BINUS Malang, WIB), as YYYY-MM-DD.
export function todayCampus() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}
