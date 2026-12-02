import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * A bottom sheet over a dimmed page (the design's Rename and Delete trip, Plan item form).
 * Escape or a tap on the dimmed page closes it; focus moves into it and back afterwards.
 */
export function Sheet({ title, onClose, children }: Props) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Once per opening: a new onClose on every parent render must not move the focus again.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const sheet = sheetRef.current;
    // A field marked `data-autofocus` wins; otherwise the first input or button.
    const first =
      sheet?.querySelector<HTMLElement>('[data-autofocus]') ??
      sheet?.querySelector<HTMLElement>('input, button');
    (first ?? sheet)?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') closeRef.current();
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, []);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <h2 id={titleId} className="sheet-title">
          {title}
        </h2>
        {children}
      </div>
    </>
  );
}
