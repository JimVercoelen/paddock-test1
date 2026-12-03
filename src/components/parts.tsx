/** Shared parts used on every screen: friend badge, card list, field, buttons, messages. */
import type { ComponentChildren, JSX } from 'preact';
import { initial } from '../trip/model';

export function FriendBadge({ name, colour }: { name: string; colour: number }) {
  return (
    <span class={`badge badge-${colour}`} aria-hidden="true">
      {initial(name)}
    </span>
  );
}

export function CardList({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <section class="card-list">
      <h2 class="card-list-label">{label}</h2>
      <ul class="cards" aria-label={label}>
        {children}
      </ul>
    </section>
  );
}

export function Card({ children }: { children: ComponentChildren }) {
  return <li class="card">{children}</li>;
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onInput: (value: string) => void;
  error?: string | null;
  placeholder?: string;
  inputMode?: JSX.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoFocus?: boolean;
};

export function Field({ id, label, value, onInput, error, placeholder, inputMode, autoFocus }: FieldProps) {
  const errorId = `${id}-error`;
  return (
    <div class={`field${error ? ' field-error' : ''}`}>
      <label for={id}>{label}</label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onInput={(e) => onInput((e.target as HTMLInputElement).value)}
      />
      {error && (
        <p class="field-problem" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

type ButtonProps = JSX.HTMLAttributes<HTMLButtonElement> & {
  variant?: 'main' | 'small' | 'remove' | 'plain';
  type?: 'button' | 'submit';
  disabled?: boolean;
};

/** Coral main button, teal small button, red remove, or a plain text button. */
export function Button({ variant = 'small', type = 'button', class: cls, ...rest }: ButtonProps) {
  return <button type={type} class={`btn btn-${variant}${cls ? ` ${cls}` : ''}`} {...rest} />;
}

/** The red note on top of a screen when something can't be done. */
export function Problem({ children }: { children: ComponentChildren }) {
  return (
    <div class="problem" role="alert">
      {children}
    </div>
  );
}

/** The small grey line on Trip and Costs. */
export function KeptHere() {
  return <p class="kept-here">Kept on this device only.</p>;
}
