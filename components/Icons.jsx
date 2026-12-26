const P = {
  home: <><path d="M3 10.6 12 3l9 7.6" /><path d="M5.5 9.6V21h13V9.6" /></>,
  chat: <path d="M21 12a8.4 8.4 0 0 1-8.4 8.4H8l-5 2.6 1.7-4.5A8.4 8.4 0 1 1 21 12Z" />,
  team: <><circle cx="9" cy="7.5" r="3.5" /><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" /><path d="M17 4.6a3.5 3.5 0 0 1 0 6.8" /><path d="M21.5 20v-1a4.5 4.5 0 0 0-3.2-4.3" /></>,
  history: <><path d="M3.2 12a8.8 8.8 0 1 0 2.9-6.5" /><path d="M3 4.5V10h5.5" /><path d="M12 7.8V12l3 1.9" /></>,
  settings: <><path d="M4 7h6" /><path d="M14 7h6" /><path d="M4 17h10" /><path d="M18 17h2" /><circle cx="12" cy="7" r="2.2" /><circle cx="16" cy="17" r="2.2" /></>,
  admin: <><path d="M12 3l8 3v6c0 4.6-3.4 7.7-8 9-4.6-1.3-8-4.4-8-9V6l8-3Z" /><path d="M9 12l2.2 2.2L15.5 10" /></>,
  account: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20.5a7 7 0 0 1 14 0" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></>,
  moon: <path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7Z" />,
  logout: <><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13A1.5 1.5 0 0 1 18.5 20H14" /><path d="M10 8l-4 4 4 4" /><path d="M6 12h9" /></>,
  send: <><path d="M4 12l16-8-6.2 16-2.4-6.4L4 12Z" /><path d="M11.4 13.6 20 4" /></>,
  trash: <><path d="M4 7h16" /><path d="M9.5 7V4.5h5V7" /><path d="M6.5 7l.9 13h9.2l.9-13" /></>,
  spark: <path d="M12 3.2l2 5.4 5.4 2-5.4 2-2 5.4-2-5.4-5.4-2 5.4-2 2-5.4Z" />,
  key: <><circle cx="8" cy="16" r="3.6" /><path d="M10.6 13.4 20 4" /><path d="M16.2 7.8l2.6 2.6" /><path d="M18.4 5.6l2.6 2.6" /></>,
  chart: <><path d="M4 20V11" /><path d="M10 20V4" /><path d="M16 20v-6" /><path d="M2.5 20h19" /></>,
  check: <path d="M4.5 12.5l5 5L20 6.5" />,
  close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.6 2.6 3.9 5.6 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z" /></>,
  bolt: <path d="M13.5 3 5 14h5.5L9.5 21 19 10h-5.8l.3-7Z" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.2" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" /></>,
};

export function Icon({ name, size = 18, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {P[name] || null}
    </svg>
  );
}
