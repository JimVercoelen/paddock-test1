import { isTrip, type Trip } from './trip';

// The trip lives in the browser's storage on this device; nothing leaves the phone.
// The version in the key lets a later shape change move old trips over on purpose.
export const STORAGE_KEY = 'trips.trip.v1';

// Reading window.localStorage itself throws (SecurityError) when the browser blocks
// storage, so it is only looked up inside the try blocks below, never as a default.
function deviceStorage(): Storage {
  return window.localStorage;
}

/**
 * The saved trip, or null when there is none or it can't be read
 * (broken JSON, wrong shape, storage blocked): the page then starts fresh.
 */
export function loadTrip(storage?: Storage): Trip | null {
  let raw: string | null;
  try {
    raw = (storage ?? deviceStorage()).getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isTrip(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Saves the trip; false when the browser refuses (full or blocked storage). */
export function saveTrip(trip: Trip, storage?: Storage): boolean {
  try {
    (storage ?? deviceStorage()).setItem(STORAGE_KEY, JSON.stringify(trip));
    return true;
  } catch {
    return false;
  }
}

/** Forgets the saved trip on this device. */
export function clearTrip(storage?: Storage): void {
  try {
    (storage ?? deviceStorage()).removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}

/**
 * Asks the browser to keep this page's saved data, so it isn't cleared after
 * days without a visit (Safari on iPhone clears it after about 7 days otherwise).
 * Resolves true when the data is kept; false when the browser says no or can't ask.
 */
export async function askToKeepData(
  storageManager: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  if (!storageManager?.persist) return false;
  try {
    if (storageManager.persisted && (await storageManager.persisted())) return true;
    return await storageManager.persist();
  } catch {
    return false;
  }
}
