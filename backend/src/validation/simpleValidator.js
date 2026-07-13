/**
 * Tiny dependency-free validation helper. Not a full schema library — just
 * enough declarative field validation to keep controllers free of manual
 * if-checks. Each field rule is a function (value) => errorString|null.
 */
function makeValidator(fields) {
  return (input) => {
    const errors = [];
    const value = {};

    Object.entries(fields).forEach(([key, rules]) => {
      let v = input[key];
      for (const rule of rules) {
        const err = rule(v, key);
        if (err) {
          errors.push(err);
          return;
        }
        if (typeof rule.transform === 'function') {
          v = rule.transform(v);
        }
      }
      value[key] = v;
    });

    return { errors, value };
  };
}

const required = (label) => (v, key) =>
  v === undefined || v === null || v === '' ? `${label || key} is required.` : null;

const isString = (label) => (v, key) =>
  v !== undefined && typeof v !== 'string' ? `${label || key} must be text.` : null;

const minLen = (n, label) => (v, key) =>
  v && v.length < n ? `${label || key} must be at least ${n} characters.` : null;

const maxLen = (n, label) => (v, key) =>
  v && v.length > n ? `${label || key} must be at most ${n} characters.` : null;

const oneOf = (options, label) => (v, key) =>
  v !== undefined && !options.includes(v) ? `${label || key} must be one of: ${options.join(', ')}.` : null;

const trim = () => {
  const fn = (v) => (typeof v === 'string' && v.trim().length === 0 ? null : null);
  fn.transform = (v) => (typeof v === 'string' ? v.trim() : v);
  return fn;
};

module.exports = { makeValidator, required, isString, minLen, maxLen, oneOf, trim };
