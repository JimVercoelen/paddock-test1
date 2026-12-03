import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Frame, type Tab } from './components/Frame';
import { Problem } from './components/parts';
import { CostsScreen } from './screens/CostsScreen';
import { SettleScreen } from './screens/SettleScreen';
import { TripScreen } from './screens/TripScreen';
import { emptyTrip, startTrip, type Trip } from './trip/model';
import { loadTrip, saveTrip } from './trip/storage';

/** First visit opens on Trip; once a trip is started (and saved) the page opens on Costs. */
export function firstTab(trip: Trip | null): Tab {
  return trip?.started ? 'costs' : 'trip';
}

export function App() {
  const [initial] = useState(() => loadTrip());
  const [trip, setTrip] = useState<Trip>(() => initial ?? emptyTrip());
  const [tab, setTab] = useState<Tab>(() => firstTab(initial));
  const [saveFailed, setSaveFailed] = useState(false);
  const firstRender = useRef(true);

  // Every change is saved in this browser straight away: in the same update, not after the
  // next paint, so closing the page right after Save can't lose the change.
  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveFailed(!saveTrip(trip));
  }, [trip]);

  const title = trip.name.trim() || 'New trip';

  return (
    <Frame smallLine="Trip costs" title={title} tab={tab} onTab={setTab}>
      {saveFailed && <Problem>This browser didn't save the trip. Changes are lost when the page closes.</Problem>}
      {tab === 'trip' && (
        <TripScreen
          trip={trip}
          onChange={setTrip}
          onStart={() => {
            setTrip(startTrip(trip));
            setTab('costs');
          }}
        />
      )}
      {tab === 'costs' && <CostsScreen trip={trip} onChange={setTrip} />}
      {tab === 'settle' && <SettleScreen trip={trip} />}
    </Frame>
  );
}
