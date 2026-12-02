import { useCallback, useEffect, useRef, useState } from 'react';
import { loadTrips, saveTrips } from './storage';
import type { Trip } from './types';

/**
 * The trips, read once from browser storage and saved again after every change.
 * `saveFailed` turns true when the browser refuses to store them (full or blocked storage).
 */
export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>(() => loadTrips());
  const [saveFailed, setSaveFailed] = useState(false);
  const loaded = useRef(true);

  useEffect(() => {
    // Nothing to write right after loading: that would overwrite storage with what it already holds.
    if (loaded.current) {
      loaded.current = false;
      return;
    }
    setSaveFailed(!saveTrips(trips));
  }, [trips]);

  const addTrip = useCallback((trip: Trip) => setTrips((all) => [trip, ...all]), []);

  const updateTrip = useCallback(
    (trip: Trip) => setTrips((all) => all.map((t) => (t.id === trip.id ? trip : t))),
    [],
  );

  const deleteTrip = useCallback(
    (id: string) => setTrips((all) => all.filter((t) => t.id !== id)),
    [],
  );

  return { trips, saveFailed, addTrip, updateTrip, deleteTrip };
}
