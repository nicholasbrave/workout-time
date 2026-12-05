import { ChartIcon, DumbbellIcon } from './Icons';

type Props = { current: 'home' | 'log'; go: (to: 'home' | 'log') => void };

export function BottomNav({ current, go }: Props) {
  return (
    <nav aria-label="Main" className="bottom-nav">
      <button className="nav-item" aria-current={current === 'home' ? 'page' : undefined} onClick={() => go('home')}>
        <span className="nav-pill"><DumbbellIcon /></span>Workout
      </button>
      <button className="nav-item" aria-current={current === 'log' ? 'page' : undefined} onClick={() => go('log')}>
        <span className="nav-pill"><ChartIcon /></span>Log
      </button>
    </nav>
  );
}
