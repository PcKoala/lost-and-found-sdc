export const HistoryIcon = () => <NavIcon d="M13 2a10 10 0 1 1-9.2 14h3.4A7 7 0 1 0 6.6 9H10l-5 5-5-5h3.5A10 10 0 0 1 13 2ZM12 7h2v5l3 2-1.2 1.7L12 13z" />;

// SVG icons copied from the mockup.
export const GridIcon = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 22 22" fill="#212529">
    {[4, 11, 18].flatMap((x) => [4, 11, 18].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />))}
  </svg>
);

export const BellIcon = () => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8A8F98" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
  </svg>
);

export const SmileIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 10.5h.01M15.5 10.5h.01M8.5 15c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />
  </svg>
);

const NavIcon = ({ d }) => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#fff" fillRule="evenodd"><path d={d} /></svg>
);

export const DashboardIcon = () => <NavIcon d="M3 3h8v10H3zM13 3h8v6h-8zM3 15h8v6H3zM13 11h8v10h-8z" />;
export const BriefcaseIcon = () => <NavIcon d="M20 7h-4V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM10 5h4v2h-4zM12 11a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 0 1 0-3.2zM11.3 14h1.4v3h-1.4z" />;
export const DocIcon = () => <NavIcon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM8 12h8v2H8zM8 16h6v2H8zM13 3.5L18.5 9H13z" />;

export const PhotoIcon = () => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" />
  </svg>
);

export const PinIcon = () => (
  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
  </svg>
);

export const SearchIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
  </svg>
);

export const CloseIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const CheckIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// Magnifier in a filled circle (sidebar: Lost Items).
export const LostIcon = () => <NavIcon d="M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20zM11 6.5a4.5 4.5 0 1 0 2.5 8.25l2.4 2.4l1.4-1.4l-2.4-2.4A4.5 4.5 0 0 0 11 6.5zM11 8.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z" />;
