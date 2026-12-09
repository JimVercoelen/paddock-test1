import { h } from '../dom.js';
import { checkNewTrip, maxPeople, minPeople } from '../newTripCheck.js';
import { back, replace } from '../router.js';

const message = (id, text) => h('p', { class: 'field-error', id }, text);

const setError = (input, holder, id, text) => {
  input.classList.toggle('field-wrong', Boolean(text));
  if (text) input.setAttribute('aria-describedby', id);
  else input.removeAttribute('aria-describedby');
  input.setAttribute('aria-invalid', text ? 'true' : 'false');
  holder.querySelector(`#${id}`)?.remove();
  if (text) input.after(message(id, text));
};

export const newTrip = (app, store) => {
  const nameInput = h('input', { class: 'field', type: 'text', id: 'trip-name', placeholder: 'Ardennes weekend', autocomplete: 'off' });
  const nameCard = h('div', { class: 'card fields' },
    h('label', { class: 'label', for: 'trip-name' }, 'Trip name'),
    nameInput,
  );

  const peopleList = h('div', { class: 'people-fields' });
  const personInput = () => h('input', { class: 'field', type: 'text', placeholder: 'Name', 'aria-label': 'Name', autocomplete: 'off' });
  const inputs = () => [...peopleList.querySelectorAll('input')];

  const addButton = h('button', {
    class: 'btn-add', type: 'button',
    onclick: () => {
      const input = personInput();
      peopleList.append(input);
      input.focus();
      addButton.hidden = inputs().length >= maxPeople;
    },
  }, '+ Add person');

  for (let i = 0; i < minPeople; i += 1) peopleList.append(personInput());

  let saved = false;
  const submit = (event) => {
    event.preventDefault();
    // A double click must not start the trip twice.
    if (saved) return;
    const fields = inputs();
    const result = checkNewTrip(nameInput.value, fields.map((f) => f.value));
    setError(nameInput, nameCard, 'trip-name-error', result.errors.name);
    fields.forEach((f, i) => setError(f, peopleList, `person-error-${i}`, result.errors.people[i]));
    if (!result.ok) {
      app.querySelector('.field-wrong')?.focus();
      return;
    }
    saved = true;
    const trip = store.addTrip(result.name, result.names);
    replace(`#/trip/${encodeURIComponent(trip.id)}`);
  };

  app.replaceChildren(h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/' }, '‹ Trips'),
    h('header', { class: 'page-head' }, h('h1', {}, 'Start a trip')),
    h('form', { class: 'form', novalidate: true, onsubmit: submit },
      nameCard,
      h('div', { class: 'section-head' },
        h('h2', { class: 'section-title' }, 'People'),
        h('span', { class: 'section-hint' }, `${minPeople} to ${maxPeople}`),
      ),
      h('div', { class: 'card fields' }, peopleList, addButton),
      h('div', { class: 'buttons' },
        h('button', { class: 'btn btn-main', type: 'submit' }, 'Start trip'),
        h('button', { class: 'btn btn-second', type: 'button', onclick: back }, 'Cancel'),
      ),
    ),
  ));
  nameInput.focus();
};
