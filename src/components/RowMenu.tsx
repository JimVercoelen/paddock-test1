import { useEffect, useRef } from 'react';

export type RowMenuItem = { label: string; danger?: boolean; onSelect: () => void };

type Props = {
  /** Read out for the ⋯ button, e.g. "More for Texel". */
  buttonLabel: string;
  /** The menu's own name, e.g. the row's title. */
  menuLabel: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  items: RowMenuItem[];
};

/**
 * The ⋯ button on a row and its small menu. Opening moves focus into the menu;
 * a tap outside or Escape closes it (Escape puts focus back on the button).
 * The row needs `position: relative` so the menu sits under it.
 */
export function RowMenu({ buttonLabel, menuLabel, open, onToggle, onClose, items }: Props) {
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) onClose();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="dots"
        aria-label={buttonLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
      >
        ···
      </button>
      {open && (
        <div ref={menuRef} className="menu" role="menu" aria-label={menuLabel}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={item.danger ? 'danger-text' : undefined}
              onClick={item.onSelect}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
