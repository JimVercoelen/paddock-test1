import { useState } from 'react';
import { MIN_PEOPLE } from './trips/trips';
import { useTrips } from './trips/useTrips';
import { TripList } from './screens/TripList';
import { TripScreen, type Tab } from './screens/TripScreen';

/**
 * The page's root: the trip list, or one trip with its tab bar.
 * Trips are saved in this browser's storage; which screen is open is not (a reload shows the list).
 */
export function App() {
  const { trips, saveFailed, addTrip, updateTrip, deleteTrip } = useTrips();
  const [openTripId, setOpenTripId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('People');

  const openTrip = trips.find((t) => t.id === openTripId) ?? null;

  function open(tripId: string) {
    const trip = trips.find((t) => t.id === tripId);
    // A trip still missing its group opens on People; otherwise on Plan, the first tab.
    setTab(trip && trip.people.length >= MIN_PEOPLE ? 'Plan' : 'People');
    setOpenTripId(tripId);
  }

  return (
    <>
      {saveFailed && (
        <p className="save-warning" role="alert">
          This browser didn’t save the last change: its storage is full or blocked.
        </p>
      )}
      {openTrip ? (
        <TripScreen
          trip={openTrip}
          tab={tab}
          onTab={setTab}
          onBack={() => setOpenTripId(null)}
          onChange={updateTrip}
        />
      ) : (
        <TripList
          trips={trips}
          onCreate={(trip) => {
            addTrip(trip);
            setTab('People');
            setOpenTripId(trip.id);
          }}
          onOpen={open}
          onUpdate={updateTrip}
          onDelete={deleteTrip}
        />
      )}
    </>
  );
}
