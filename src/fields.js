import { el } from './dom.js';

export const message = (id) => el('p', { id, class: 'field-error', hidden: true });

export const showMessage = (node, text) => {
  node.textContent = text ?? '';
  node.hidden = !text;
};

export const markInvalid = (input, invalid) => {
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
};
