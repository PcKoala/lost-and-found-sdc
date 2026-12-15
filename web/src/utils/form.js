// Props for an input/select/textarea that may have a validation error.
export function invalidProps(id, error) {
  return error
    ? { 'aria-invalid': true, 'aria-describedby': `${id}-error`, className: 'input invalid' }
    : { className: 'input' };
}
