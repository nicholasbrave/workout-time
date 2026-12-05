// Inline stroke icons from the design. All decorative: callers label the control.
type P = { size?: number };

const S = ({ size = 24, children, sw = 2, fill = 'none' }: P & { children: React.ReactNode; sw?: number; fill?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke={fill === 'none' ? 'currentColor' : undefined}
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const PlayIcon = ({ size = 24 }: P) => (
  <S size={size} fill="currentColor"><path d="M7 4.5v15l12.5-7.5z" /></S>
);
export const PauseIcon = ({ size = 20 }: P) => (
  <S size={size} fill="currentColor">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </S>
);
export const PlusIcon = ({ size = 18 }: P) => <S size={size} sw={2.4}><path d="M12 5v14M5 12h14" /></S>;
export const MinusIcon = ({ size = 22 }: P) => <S size={size} sw={2.6}><path d="M5 12h14" /></S>;
export const CheckIcon = ({ size = 14, sw = 3.5 }: P & { sw?: number }) => <S size={size} sw={sw}><path d="M5 12l5 5 9-10" /></S>;
export const EditIcon = ({ size = 20 }: P) => <S size={size}><path d="M4 20h4L19 9l-4-4L4 16z" /></S>;
export const CloseIcon = ({ size = 24 }: P) => <S size={size} sw={2.2}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const BackIcon = ({ size = 24 }: P) => <S size={size} sw={2.2}><path d="M19 12H5M11 6l-6 6 6 6" /></S>;
export const UndoIcon = ({ size = 20 }: P) => (
  <S size={size} sw={2.2}><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></S>
);
export const ChevronDown = ({ size = 18 }: P) => <S size={size} sw={2.2}><path d="M6 9l6 6 6-6" /></S>;
export const DumbbellIcon = ({ size = 22 }: P) => <S size={size} sw={2.2}><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /></S>;
export const ChartIcon = ({ size = 22 }: P) => <S size={size}><path d="M4 19h16M7 15l4-4 3 3 5-6" /></S>;
export const SunIcon = ({ size = 16 }: P) => (
  <S size={size}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </S>
);
export const ArrowUp = ({ size = 18 }: P) => <S size={size} sw={2.2}><path d="M12 19V5M6 11l6-6 6 6" /></S>;
