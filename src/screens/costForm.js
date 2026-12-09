import { checkCost } from '../costCheck.js';
import { h, plural, setFieldError } from '../dom.js';
import { amountInput, formatCents, parseAmount, shareCents } from '../money.js';
import { back, tripHash } from '../router.js';

// A person chip as a choice: a radio for who paid, a checkbox for who joined.
const choice = (type, name, person, checked, onchange) => {
  const input = h('input', { class: 'choice-input', type, name, value: person.id, checked, onchange });
  const label = h('label', { class: `choice choice-${type}` },
    input,
    type === 'checkbox' ? h('span', { class: 'choice-tick', 'aria-hidden': 'true' }, '✓') : null,
    h('span', {}, person.name),
  );
  return { input, label };
};

// Add a cost (costId null) or change one; removing asks first, in place.
export const costForm = (app, store, tripId, costId) => {
  const trip = store.trip(tripId);
  const cost = costId ? trip.costs.find((c) => c.id === costId) : null;
  const leave = () => back(tripHash(tripId));

  const whatInput = h('input', {
    class: 'field', type: 'text', id: 'cost-what', placeholder: 'Groceries', autocomplete: 'off', value: cost?.what,
  });
  const amountField = h('input', {
    class: 'field field-euro', type: 'text', id: 'cost-amount', inputmode: 'decimal', placeholder: '0,00', autocomplete: 'off',
    value: cost ? amountInput(cost.amountCents) : undefined,
    oninput: () => updateShare(),
  });
  const amountBox = h('div', { class: 'euro' }, h('span', { class: 'euro-sign', 'aria-hidden': 'true' }, '€'), amountField);

  const paid = trip.people.map((p) => choice('radio', 'paid-by', p, cost?.paidBy === p.id, () => markChoices()));
  const joined = trip.people.map((p) => choice('checkbox', 'joined-by', p, cost ? cost.joinedBy.includes(p.id) : true, () => {
    markChoices();
    updateShare();
  }));

  const paidCard = h('div', { class: 'card choices', role: 'radiogroup', 'aria-labelledby': 'paid-title' },
    h('div', { class: 'choice-list' }, paid.map((c) => c.label)));
  const joinedCard = h('div', { class: 'card choices', role: 'group', 'aria-labelledby': 'joined-title' },
    h('div', { class: 'choice-list' }, joined.map((c) => c.label)));
  const shareHint = h('span', { class: 'section-hint', id: 'joined-hint', 'aria-live': 'polite' });

  const markChoices = () => {
    for (const c of [...paid, ...joined]) c.label.classList.toggle('choice-on', c.input.checked);
  };

  const updateShare = () => {
    const count = joined.filter((c) => c.input.checked).length;
    const { cents } = parseAmount(amountField.value);
    if (!count) shareHint.textContent = 'Nobody';
    else if (cents) shareHint.textContent = `${plural(count, 'person', 'people')} · ${formatCents(shareCents(cents, count))} each`;
    else if (count === trip.people.length) shareHint.textContent = 'Everyone';
    else shareHint.textContent = plural(count, 'person', 'people');
  };

  const groupError = (card, id, text) => {
    card.classList.toggle('card-wrong', Boolean(text));
    document.getElementById(id)?.remove();
    if (text) card.append(h('p', { class: 'field-error', id }, text));
  };

  let saved = false;
  const submit = (event) => {
    event.preventDefault();
    // A double click must not save the cost twice.
    if (saved) return;
    const result = checkCost(trip, {
      what: whatInput.value,
      amount: amountField.value,
      paidBy: paid.find((c) => c.input.checked)?.input.value,
      joinedBy: joined.filter((c) => c.input.checked).map((c) => c.input.value),
    });
    setFieldError(whatInput, 'cost-what-error', result.errors.what);
    setFieldError(amountField, 'cost-amount-error', result.errors.amount, amountBox);
    amountBox.classList.toggle('euro-wrong', Boolean(result.errors.amount));
    groupError(paidCard, 'paid-error', result.errors.paidBy);
    groupError(joinedCard, 'joined-error', result.errors.joinedBy);
    if (!result.ok) {
      app.querySelector('.field-wrong, .card-wrong input')?.focus();
      return;
    }
    saved = true;
    if (cost) store.updateCost(tripId, cost.id, result.cost);
    else store.addCost(tripId, result.cost);
    leave();
  };

  const removeHolder = h('div', { class: 'remove' });
  const showRemove = (asking) => {
    if (!cost) return;
    if (!asking) {
      removeHolder.replaceChildren(h('button', {
        class: 'link link-danger', type: 'button', onclick: () => showRemove(true),
      }, 'Remove this cost'));
      return;
    }
    removeHolder.replaceChildren(h('div', { class: 'ask ask-card', role: 'alertdialog', 'aria-labelledby': 'remove-title' },
      h('p', { class: 'ask-title', id: 'remove-title' }, `Remove "${cost.what}"?`),
      h('p', { class: 'ask-text' }, `The ${formatCents(cost.amountCents)} is gone from the sums for good.`),
      h('div', { class: 'ask-buttons' },
        h('button', { class: 'btn btn-second', type: 'button', onclick: () => showRemove(false) }, 'Keep it'),
        h('button', {
          class: 'btn btn-danger', type: 'button',
          onclick: () => {
            if (saved) return;
            saved = true;
            store.removeCost(tripId, cost.id);
            leave();
          },
        }, 'Remove cost'),
      ),
    ));
    removeHolder.querySelector('.btn-second').focus();
  };

  app.replaceChildren(h('div', { class: 'page' },
    h('a', { class: 'back', href: tripHash(tripId) }, `‹ ${trip.name}`),
    h('header', { class: 'page-head' }, h('h1', {}, cost ? 'Change cost' : 'Add a cost')),
    h('form', { class: 'form', novalidate: true, onsubmit: submit },
      h('div', { class: 'card fields' },
        h('label', { class: 'label', for: 'cost-what' }, 'What was it?'),
        whatInput,
        h('label', { class: 'label label-next', for: 'cost-amount' }, 'Amount'),
        amountBox,
      ),
      h('div', { class: 'section-head' }, h('h2', { class: 'section-title', id: 'paid-title' }, 'Who paid?')),
      paidCard,
      h('div', { class: 'section-head' },
        h('h2', { class: 'section-title', id: 'joined-title' }, 'Who joined?'),
        shareHint,
      ),
      joinedCard,
      h('div', { class: 'buttons' },
        h('button', { class: 'btn btn-main', type: 'submit' }, 'Save cost'),
        h('button', { class: 'btn btn-second', type: 'button', onclick: leave }, 'Cancel'),
      ),
    ),
    removeHolder,
  ));
  markChoices();
  updateShare();
  showRemove(false);
  if (!cost) whatInput.focus();
};
