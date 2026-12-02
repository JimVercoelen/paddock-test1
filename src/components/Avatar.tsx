import type { Person } from '../trips/types';

/** A person's first letter in a circle, in their own colour (the same on every screen). */
export function Avatar({ person }: { person: Person }) {
  const letter = Array.from(person.name)[0]?.toLocaleUpperCase() ?? '?';
  return (
    <span className={`avatar person-color-${person.color % 8}`} aria-hidden="true">
      {letter}
    </span>
  );
}
