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

type ChipFriend = { id: string; name: string; colour: number };

type NameChipsProps = {
  id: string;
  label: string;
  friends: ChipFriend[];
  /** The ids picked: one for "pick one", several for "pick several". */
  picked: string[];
  onToggle: (id: string) => void;
  error?: string | null;
  /** "Select all" / "Clear all", only for pick several. */
  onAll?: (all: boolean) => void;
};

/** Name chips: pick one (who paid) or several (who joined). */
export function NameChips({ id, label, friends, picked, onToggle, error, onAll }: NameChipsProps) {
  const errorId = `${id}-error`;
  const everyone = friends.length > 0 && friends.every((f) => picked.includes(f.id));
  return (
    <div class={`chips-field${error ? ' field-error' : ''}`}>
      <div class="chips-head">
        <span class="chips-label" id={`${id}-label`}>
          {label}
        </span>
        {onAll && (
          <Button variant="plain" onClick={() => onAll(!everyone)}>
            {everyone ? 'Clear all' : 'Select all'}
          </Button>
        )}
      </div>
      <div
        class="chips"
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? errorId : undefined}
      >
        {friends.map((f) => {
          const on = picked.includes(f.id);
          return (
            <button
              key={f.id}
              type="button"
              class={`chip${on ? ' chip-on' : ''}`}
              aria-pressed={on}
              onClick={() => onToggle(f.id)}
            >
              <FriendBadge name={f.name} colour={f.colour} />
              <span>{f.name}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p class="field-problem" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

/** A panel from the bottom that asks to confirm, over a dimmed screen. */
export function ConfirmPanel({
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  children?: ComponentChildren;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <h2 class="sheet-title" id="sheet-title">
          {title}
        </h2>
        {children}
        <div class="sheet-actions">
          <Button variant="remove" class="btn-wide" onClick={onConfirm} autoFocus>
            {confirmLabel}
          </Button>
          <Button variant="plain" class="btn-wide" onClick={onCancel}>
            {cancelLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
