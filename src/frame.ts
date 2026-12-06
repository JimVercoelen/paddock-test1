// The page frame every screen sits in: a phone-width column (centred on a
// computer), a title with an optional "← Trip" back link, and an optional
// main button fixed at the bottom.

export interface FrameOptions {
  title: string;
  /** Shows the back link above the title; called when it is tapped. */
  back?: { label?: string; onBack: () => void };
  /** The dark main button fixed at the bottom. */
  mainButton?: { label: string; onClick: () => void; disabled?: boolean };
  /** The screen's own content, placed under the title. */
  content?: Node[];
}

export function renderFrame(options: FrameOptions): HTMLElement {
  const frame = document.createElement('main');
  frame.className = 'frame';

  if (options.back) {
    const { label = 'Trip', onBack } = options.back;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'frame-back';
    back.textContent = `← ${label}`;
    back.addEventListener('click', onBack);
    frame.append(back);
  }

  const title = document.createElement('h1');
  title.className = 'frame-title';
  title.textContent = options.title;
  frame.append(title);

  const body = document.createElement('div');
  body.className = 'frame-content';
  body.append(...(options.content ?? []));
  frame.append(body);

  if (options.mainButton) {
    frame.classList.add('has-main-button');
    const bar = document.createElement('div');
    bar.className = 'frame-bottom';
    const inner = document.createElement('div');
    inner.className = 'frame-bottom-inner';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'main-button';
    button.textContent = options.mainButton.label;
    button.disabled = options.mainButton.disabled ?? false;
    button.addEventListener('click', options.mainButton.onClick);
    inner.append(button);
    bar.append(inner);
    frame.append(bar);
  }

  return frame;
}
