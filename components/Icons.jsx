const P = {
  home: <><path d="M3.5 10.6 12 3.6l8.5 7" /><path d="M5.6 9.4V19a1.4 1.4 0 0 0 1.4 1.4h3.4v-5.2h3.2v5.2H17a1.4 1.4 0 0 0 1.4-1.4V9.4" /></>,
  chat: <><path d="M20.4 11.4a7.9 7.9 0 0 1-8.4 7.9 8.6 8.6 0 0 1-2.6-.4L4.2 20.5l1.5-4.4a7.8 7.8 0 0 1-1.3-4.4A7.9 7.9 0 0 1 12.4 4a7.9 7.9 0 0 1 8 7.4Z" /></>,
  team: <><circle cx="9.2" cy="8" r="3.4" /><path d="M3 19.6v-.9a5.1 5.1 0 0 1 5.1-5.1h2.3a5.1 5.1 0 0 1 5.1 5.1v.9" /><path d="M16.2 4.9a3.4 3.4 0 0 1 0 6.2" /><path d="M20.9 19.6v-.8a4.4 4.4 0 0 0-2.9-4.1" /></>,
  history: <><path d="M3.4 12a8.6 8.6 0 1 0 2.6-6.1" /><path d="M3.2 4.4v5.1h5.1" /><path d="M12 8.1v4.3l3.1 1.9" /></>,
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
  spark: <><path d="M12 3.4l1.7 4.6 4.6 1.7-4.6 1.7L12 16l-1.7-4.6L5.7 9.7l4.6-1.7z" /><path d="M17.6 15.4l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" /></>,
  key: <><circle cx="8.2" cy="15.8" r="3.6" /><path d="M10.8 13.2 19.6 4.4" /><path d="M16 8l2.6 2.6" /><path d="M18.4 5.6 21 8.2" /></>,
  chart: <><path d="M4 19.2V11" /><path d="M9.9 19.2V5.2" /><path d="M15.8 19.2v-5.6" /><path d="M21 19.2H3" /></>,
  check: <path d="M4.5 12.5l5 5L20 6.5" />,
  close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  globe: <><circle cx="12" cy="12" r="8.6" /><path d="M3.6 12h16.8" /><path d="M12 3.4c2.4 2.4 3.6 5.4 3.6 8.6S14.4 18.2 12 20.6c-2.4-2.4-3.6-5.4-3.6-8.6S9.6 5.8 12 3.4Z" /></>,
  bolt: <><path d="M13.2 3.4 6 13.1h5l-.9 7.5 7.9-10.2h-5.1z" /></>,
  lock: <><rect x="4.6" y="10.4" width="14.8" height="9.6" rx="2.4" /><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4" /><path d="M12 14.2v2.2" /></>,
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
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {P[name] || null}
    </svg>
  );
}
