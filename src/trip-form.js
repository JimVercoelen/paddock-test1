import { countCosts } from './cost.js';
import { el } from './dom.js';
import { markInvalid, message, showMessage } from './fields.js';
import { MAX_PEOPLE, MIN_PEOPLE, checkTrip, formatDay, isValid } from './trip.js';

const dateField = (id, label, value) => {
  const input = el('input', {
    id,
    class: 'input',
    type: 'date',
    max: '9999-12-31',
    required: true,
    'aria-describedby': 'dates-error',
  });
  input.value = value;
  const text = el('span', { class: 'date-text', 'aria-hidden': 'true' });
  const showDay = () => {
    text.textContent = input.value ? formatDay(input.value) : 'Pick a date';
    text.classList.toggle('placeholder', !input.value);
  };
  input.addEventListener('input', showDay);
  showDay();
  const element = el(
    'div',
    {},
    el('label', { class: 'label', for: id }, label),
    el('div', { class: 'date' }, input, text),
  );
  return { input, element };
};

// The trip form, filled in when it gets a trip. onSave gets the draft and returns a message when it couldn't be saved.
export const tripForm = ({ trip, onSave, onCancel }) => {
  let refused = false;
  let rowCount = 0;
  const rows = [];

  const name = el('input', {
    id: 'trip-name',
    class: 'input',
    type: 'text',
    placeholder: 'Ardennes weekend',
    autocomplete: 'off',
    required: true,
    'aria-describedby': 'trip-name-error',
  });
  name.value = trip?.name ?? '';
  const nameError = message('trip-name-error');

  const start = dateField('trip-start', 'From', trip?.start ?? '');
  const end = dateField('trip-end', 'Until', trip?.end ?? '');
  const datesError = message('dates-error');

  const people = el('ul', { class: 'people' });
  const addButton = el('button', { class: 'button', type: 'button', click: () => addPerson() }, 'Add a person');
  const saveError = el('p', { class: 'field-error save-error', role: 'alert' });

  const readDraft = () => ({
    name: name.value,
    start: start.input.value,
    end: end.input.value,
    people: rows.map((row) => ({ id: row.id, name: row.input.value })),
  });

  const showErrors = (errors) => {
    showMessage(nameError, errors.name);
    markInvalid(name, errors.name);
    showMessage(datesError, [errors.start, errors.end].filter(Boolean).join(' '));
    markInvalid(start.input, errors.start);
    markInvalid(end.input, errors.end);
    rows.forEach((row, index) => {
      showMessage(row.error, errors.people?.[index]);
      markInvalid(row.input, errors.people?.[index]);
    });
  };

  const refresh = () => {
    rows.forEach((row, index) => {
      const label = `Person ${index + 1}`;
      row.input.setAttribute('aria-label', label);
      row.remove.setAttribute('aria-label', `Remove ${row.input.value.trim() || label.toLowerCase()}`);
      row.remove.disabled = row.costCount > 0 || rows.length <= MIN_PEOPLE;
    });
    addButton.disabled = rows.length >= MAX_PEOPLE;
    if (refused) showErrors(checkTrip(readDraft()));
  };

  const removePerson = (row) => {
    const index = rows.indexOf(row);
    rows.splice(index, 1);
    row.element.remove();
    refresh();
    rows[Math.min(index, rows.length - 1)].input.focus();
  };

  const appendRow = (person) => {
    rowCount += 1;
    const errorId = `person-${rowCount}-error`;
    const noteId = `person-${rowCount}-costs`;
    const costCount = person ? countCosts(trip.costs, person.id) : 0;
    const input = el('input', {
      class: 'input',
      type: 'text',
      placeholder: 'Name',
      autocomplete: 'off',
      required: true,
      'aria-describedby': costCount ? `${errorId} ${noteId}` : errorId,
    });
    input.value = person?.name ?? '';
    const row = { id: person?.id, costCount, input, error: message(errorId) };
    row.remove = el(
      'button',
      {
        class: 'button remove',
        type: 'button',
        'aria-describedby': costCount ? noteId : undefined,
        click: () => removePerson(row),
      },
      '×',
    );
    row.element = el('li', {}, el('div', { class: 'person' }, input, row.remove), row.error);
    if (costCount) {
      row.element.append(el('p', { id: noteId, class: 'field-note' }, `In ${costCount} ${costCount === 1 ? 'cost' : 'costs'}`));
    }
    rows.push(row);
    people.append(row.element);
    return row;
  };

  const addPerson = () => {
    const row = appendRow();
    refresh();
    // A new, still empty row isn't a mistake yet.
    showMessage(row.error);
    markInvalid(row.input, false);
    row.input.focus();
  };

  const submit = (event) => {
    event.preventDefault();
    saveError.textContent = '';
    const draft = readDraft();
    const errors = checkTrip(draft);
    refused = !isValid(errors);
    showErrors(errors);
    if (refused) form.querySelector('[aria-invalid]')?.focus();
    else saveError.textContent = onSave(draft) ?? '';
  };

  const kept = trip?.people ?? Array.from({ length: MIN_PEOPLE });
  kept.forEach((person) => appendRow(person));

  const form = el(
    'form',
    { class: 'narrow', novalidate: true, submit, input: refresh },
    el('h1', { tabindex: '-1' }, trip ? 'Change trip' : 'Start a trip'),
    el(
      'p',
      { class: 'muted' },
      trip ? "Someone who is in a cost can't be removed." : 'Name it, set the dates and add who is going.',
    ),
    el(
      'div',
      { class: 'card form-card' },
      el('div', {}, el('label', { class: 'label', for: 'trip-name' }, 'Trip name'), name, nameError),
      el('div', {}, el('div', { class: 'dates' }, start.element, end.element), datesError),
      el(
        'fieldset',
        {},
        el(
          'legend',
          { class: 'label' },
          'People',
          el('span', { class: 'label-note' }, ` · ${MIN_PEOPLE} to ${MAX_PEOPLE}`),
        ),
        people,
        addButton,
      ),
    ),
    saveError,
    el(
      'div',
      { class: 'actions' },
      ...(trip ? [el('button', { class: 'button', type: 'button', click: onCancel }, 'Cancel')] : []),
      el('button', { class: 'button main', type: 'submit' }, trip ? 'Save' : 'Start trip'),
    ),
  );
  refresh();
  return form;
};
