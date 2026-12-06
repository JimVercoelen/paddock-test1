import { describe, expect, it, vi } from 'vitest';
import { renderFrame } from './frame';

describe('page frame', () => {
  it('shows the title and the screen content, with no back link or main button by default', () => {
    const note = document.createElement('p');
    note.textContent = 'No trip on this device yet.';
    const frame = renderFrame({ title: 'Trips', content: [note] });

    expect(frame.tagName).toBe('MAIN');
    expect(frame.querySelector('h1.frame-title')?.textContent).toBe('Trips');
    expect(frame.querySelector('.frame-content')?.textContent).toBe('No trip on this device yet.');
    expect(frame.querySelector('.frame-back')).toBeNull();
    expect(frame.querySelector('.main-button')).toBeNull();
    expect(frame.classList.contains('has-main-button')).toBe(false);
  });

  it('shows "← Trip" above the title and calls back when tapped', () => {
    const onBack = vi.fn();
    const frame = renderFrame({ title: 'Add a cost', back: { onBack } });
    const back = frame.querySelector<HTMLButtonElement>('.frame-back');

    expect(back?.textContent).toBe('← Trip');
    expect(frame.firstElementChild).toBe(back);
    back?.click();
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('can name the back link', () => {
    const frame = renderFrame({ title: 'Friends', back: { label: 'Overview', onBack: () => {} } });
    expect(frame.querySelector('.frame-back')?.textContent).toBe('← Overview');
  });

  it('puts the main button in the bottom bar and calls it when tapped', () => {
    const onClick = vi.fn();
    const frame = renderFrame({ title: 'Trips', mainButton: { label: 'Add a cost', onClick } });
    const button = frame.querySelector<HTMLButtonElement>('.frame-bottom .main-button');

    expect(frame.classList.contains('has-main-button')).toBe(true);
    expect(button?.textContent).toBe('Add a cost');
    expect(button?.disabled).toBe(false);
    button?.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('a disabled main button does nothing when tapped', () => {
    const onClick = vi.fn();
    const frame = renderFrame({ title: 'Trips', mainButton: { label: 'Save', onClick, disabled: true } });
    const button = frame.querySelector<HTMLButtonElement>('.main-button');

    expect(button?.disabled).toBe(true);
    button?.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows text as text, never as markup', () => {
    const frame = renderFrame({ title: '<b>Trip</b>' });
    expect(frame.querySelector('h1')?.textContent).toBe('<b>Trip</b>');
    expect(frame.querySelector('b')).toBeNull();
  });
});
