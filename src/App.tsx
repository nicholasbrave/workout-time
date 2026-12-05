import { useEffect, useState } from 'react';
import { sessionsFor, useStore } from './store';
import { accentVars, DEFAULT_ACCENT } from './theme';
import { Home } from './screens/Home';
import { Builder } from './screens/Builder';
import { GetReady } from './screens/GetReady';
import { Timer } from './screens/Timer';
import { Summary } from './screens/Summary';
import { Log } from './screens/Log';
import { Entry } from './screens/Entry';
import { UpdateBanner } from './components/UpdateBanner';
import { BottomNav } from './components/BottomNav';
import { Pager } from './components/Pager';

export type Route =
  | { name: 'home' }
  | { name: 'builder'; workoutId?: string }
  | { name: 'ready'; workoutId: string }
  | { name: 'timer'; workoutId: string }
  | { name: 'summary'; sessionId: string; justSaved?: boolean }
  | { name: 'log'; workoutId?: string }
  | { name: 'entry'; workoutId?: string };

export type Go = (r: Route) => void;

const routeKey = (r: Route) => `${r.name}:${'workoutId' in r ? (r.workoutId ?? '') : ''}${'sessionId' in r ? r.sessionId : ''}`;

export default function App() {
  const store = useStore();
  const { data } = store;
  const [route, setRoute] = useState<Route>({ name: 'home' });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  // The whole app takes the accent of the workout in focus.
  const accentFor = (r: Route) => {
    const focusId =
      r.name === 'summary'
        ? data.sessions.find((s) => s.id === r.sessionId)?.workoutId
        : 'workoutId' in r && r.workoutId
          ? r.workoutId
          : data.featuredId;
    return data.workouts.find((w) => w.id === focusId)?.color ?? DEFAULT_ACCENT;
  };

  const render = (r: Route): React.ReactNode => {
    switch (r.name) {
      case 'home':
        return <Home store={store} go={setRoute} />;
      case 'builder':
        return <Builder store={store} go={setRoute} workoutId={r.workoutId} />;
      case 'ready':
        return <GetReady store={store} go={setRoute} workoutId={r.workoutId} />;
      case 'timer':
        return <Timer store={store} go={setRoute} workoutId={r.workoutId} />;
      case 'summary':
        return <Summary key={r.sessionId} store={store} go={setRoute} sessionId={r.sessionId} justSaved={r.justSaved} />;
      case 'log':
        return <Log store={store} go={setRoute} workoutId={r.workoutId} />;
      case 'entry':
        return <Entry store={store} go={setRoute} workoutId={r.workoutId} />;
    }
  };

  // Swipe neighbours: Workout ⇄ Log, and newer ⇄ older sessions of a workout.
  let prevRoute: Route | undefined;
  let nextRoute: Route | undefined;
  if (route.name === 'home') nextRoute = { name: 'log' };
  else if (route.name === 'log') prevRoute = { name: 'home' };
  else if (route.name === 'summary') {
    const s = data.sessions.find((x) => x.id === route.sessionId);
    const list = s ? sessionsFor(data, s.workoutId) : [];
    const i = list.findIndex((x) => x.id === route.sessionId);
    if (i >= 0) {
      if (i < list.length - 1) prevRoute = { name: 'summary', sessionId: list[i + 1].id }; // newer, to the left
      if (i > 0) nextRoute = { name: 'summary', sessionId: list[i - 1].id }; // older, to the right
    }
  }
  const side = (r?: Route) => r && { render: () => render(r), go: () => setRoute(r), style: accentVars(accentFor(r)) };

  const tab = route.name === 'home' || route.name === 'log' ? route.name : null;

  return (
    <div className={`app${tab ? ' has-nav' : ''}`} style={accentVars(accentFor(route))}>
      <Pager pageKey={routeKey(route)} prev={side(prevRoute)} next={side(nextRoute)}>
        {render(route)}
      </Pager>
      {tab && <BottomNav current={tab} go={(to) => to !== tab && setRoute(to === 'home' ? { name: 'home' } : { name: 'log' })} />}
      {/* Only offer the reload where it can't interrupt a workout or unsaved edits. */}
      <UpdateBanner allowed={tab !== null} />
    </div>
  );
}
