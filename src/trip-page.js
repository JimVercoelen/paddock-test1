import { el } from './dom.js';
import { formatDates } from './trip.js';

export const tripPage = ({ trip, onChange }) =>
  el(
    'div',
    { class: 'wide' },
    el(
      'header',
      { class: 'trip-header' },
      el(
        'div',
        {},
        el('h1', { tabindex: '-1' }, trip.name),
        el('p', { class: 'muted' }, formatDates(trip.start, trip.end)),
      ),
      el('button', { class: 'button', type: 'button', click: onChange }, 'Change trip'),
    ),
    el(
      'ul',
      { class: 'name-tags', 'aria-label': 'People' },
      ...trip.people.map((person) => el('li', { class: 'name-tag' }, person.name)),
    ),
  );

export const unreadablePage = ({ onStart }) =>
  el(
    'div',
    { class: 'narrow' },
    el(
      'div',
      { class: 'card empty-message' },
      el('h1', { tabindex: '-1' }, "This trip can't be opened"),
      el(
        'p',
        { class: 'muted' },
        "What this browser kept of the trip can't be read, and it can't be brought back. You can start a new trip.",
      ),
      el('button', { class: 'button main', type: 'button', click: onStart }, 'Start a new trip'),
    ),
  );
