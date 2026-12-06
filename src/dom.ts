// Small helpers the screens share for building their parts.

/** A new element with an optional class and text (text is never treated as markup). */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The round initial for a name: "sam" → "S". */
export function initial(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase();
}
