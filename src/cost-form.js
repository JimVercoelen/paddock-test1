import { checkCost, describeCost, describeShare } from './cost.js';
import { el } from './dom.js';
import { markInvalid, message, showMessage } from './fields.js';
import { formatAmount, formatEuros, parseAmount } from './money.js';
import { isValid } from './trip.js';

const textField = (id, label, props) => {
  const input = el('input', {
    id,
    class: 'input',
    type: 'text',
    autocomplete: 'off',
    required: true,
    'aria-describedby': `${id}-error`,
    ...props,
  });
  return { input, label: el('label', { class: 'label', for: id }, label), error: message(`${id}-error`) };
};

const pills = (type, name, people, isPicked) =>
  people.map((person) => {
    const input = el('input', { type, name, value: person.id });
    input.checked = isPicked(person.id);
    return { id: person.id, input, element: el('label', { class: 'pill' }, input, el('span', {}, person.name)) };
  });

const picked = (choices) => choices.filter(({ input }) => input.checked).map(({ id }) => id);

const removeQuestion = ({ cost, people, onRemove }) => {
  const dialog = el(
    'dialog',
    { class: 'question', 'aria-labelledby': 'question-title', 'aria-describedby': 'question-text' },
    el('h2', { id: 'question-title' }, `Remove ${cost.what}?`),
    el(
      'p',
      { id: 'question-text', class: 'muted' },
      `${formatEuros(cost.cents)}, paid by ${describeCost(cost, people).payer}. ` +
        "The balances and payments are worked out again, and the cost can't be brought back.",
    ),
    el(
      'div',
      { class: 'actions' },
      el('button', { class: 'button', type: 'button', click: () => dialog.close() }, 'Keep it'),
      el(
        'button',
        {
          class: 'button danger',
          type: 'button',
          click: () => {
            dialog.close();
            onRemove();
          },
        },
        'Remove',
      ),
    ),
  );
  return dialog;
};

// The cost form, filled in when it gets a cost. onSave and onRemove return a message when it couldn't be done.
export const costForm = ({ trip, cost, onSave, onRemove, onCancel }) => {
  let refused = false;

  const what = textField('cost-what', 'What was it?', { placeholder: 'Groceries, fuel, dinner' });
  what.input.value = cost?.what ?? '';
  const amount = textField('cost-amount', 'Amount', { placeholder: '0.00', inputmode: 'decimal' });
  amount.input.value = cost ? formatAmount(cost.cents) : '';

  const payers = pills('radio', 'paid-by', trip.people, (id) => id === cost?.paidBy);
  const payerError = message('paid-by-error');
  const joiners = pills('checkbox', 'joined', trip.people, (id) => !cost || cost.joined.includes(id));
  const joinedError = message('joined-error');
  const share = el('p', { id: 'share', class: 'field-note' });
  const saveError = el('p', { class: 'field-error save-error', role: 'alert' });

  const readDraft = () => ({
    id: cost?.id,
    what: what.input.value,
    amount: amount.input.value,
    paidBy: picked(payers)[0],
    joined: picked(joiners),
  });

  const showErrors = (errors) => {
    showMessage(what.error, errors.what);
    markInvalid(what.input, errors.what);
    showMessage(amount.error, errors.amount);
    markInvalid(amount.input, errors.amount);
    showMessage(payerError, errors.paidBy);
    payers.forEach(({ input }) => markInvalid(input, errors.paidBy));
    showMessage(joinedError, errors.joined);
    joiners.forEach(({ input }) => markInvalid(input, errors.joined));
  };

  const shareText = ({ amount: typed, joined }) => {
    const { cents } = parseAmount(typed);
    if (cents && joined.length) return describeShare(cents, joined.length);
    return joined.length === trip.people.length ? 'Everyone joins unless you take someone out.' : undefined;
  };

  const refresh = () => {
    const draft = readDraft();
    showMessage(share, shareText(draft));
    if (refused) showErrors(checkCost(draft));
  };

  const submit = (event) => {
    event.preventDefault();
    saveError.textContent = '';
    const draft = readDraft();
    const errors = checkCost(draft);
    refused = !isValid(errors);
    showErrors(errors);
    if (refused) form.querySelector('[aria-invalid]').focus();
    else saveError.textContent = onSave(draft) ?? '';
  };

  const question =
    cost &&
    removeQuestion({
      cost,
      people: trip.people,
      onRemove: () => {
        saveError.textContent = onRemove(cost.id) ?? '';
      },
    });

  const form = el(
    'form',
    { class: 'narrow', novalidate: true, submit, input: refresh },
    el('h1', { tabindex: '-1' }, cost ? 'Change cost' : 'Add a cost'),
    el('p', { class: 'muted trip-name' }, trip.name),
    el(
      'div',
      { class: 'card form-card' },
      el('div', {}, what.label, what.input, what.error),
      el(
        'div',
        {},
        amount.label,
        el('div', { class: 'amount-field' }, el('span', { 'aria-hidden': 'true' }, '€'), amount.input),
        amount.error,
      ),
      el(
        'fieldset',
        { 'aria-describedby': 'paid-by-error' },
        el('legend', { class: 'label' }, 'Who paid?'),
        el('div', { class: 'pills' }, ...payers.map(({ element }) => element)),
        payerError,
      ),
      el(
        'fieldset',
        { 'aria-describedby': 'joined-error share' },
        el('legend', { class: 'label' }, 'Who joined?', el('span', { class: 'label-note' }, ' · split equally')),
        el('div', { class: 'pills' }, ...joiners.map(({ element }) => element)),
        joinedError,
        share,
      ),
    ),
    saveError,
    el(
      'div',
      { class: 'actions' },
      ...(cost
        ? [el('button', { class: 'button remove-cost', type: 'button', click: () => question.showModal() }, 'Remove cost')]
        : []),
      el('button', { class: 'button', type: 'button', click: onCancel }, 'Cancel'),
      el('button', { class: 'button main', type: 'submit' }, 'Save'),
    ),
    ...(cost ? [question] : []),
  );
  refresh();
  return form;
};
